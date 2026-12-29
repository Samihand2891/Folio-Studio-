import {activeOwner,scopeArgs,type Scope} from './accounts'
import type {Bindings} from '../services/session'
import {digest} from '../http'
import {storageBytes} from './assets'

const guard='workspace_id=?1 AND actor=?2 AND EXISTS('+activeOwner+')'
export type Staged={id:string,digest:string,body_key:string,expires_at:number,state:'staged'|'cancelled'|'done'}
export function findImport(db:D1Database,s:Scope,id:string,byMutation=false){
 return db.prepare(`SELECT * FROM import_sessions WHERE ${guard} AND ${byMutation?'mutation_id':'id'}=?4`)
 .bind(...scopeArgs(s),id).first<Staged>()
}
export async function stageImport(b:Bindings,s:Scope,mutation:string,body:string,hash:string){
 const now=Date.now(),id=crypto.randomUUID(),key='imports/'+s.workspaceId+'/'+id
 if(!await b.BUCKET.put(key,body,{sha256:hash,onlyIf:{etagDoesNotMatch:'*'}}))throw Error('Storage failed')
 let inserted=false
 try{
 const result=await b.DB.prepare(`INSERT OR IGNORE INTO import_sessions(workspace_id,actor,id,mutation_id,body_key,digest,expires_at,state,body_bytes)
  SELECT ?1,?2,?4,?5,?6,?7,?8,'staged',?10 WHERE EXISTS(${activeOwner}) AND ${storageBytes}+?10<=1073741824 AND
  (SELECT COUNT(*) FROM import_sessions WHERE workspace_id=?1 AND expires_at>?9 AND state='staged')<3`)
  .bind(...scopeArgs(s),id,mutation,key,hash,now+86400000,now,new TextEncoder().encode(body).length).run()
 inserted=!!result.meta.changes
 }finally{if(!inserted)await b.BUCKET.delete(key)}
}
export async function readStaged(b:Bindings,row:Staged){
 const body=await (await b.BUCKET.get(row.body_key))?.text()
 if(!body||await digest(body)!==row.digest)throw Error('Damaged backup manifest')
 return JSON.parse(body)
}
export async function links(db:D1Database,s:Scope,id:string){
 const list=await db.prepare(`SELECT file_id,asset_id FROM import_files WHERE workspace_id=?1 AND import_id=?4
  AND EXISTS(${activeOwner})`).bind(...scopeArgs(s),id).all<{file_id:string,asset_id:string}>()
 return new Map(list.results.map(row=>[row.file_id,row.asset_id]))
}
export async function attach(db:D1Database,s:Scope,id:string,key:string,assetId:string){
 const input=[...scopeArgs(s),id,key,assetId,Date.now()]
 const from=`FROM import_sessions WHERE ${guard} AND id=?4 AND state='staged' AND expires_at>?7`
 await db.batch([
  db.prepare(`INSERT OR IGNORE INTO import_files SELECT ?1,?4,?5,?6 ${from}`).bind(...input),
  db.prepare(`INSERT OR IGNORE INTO asset_pins SELECT ?1,?6,'import',?4,expires_at ${from}
  AND EXISTS(SELECT 1 FROM import_files WHERE workspace_id=?1 AND import_id=?4 AND file_id=?5 AND asset_id=?6)`).bind(...input)
 ])
}
export async function cancelStaged(b:Bindings,s:Scope,row:Staged){
 const result=await b.DB.batch([
  b.DB.prepare(`UPDATE import_sessions SET state='cancelled' WHERE ${guard} AND id=?4 AND state='staged'`).bind(...scopeArgs(s),row.id),
  b.DB.prepare(`DELETE FROM asset_pins WHERE workspace_id=?1 AND kind='import' AND owner_id=?4
   AND EXISTS(SELECT 1 FROM import_sessions WHERE ${guard} AND id=?4 AND state='cancelled')`).bind(...scopeArgs(s),row.id)
 ])
 if(result[0].meta.changes)await cleanupImport(b,s,row)
 return !!result[0].meta.changes
}
// Terminal rows remain as compact mutation tombstones. Delete bytes before
// recording cleanup so a failed bucket operation is retried on the next sweep.
async function cleanupImport(b:Bindings,s:Scope,row:Staged){
 await b.BUCKET.delete(row.body_key)
 await b.DB.batch([
  b.DB.prepare(`DELETE FROM asset_pins WHERE workspace_id=?1 AND kind='import' AND owner_id=?4
   AND EXISTS(${activeOwner}) AND EXISTS(SELECT 1 FROM import_sessions WHERE ${guard} AND id=?4 AND state!='staged')`).bind(...scopeArgs(s),row.id),
  b.DB.prepare(`DELETE FROM import_files WHERE workspace_id=?1 AND import_id=?4
   AND EXISTS(${activeOwner}) AND EXISTS(SELECT 1 FROM import_sessions WHERE ${guard} AND id=?4 AND state!='staged')`).bind(...scopeArgs(s),row.id),
  b.DB.prepare(`UPDATE import_sessions SET cleaned=1 WHERE ${guard} AND id=?4 AND state!='staged'`).bind(...scopeArgs(s),row.id)
 ])
}
export async function expireImports(b:Bindings,s:Scope,now:number){
 await b.DB.prepare(`UPDATE import_sessions SET state='cancelled' WHERE ${guard}
  AND expires_at<=?4 AND state='staged'`).bind(...scopeArgs(s),now).run()
 const rows=await b.DB.prepare(`SELECT id,body_key FROM import_sessions WHERE ${guard}
  AND state!='staged' AND cleaned=0 LIMIT 40`).bind(...scopeArgs(s)).all<Staged>()
 for(const row of rows.results)await cleanupImport(b,s,row)
 return rows.results.length
}
