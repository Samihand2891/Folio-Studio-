import {activeOwner,scopeArgs,type Scope} from './accounts'
import {storageBytes} from './assets'
import type {Bindings} from '../services/session'
const filter='workspace_id=?1 AND project_id=?4 AND actor=?2 AND EXISTS('+activeOwner+')'
export type ExportStatus='preparing'|'ready'|'failed'|'cancelled'|'expired'
export type ExportRow={
 id:string,review_id:string,revision_id:string,kind:string,filename:string,
 status:ExportStatus,expires_at:number,prepared_at:number|null,created_at:number,
 body_key:string|null,digest:string|null,bytes:number|null,
 files_total:number,files_done:number
}
export const exportKey=(s:Scope,projectId:string,id:string)=>'exports/'+s.workspaceId+'/'+projectId+'/'+id
export const exportRow=(db:D1Database,s:Scope,projectId:string,key:string,byMutation=false)=>
 db.prepare(`SELECT * FROM website_exports WHERE ${filter} AND ${byMutation?'mutation_id':'id'}=?5`)
   .bind(...scopeArgs(s),projectId,key).first<ExportRow>()

export async function reserveExport(db:D1Database,s:Scope,projectId:string,reviewId:string,id:string,mutationId:string,kind:string,filename:string,filesTotal:number){
 const now=Date.now(),expiry=now+86400000
 const result=await db.batch([
  db.prepare(`INSERT OR IGNORE INTO website_exports(workspace_id,project_id,review_id,revision_id,id,actor,mutation_id,kind,filename,status,files_total,created_at,expires_at)
   SELECT workspace_id,project_id,id,revision_id,?6,actor,?7,?10,?11,'preparing',?12,?8,?9 FROM reviews
   WHERE ${filter} AND id=?5 AND desktop='pass' AND phone='pass' AND expires_at>?8
    AND revision_id=(SELECT head FROM projects WHERE workspace_id=?1 AND id=?4)
    AND ${storageBytes}+314572800<=1073741824
    AND (SELECT COUNT(*) FROM website_exports WHERE workspace_id=?1 AND status='preparing' AND created_at>?8-120000)<2`)
   .bind(...scopeArgs(s),projectId,reviewId,id,mutationId,now,expiry,kind,filename,filesTotal),
  db.prepare(`INSERT OR IGNORE INTO resource_pins SELECT workspace_id,project_id,revision_id,'export',id,expires_at
   FROM website_exports WHERE ${filter} AND id=?5`).bind(...scopeArgs(s),projectId,id)
 ])
 return !!result[0].meta.changes
}

export function setExportProgress(db:D1Database,s:Scope,projectId:string,id:string,total:number,done:number){
 return db.prepare(`UPDATE website_exports SET files_total=?6,files_done=?7
   WHERE ${filter} AND id=?5 AND status='preparing'`)
   .bind(...scopeArgs(s),projectId,id,total,done).run()
}

export async function setExportStatus(db:D1Database,s:Scope,projectId:string,id:string,status:'failed'|'cancelled'){
 const result=await db.prepare(`UPDATE website_exports SET status=?6
   WHERE ${filter} AND id=?5 AND status='preparing'`)
   .bind(...scopeArgs(s),projectId,id,status).run()
 if(result.meta.changes)
  await db.prepare(`DELETE FROM resource_pins WHERE workspace_id=?1 AND project_id=?4 AND kind='export' AND owner_id=?5`)
   .bind(...scopeArgs(s),projectId,id).run()
 return result
}

export async function failReadyExport(db:D1Database,s:Scope,projectId:string,id:string){
 const result=await db.prepare(`UPDATE website_exports SET status='failed',body_key=NULL
   WHERE ${filter} AND id=?5 AND status='ready'`)
   .bind(...scopeArgs(s),projectId,id).run()
 if(result.meta.changes)
  await db.prepare(`DELETE FROM resource_pins WHERE workspace_id=?1 AND project_id=?4 AND kind='export' AND owner_id=?5`)
   .bind(...scopeArgs(s),projectId,id).run()
 return result
}

export function finishExport(db:D1Database,s:Scope,projectId:string,id:string,key:string,digest:string,bytes:number){
 return db.prepare(`UPDATE website_exports SET status='ready',body_key=?6,digest=?7,bytes=?8,prepared_at=?9,
   files_done=files_total
  WHERE ${filter} AND id=?5 AND status='preparing' AND expires_at>?9 AND created_at>?9-120000
   AND ${storageBytes}-314572800+?8<=1073741824
   AND revision_id=(SELECT head FROM projects WHERE workspace_id=?1 AND id=?4)
   AND EXISTS(SELECT 1 FROM reviews r WHERE r.workspace_id=?1 AND r.project_id=?4 AND r.id=website_exports.review_id
      AND r.desktop='pass' AND r.phone='pass' AND r.expires_at>?9)`)
   .bind(...scopeArgs(s),projectId,id,key,digest,bytes,Date.now()).run()
}

export async function removeExportBody(b:Bindings,s:Scope,projectId:string,id:string){
 await b.BUCKET.delete(exportKey(s,projectId,id))
}

export async function exportObject(b:Bindings,row:ExportRow){
 if(!row.body_key)return null
 return b.BUCKET.get(row.body_key)
}

// Lazy cleanup keeps expired bytes unavailable even before T30 adds a schedule.
// Only rows in the caller's workspace and still covered by active membership
// are touched; failed or cancelled rows are cleaned once their window passes.
export async function expireExports(b:Bindings,s:Scope,now=Date.now()){
 const rows=(await b.DB.prepare(`SELECT id,project_id,body_key FROM website_exports
   WHERE workspace_id=?1 AND expires_at<=?4 AND status!='expired' AND EXISTS(${activeOwner}) LIMIT 40`)
   .bind(...scopeArgs(s),now).all<{id:string,project_id:string,body_key:string|null}>()).results
 if(!rows.length)return 0
 await b.BUCKET.delete(rows.flatMap(row=>row.body_key&&row.body_key!==exportKey(s,row.project_id,row.id)
   ?[row.body_key,exportKey(s,row.project_id,row.id)]:[exportKey(s,row.project_id,row.id)]))
 const statements=rows.flatMap(row=>[
  b.DB.prepare(`UPDATE website_exports SET status='expired',body_key=NULL
    WHERE workspace_id=?1 AND project_id=?2 AND id=?3 AND status!='expired'`)
    .bind(s.workspaceId,row.project_id,row.id),
  b.DB.prepare(`DELETE FROM resource_pins WHERE workspace_id=?1 AND project_id=?2 AND kind='export' AND owner_id=?3`)
    .bind(s.workspaceId,row.project_id,row.id)
 ])
 await b.DB.batch(statements)
 return rows.length
}
