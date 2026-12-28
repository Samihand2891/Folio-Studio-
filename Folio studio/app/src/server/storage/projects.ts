import {linkAssets,matchesManifest,storageBytes} from './assets'
import {activeOwner,scopeArgs,type Scope} from './accounts'
import type {Bindings} from '../services/session'
import {digest} from '../http'

const summary='id AS projectId,title,head AS revisionId,updated_at AS updatedAt'
export async function list(db:D1Database,s:Scope){
 return (await db.prepare(`SELECT ${summary} FROM projects WHERE workspace_id=?1 AND EXISTS(${activeOwner}) ORDER BY updated_at DESC`).bind(...scopeArgs(s)).all()).results
}
export async function head(b:Bindings,s:Scope,id:string){
 const row=await b.DB.prepare(`SELECT r.id AS revisionId,r.digest,r.body_key,p.updated_at AS updatedAt
 FROM projects p JOIN revisions r ON r.workspace_id=p.workspace_id AND r.project_id=p.id AND r.id=p.head
 WHERE p.workspace_id=?1 AND p.id=?4 AND EXISTS(${activeOwner})`).bind(...scopeArgs(s),id)
 .first<{revisionId:string,digest:string,body_key:string,updatedAt:number}>()
 if(!row)return null
 const obj=await b.BUCKET.get(row.body_key)
 const body=await obj?.text()
 if(!body||await digest(body)!==row.digest)throw Error('Damaged body')
 return {projectId:id,revisionId:row.revisionId,digest:row.digest,updatedAt:row.updatedAt,document:JSON.parse(body)}
}
export async function creationReceipt(db:D1Database,s:Scope,key:string){
 return db.prepare(`SELECT project_id AS projectId,revision_id AS revisionId,request_digest AS requestDigest
 FROM receipts WHERE workspace_id=?1 AND actor=?2 AND operation='create' AND target='' AND mutation_id=?4
 AND EXISTS(${activeOwner})`).bind(...scopeArgs(s),key).first<{projectId:string,revisionId:string,requestDigest:string}>()
}
export async function stage(b:Bindings,s:Scope,body:string){
 const key='drafts/'+s.workspaceId+'/'+crypto.randomUUID()
 const bytes=new TextEncoder().encode(body)
 const hash=await digest(body)
 if(!await b.BUCKET.put(key,bytes,{sha256:hash,onlyIf:{etagDoesNotMatch:'*'}}))throw Error('Storage failed')
 return {key,hash,bytes:bytes.length}
}
export async function insertProject(b:Bindings,s:Scope,title:string,body:string,mutation:string,requestDigest:string,manifest:string,importId?:string){
 const {key,hash,bytes}=await stage(b,s,body)
 const p=crypto.randomUUID(),r=crypto.randomUUID(),now=Date.now()
 const result=await b.DB.batch([
  b.DB.prepare(`INSERT INTO projects SELECT ?1,?4,?5,?6,?7 WHERE EXISTS(${activeOwner})
  AND ${matchesManifest('?9')} AND ${storageBytes}+?10<=1073741824
  AND (SELECT count(*) FROM projects WHERE workspace_id=?1)<5
  AND NOT EXISTS(SELECT 1 FROM receipts WHERE workspace_id=?1 AND actor=?2 AND operation='create' AND target='' AND mutation_id=?8)
  ${importId?"AND EXISTS(SELECT 1 FROM import_sessions WHERE workspace_id=?1 AND actor=?2 AND id=?11 AND state='staged' AND expires_at>?7)":''}`)
   .bind(...scopeArgs(s),p,title,r,now,mutation,manifest,bytes,...(importId?[importId]:[])),
  b.DB.prepare(`INSERT INTO revisions(workspace_id,project_id,id,body_key,digest,bytes,created_at,origin)
   SELECT workspace_id,id,head,?,?,?,updated_at,'${importId?'import':'create'}' FROM projects WHERE workspace_id=? AND id=? AND head=?`)
   .bind(key,hash,bytes,s.workspaceId,p,r),
  linkAssets(b.DB,s,p,r,manifest),
  b.DB.prepare(`INSERT INTO receipts SELECT workspace_id,?,'create','',?,?,project_id,id FROM revisions
   WHERE workspace_id=? AND project_id=? AND id=?`).bind(s.actor,mutation,requestDigest,s.workspaceId,p,r),
  ...(importId?[
   b.DB.prepare(`UPDATE import_sessions SET state='done' WHERE workspace_id=? AND id=? AND state='staged'
    AND EXISTS(SELECT 1 FROM projects WHERE workspace_id=? AND id=? AND head=?)`).bind(s.workspaceId,importId,s.workspaceId,p,r),
   b.DB.prepare(`DELETE FROM asset_pins WHERE workspace_id=? AND kind='import' AND owner_id=?
    AND EXISTS(SELECT 1 FROM projects WHERE workspace_id=? AND id=? AND head=?)`).bind(s.workspaceId,importId,s.workspaceId,p,r)
  ]:[])
 ])
 if(!result[0].meta.changes)await b.BUCKET.delete(key)
}
