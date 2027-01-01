import {linkAssets,matchesManifest,storageBytes} from './assets'
import {activeOwner,scopeArgs,type Scope} from './accounts'
import type {Bindings} from '../services/session'
import {stage} from './projects'
import {digest} from '../http'
import {proposalCommitGuard} from './mcpProposals'

type Revision = {
 projectId:string
 revisionId:string
 parentId:string|null
 createdAt:number
 digest:string
 bytes:number
 origin:string
 snapshotState:string
}
const fields=`project_id AS projectId,id AS revisionId,parent_id AS parentId,
 created_at AS createdAt,digest,bytes,origin,snapshot_state AS snapshotState`
const scoped=`workspace_id=?1 AND project_id=?4 AND EXISTS(${activeOwner})`

export async function history(db:D1Database,s:Scope,project:string){
 return (await db.prepare(`SELECT ${fields} FROM revisions WHERE ${scoped}
 ORDER BY created_at DESC,rowid DESC`).bind(...scopeArgs(s),project).all<Revision>()).results
}

export async function snapshot(b:Bindings,s:Scope,project:string,id:string){
 const row=await b.DB.prepare(`SELECT ${fields},body_key FROM revisions WHERE ${scoped} AND id=?5 AND snapshot_state='retained'`)
 .bind(...scopeArgs(s),project,id).first<Revision & {body_key:string}>()
 if(!row)return null
 const {body_key,...metadata}=row
 const body=await (await b.BUCKET.get(body_key))?.text()
 if(!body||await digest(body)!==row.digest)throw Error('Damaged revision')
 return {...metadata,document:JSON.parse(body)}
}

export async function saveReceipt(db:D1Database,s:Scope,project:string,mutation:string,operation:'save'|'restore'='save'){
 return db.prepare(`SELECT r.digest,c.request_digest AS requestDigest,c.revision_id AS revisionId
 FROM receipts c JOIN revisions r ON r.workspace_id=c.workspace_id AND r.project_id=c.project_id AND r.id=c.revision_id
 WHERE c.workspace_id=?1 AND c.actor=?2 AND EXISTS(${activeOwner}) AND c.operation=?6
 AND c.target=?4 AND c.mutation_id=?5`).bind(...scopeArgs(s),project,mutation,operation)
 .first<{digest:string,requestDigest:string,revisionId:string}>()
}

export async function currentHead(db:D1Database,s:Scope,project:string){
 return db.prepare(`SELECT head FROM projects WHERE workspace_id=?1 AND id=?4 AND EXISTS(${activeOwner})`)
 .bind(...scopeArgs(s),project).first<string>('head')
}

export type Commit = {
 projectId:string
 baseRevisionId:string
 mutationId:string
 requestDigest:string
 title:string
 restoreFrom?:string
 manifest:string
 body:string
 proposal?:{id:string,bodyDigest:string,resource:string}
}

export async function commit(b:Bindings,s:Scope,c:Commit){
 const {projectId,baseRevisionId,mutationId,requestDigest,title,body}=c
 const operation=c.restoreFrom?'restore':'save'
 const {key,hash,bytes}=await stage(b,s,body)
 const id=crypto.randomUUID(),now=Date.now()
 const db=b.DB
 // The deferred head FK makes the new, unique revision ID a transaction-local guard.
 // A losing writer cannot insert a revision or receipt for somebody else's head.
 const result=await db.batch([
  db.prepare(`UPDATE projects SET title=?6,head=?7,updated_at=?8
   WHERE workspace_id=?1 AND id=?4 AND head=?5 AND EXISTS(${activeOwner})
   AND NOT EXISTS(SELECT 1 FROM receipts WHERE workspace_id=?1 AND actor=?2
    AND operation=?12 AND target=?4 AND mutation_id=?9)
   AND (SELECT COUNT(*) FROM revisions WHERE workspace_id=?1 AND created_at>?8-60000 AND origin IN ('save','restore'))<60
   AND ${storageBytes}+?10<=1073741824 AND ${matchesManifest('?11')}
   AND (?13 IS NULL OR EXISTS(SELECT 1 FROM revisions WHERE workspace_id=?1 AND project_id=?4
     AND id=?13 AND snapshot_state='retained')) ${c.proposal?proposalCommitGuard:''}`)
   .bind(...scopeArgs(s),projectId,baseRevisionId,title,id,now,mutationId,bytes,c.manifest,operation,c.restoreFrom??null,
     ...(c.proposal?[c.proposal.id,c.proposal.bodyDigest,c.proposal.resource]:[])),
  db.prepare(`INSERT INTO revisions(workspace_id,project_id,id,parent_id,body_key,digest,bytes,created_at,origin)
   SELECT workspace_id,id,head,?,?,?,?,updated_at,? FROM projects
   WHERE workspace_id=? AND id=? AND head=?`).bind(baseRevisionId,key,hash,bytes,operation,s.workspaceId,projectId,id),
  // The new revision is the guard for the checkpoint too. A rejected Apply
  // never pins an old head, and a failed pin rolls back the entire commit.
  ...(c.proposal?[db.prepare(`INSERT INTO checkpoints
    SELECT workspace_id,project_id,parent_id,id,'Before received proposal',created_at,?,?,?,0
    FROM revisions WHERE workspace_id=? AND project_id=? AND id=?`)
    .bind(s.actor,mutationId,requestDigest,s.workspaceId,projectId,id)]:[]),
  linkAssets(db,s,projectId,id,c.manifest),
  db.prepare(`INSERT INTO receipts SELECT workspace_id,?,?,project_id,?,?,project_id,id FROM revisions
   WHERE workspace_id=? AND project_id=? AND id=?`).bind(s.actor,operation,mutationId,requestDigest,s.workspaceId,projectId,id)
 ])
 // Never remove staged bytes on an ambiguous database failure.
 if(!result[0].meta.changes)await b.BUCKET.delete(key)
}
