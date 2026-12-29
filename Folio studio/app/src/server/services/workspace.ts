import {z} from 'zod'
import {ApiError} from '../http'
import {checkActive,type Bindings,type Session} from './session'
import {activeOwner,scopeArgs} from '../storage/accounts'
import {storageBytes} from '../storage/assets'
import {expireImports} from '../storage/imports'
import {expireExports} from '../storage/exports'
import {collectRetained,sweepStaged} from '../storage/retention'

const day=86400000
export async function workspaceUsage(b:Bindings,s:Session){
 await checkActive(b.DB,s)
 const usage=await b.DB.prepare(`SELECT ${storageBytes} bytes,
 (SELECT COUNT(*) FROM projects WHERE workspace_id=?1) projects,
 (SELECT COALESCE(SUM(bytes),0) FROM assets WHERE workspace_id=?1 AND state!='expired') mediaBytes
 WHERE EXISTS(${activeOwner})`).bind(...scopeArgs(s)).first<{bytes:number,projects:number,mediaBytes:number}>()
 const assetPins=await b.DB.prepare(`SELECT kind,COUNT(*) count FROM asset_pins WHERE workspace_id=?1 AND (expires_at IS NULL OR expires_at>?4) AND EXISTS(${activeOwner}) GROUP BY kind`).bind(...scopeArgs(s),Date.now()).all()
 const pins=await b.DB.prepare(`SELECT kind,COUNT(*) count FROM resource_pins WHERE workspace_id=?1
 AND (expires_at IS NULL OR expires_at>?4) AND EXISTS(${activeOwner}) GROUP BY kind`).bind(...scopeArgs(s),Date.now()).all()
 await checkActive(b.DB,s)
 return {...usage,limit:1073741824,mediaLimit:262144000,projectLimit:5,warning:!!usage&&usage.bytes>=858993459,pins:pins.results,assetPins:assetPins.results}
}
export async function cleanupWorkspace(b:Bindings,s:Session,now=Date.now(),cursors:Partial<Record<'drafts'|'originals'|'images'|'parts',string>>={}){
 await checkActive(b.DB,s)
 const imports=await expireImports(b,s,now),exports=await expireExports(b,s,now)
 // Expired reservations are fenced before deleting their parts. Retrying a
 // failed deletion sees the same expired row and repeats safely.
 await b.DB.prepare(`UPDATE assets SET state='expired' WHERE workspace_id=?1 AND state='pending'
 AND expires_at<=?4 AND EXISTS(${activeOwner})`).bind(...scopeArgs(s),now).run()
 const parts=await b.DB.prepare(`SELECT u.object_key FROM upload_parts u JOIN assets a ON a.workspace_id=u.workspace_id AND a.id=u.asset_id
 WHERE u.workspace_id=?1 AND a.state='expired' AND EXISTS(${activeOwner}) LIMIT 100`).bind(...scopeArgs(s)).all<{object_key:string}>()
 if(parts.results.length){
  await b.BUCKET.delete(parts.results.map(p=>p.object_key))
  await b.DB.prepare(`DELETE FROM upload_parts WHERE workspace_id=?1 AND object_key IN (SELECT value FROM json_each(?4))
  AND EXISTS(${activeOwner})`).bind(...scopeArgs(s),JSON.stringify(parts.results.map(p=>p.object_key))).run()
 }
 const retained=await collectRetained(b,s,now)
 const staged=[]
 for(const folder of ['drafts','originals','images','parts'] as const)staged.push({folder,...await sweepStaged(b,s,folder,cursors[folder],now)})
 await checkActive(b.DB,s)
 return {imports,exports,parts:parts.results.length,...retained,staged}
}
export async function closureChallenge(b:Bindings,s:Session){
 await checkActive(b.DB,s)
 const id=crypto.randomUUID(),now=Date.now()
 await b.DB.prepare(`DELETE FROM workspace_challenges WHERE workspace_id=?1 AND actor=?2 AND EXISTS(${activeOwner})`).bind(...scopeArgs(s)).run()
 await b.DB.prepare(`INSERT INTO workspace_challenges SELECT ?1,?4,?2,?5,?6,?7 WHERE EXISTS(${activeOwner})`)
 .bind(...scopeArgs(s),id,s.proofDigest??'local',now,now+300000).run()
 return {challengeId:id,expiresAt:now+300000,requiresSignIn:!s.local}
}
export async function closeWorkspace(b:Bindings,s:Session,data:unknown){
 const parsed=z.strictObject({challengeId:z.uuid(),confirm:z.literal('CLOSE WORKSPACE')}).safeParse(data)
 if(!parsed.success)throw new ApiError(422,'closure','Confirm workspace closure explicitly.')
 await checkActive(b.DB,s)
 const challenge=await b.DB.prepare(`SELECT created_at,proof_digest FROM workspace_challenges WHERE workspace_id=?1 AND actor=?2
 AND id=?4 AND expires_at>?5 AND EXISTS(${activeOwner})`).bind(...scopeArgs(s),parsed.data.challengeId,Date.now()).first<{created_at:number,proof_digest:string}>()
 if(!challenge||(!s.local&&(!s.authenticatedAt||s.authenticatedAt>Date.now()||s.authenticatedAt<challenge.created_at||!s.proofDigest||s.proofDigest===challenge.proof_digest)))
 throw new ApiError(409,'verification','Sign in freshly after requesting closure, then confirm within five minutes.')
 const now=Date.now(),id=crypto.randomUUID()
 const result=await b.DB.batch([
  b.DB.prepare(`INSERT INTO workspace_closures SELECT ?1,?4,?2,?5,?6,'pending' WHERE EXISTS(${activeOwner})`).bind(...scopeArgs(s),id,now,now+30*day),
  b.DB.prepare(`UPDATE memberships SET active=0 WHERE workspace_id=?1 AND EXISTS(SELECT 1 FROM workspace_closures WHERE workspace_id=?1 AND id=?2)`).bind(s.workspaceId,id),
  b.DB.prepare(`UPDATE website_exports SET status='cancelled' WHERE workspace_id=?1 AND status='preparing' AND EXISTS(SELECT 1 FROM workspace_closures WHERE workspace_id=?1 AND id=?2)`).bind(s.workspaceId,id),
  b.DB.prepare(`UPDATE import_sessions SET state='cancelled' WHERE workspace_id=?1 AND state='staged' AND EXISTS(SELECT 1 FROM workspace_closures WHERE workspace_id=?1 AND id=?2)`).bind(s.workspaceId,id),
  b.DB.prepare(`INSERT INTO workspace_audit SELECT ?1,?2,'closure-requested',?3 WHERE EXISTS(SELECT 1 FROM workspace_closures WHERE workspace_id=?1 AND id=?2)`).bind(s.workspaceId,id,now)
 ])
 if(!result[0].meta.changes)throw new ApiError(409,'closure','Refresh workspace status.')
 return {closed:true,removeAfter:now+30*day}
}
// Internal operator job only; no HTTP clock, workspace selector or reactivation.
export async function removeClosedWorkspace(b:Bindings,workspaceId:string,now=Date.now()){
 const row=await b.DB.prepare(`SELECT id FROM workspace_closures c WHERE workspace_id=? AND state='pending' AND remove_after<=?
 AND EXISTS(SELECT 1 FROM memberships m WHERE m.workspace_id=c.workspace_id AND active=0)`).bind(workspaceId,now).first<{id:string}>()
 if(!row)return {removed:false}
 // Prefixes are minted exclusively by the server. Paginated deletion retries
 // safely after interruption; active workspaces cannot enter this path.
 for(const folder of ['drafts','originals','images','parts','imports','exports']){
  const page=await b.BUCKET.list({prefix:folder+'/'+workspaceId+'/',limit:100})
  if(page.objects.length)await b.BUCKET.delete(page.objects.map(o=>o.key))
  if(page.truncated)return {removed:false,pending:true}
 }
 const tables=['workspace_challenges','asset_pins','resource_pins','checkpoints','website_exports','reviews','import_files','import_sessions','revision_assets','upload_parts','upload_receipts','upload_leases','receipts','revisions','projects','assets']
 await b.DB.batch([
  b.DB.prepare('PRAGMA defer_foreign_keys = ON'),
  ...tables.map(table=>b.DB.prepare(`DELETE FROM ${table} WHERE workspace_id=? AND EXISTS(SELECT 1 FROM workspace_closures WHERE workspace_id=? AND id=? AND state='pending')`).bind(workspaceId,workspaceId,row.id)),
  b.DB.prepare("UPDATE workspace_closures SET state='removed',actor='removed' WHERE workspace_id=? AND id=?").bind(workspaceId,row.id),
  b.DB.prepare("UPDATE memberships SET email=?,subject=NULL,issuer='closed' WHERE workspace_id=? AND active=0").bind(row.id+'@removed.invalid',workspaceId),
  b.DB.prepare("INSERT INTO workspace_audit VALUES (?,?,'closure-removed',?)").bind(workspaceId,crypto.randomUUID(),now)
 ])
 return {removed:true}
}
