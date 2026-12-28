import {activeOwner,scopeArgs,type Scope} from './accounts'
import {storageBytes} from './assets'

type Checkpoint={checkpointId:string,revisionId:string,name:string,createdAt:number,automatic:number}
const fields='id AS checkpointId,revision_id AS revisionId,name,created_at AS createdAt,automatic'
const scoped=`workspace_id=?1 AND project_id=?4 AND EXISTS(${activeOwner})`

export async function listCheckpoints(db:D1Database,s:Scope,project:string){
 return (await db.prepare(`SELECT ${fields} FROM checkpoints WHERE ${scoped} ORDER BY created_at DESC`)
  .bind(...scopeArgs(s),project).all<Checkpoint>()).results
}
export async function usedBytes(db:D1Database,s:Scope){
 return db.prepare(`SELECT ${storageBytes} AS bytes WHERE EXISTS(${activeOwner})`)
  .bind(...scopeArgs(s)).first<number>('bytes')
}

export async function checkpoint(db:D1Database,s:Scope,project:string,revision:string,
 name:string,mutation:string,hash:string){
 const [,receipt]=await db.batch([
  db.prepare(`INSERT OR IGNORE INTO checkpoints
   SELECT workspace_id,project_id,id,?6,?7,?8,?2,?9,?10,0 FROM revisions
    WHERE ${scoped} AND id=?5 AND snapshot_state='retained'`)
   .bind(...scopeArgs(s),project,revision,crypto.randomUUID(),name,Date.now(),mutation,hash),
  db.prepare(`SELECT ${fields},request_digest AS requestDigest FROM checkpoints
   WHERE ${scoped} AND actor=?2 AND mutation_id=?5 AND automatic=0`)
   .bind(...scopeArgs(s),project,mutation)
 ])
 return receipt.results[0] as (Checkpoint & {requestDigest:string})|undefined
}
