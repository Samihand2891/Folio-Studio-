import {activeOwner,scopeArgs,type Scope} from './accounts'

const columns='id AS reviewId, revision_id AS revisionId, digest, expires_at AS expiresAt, desktop, phone'
const where='workspace_id=?1 AND project_id=?4 AND actor=?2 AND EXISTS('+activeOwner+')'
export type ReviewRow={reviewId:string,revisionId:string,digest:string,expiresAt:number,desktop:string|null,phone:string|null}

export function reviewRow(db:D1Database,s:Scope,projectId:string,key:string,byMutation=false){
 return db.prepare(`SELECT ${columns} FROM reviews WHERE ${where} AND ${byMutation?'mutation_id':'id'}=?5`)
  .bind(...scopeArgs(s),projectId,key).first<ReviewRow>()
}

export async function insertReview(db:D1Database,s:Scope,projectId:string,revisionId:string,id:string,mutation:string,hash:string,expiry:number){
 return db.batch([
  db.prepare(`INSERT OR IGNORE INTO reviews(workspace_id,project_id,revision_id,id,actor,mutation_id,digest,expires_at)
    SELECT workspace_id,id,head,?6,?2,?7,?8,?9 FROM projects
    WHERE workspace_id=?1 AND id=?4 AND head=?5 AND EXISTS(${activeOwner})`)
    .bind(...scopeArgs(s),projectId,revisionId,id,mutation,hash,expiry),
  db.prepare(`INSERT INTO resource_pins SELECT workspace_id,project_id,revision_id,'review',id,expires_at
    FROM reviews WHERE ${where} AND id=?5`).bind(...scopeArgs(s),projectId,id)
 ])
}

export function updateCheck(db:D1Database,s:Scope,projectId:string,id:string,hash:string,device:'desktop'|'phone',status:'pass'|'fail'){
 return db.prepare(`UPDATE reviews SET ${device}=?7 WHERE ${where} AND id=?5 AND digest=?6 AND expires_at>?8
   AND revision_id=(SELECT head FROM projects WHERE workspace_id=?1 AND id=?4)`)
   .bind(...scopeArgs(s),projectId,id,hash,status,Date.now()).run()
}
