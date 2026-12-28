import {active,activeOwner,scopeArgs,type Scope} from './accounts'
import type {Bindings} from '../services/session'

const day=86400000
// Pins and the current head are outside the ordinary quota. Keep the last
// successful revision in each of the seven most recent UTC days of activity.
const candidates=`WITH ordered AS (
 SELECT r.rowid AS rid,r.project_id,r.created_at,r.id,
  ROW_NUMBER() OVER (PARTITION BY r.project_id, r.created_at/86400000
     ORDER BY r.created_at DESC,r.rowid DESC) AS day_position,
  DENSE_RANK() OVER (PARTITION BY r.project_id ORDER BY r.created_at/86400000 DESC) AS day_rank
 FROM revisions r WHERE r.workspace_id=?1 AND r.snapshot_state='retained'
), ordinary AS (
 SELECT o.rid,o.day_position,o.day_rank,
  ROW_NUMBER() OVER (PARTITION BY o.project_id ORDER BY o.created_at DESC,o.rid DESC) AS position
 FROM ordered o JOIN projects p ON p.workspace_id=?1 AND p.id=o.project_id
 JOIN revisions r ON r.rowid=o.rid
 WHERE o.id<>p.head AND r.origin NOT IN ('import','migration')
 AND NOT EXISTS (SELECT 1 FROM resource_pins pin WHERE pin.workspace_id=?1
  AND pin.project_id=o.project_id AND pin.revision_id=o.id AND (pin.expires_at IS NULL OR pin.expires_at>?4))
)
SELECT rid FROM ordinary WHERE position>30 AND (day_position>1 OR day_rank>7)`
const orphan=`NOT EXISTS(SELECT 1 FROM revision_assets m WHERE m.workspace_id=?1 AND m.asset_id=assets.id)
 AND NOT EXISTS(SELECT 1 FROM asset_pins p WHERE p.workspace_id=?1 AND p.asset_id=assets.id
  AND (p.expires_at IS NULL OR p.expires_at>?4))`

// Internal maintenance only. The clock is never accepted from an HTTP request.
export async function collectRetained(b:Bindings,s:Scope,now=Date.now()){
 const {DB:db,BUCKET:bucket}=b
 const params=[...scopeArgs(s),now]
 const guard=`workspace_id=?1 AND EXISTS(${activeOwner})`
 const mark=async(table:'revisions'|'assets',state:'snapshot_state'|'state',eligible:string)=>{
  const where=`${guard} AND ${state}='${table==='revisions'?'retained':'ready'}'`
  await db.batch([
   db.prepare(`UPDATE ${table} SET remove_after=CASE WHEN (${eligible})
    THEN COALESCE(remove_after,?4+86400000) ELSE NULL END WHERE ${where}`).bind(...params),
   db.prepare(`UPDATE ${table} SET ${state}='retiring' WHERE ${where}
    AND remove_after<=?4 AND (${eligible})`).bind(...params)
  ])
 }
 await mark('revisions','snapshot_state',`rowid IN (${candidates})`)
 const revisions=await db.prepare(`SELECT project_id,id,body_key FROM revisions
  WHERE ${guard} AND snapshot_state='retiring' LIMIT 40`).bind(...scopeArgs(s))
  .all<{project_id:string,id:string,body_key:string}>()
 // A failed R2 delete leaves retiring rows fenced and safe to retry.
 if(revisions.results.length){
  await bucket.delete(revisions.results.map(r=>r.body_key))
  const ids=JSON.stringify(revisions.results.map(r=>[r.project_id,r.id]))
  const filter=`SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?4)`
  await db.batch([
   db.prepare(`UPDATE revisions SET snapshot_state='expired' WHERE ${guard} AND snapshot_state='retiring'
    AND (project_id,id) IN (${filter})`).bind(...scopeArgs(s),ids),
   db.prepare(`DELETE FROM revision_assets WHERE ${guard}
    AND (project_id,revision_id) IN (${filter})`).bind(...scopeArgs(s),ids)
  ])
 }
 await mark('assets','state',orphan)
 const media=await db.prepare(`SELECT id,source_key,display_key FROM assets
  WHERE ${guard} AND state='retiring' LIMIT 40`).bind(...scopeArgs(s))
  .all<{id:string,source_key:string,display_key:string|null}>()
 if(media.results.length){
  await bucket.delete(media.results.flatMap(a=>a.display_key?[a.source_key,a.display_key]:[a.source_key]))
  await db.prepare(`UPDATE assets SET state='expired' WHERE ${guard} AND state='retiring'
   AND id IN (SELECT value FROM json_each(?4))`).bind(...scopeArgs(s),JSON.stringify(media.results.map(a=>a.id))).run()
 }
 return {revisions:revisions.results.length,assets:media.results.length}
}

// Sweep only keys minted under this workspace's upload and revision namespaces.
// A single page per call bounds work. Callers resume from nextCursor.
export async function sweepStaged(b:Bindings,s:Scope,folder:'drafts'|'originals'|'images'|'parts',cursor?:string,now=Date.now()){
 if(!await active(b.DB,s))throw Error('Inactive owner')
 const prefix=folder+'/'+s.workspaceId+'/'
 const page=await b.BUCKET.list({prefix,limit:100,cursor})
 const old=page.objects.filter(o=>o.uploaded.getTime()<=now-day&&/^[0-9a-f-]{36}$/.test(o.key.slice(prefix.length))).map(o=>o.key)
 let removed=0
 if(old.length){
  // No caller can choose a storage key or reattach an abandoned object.
  const names=await b.DB.prepare(`SELECT value AS name FROM json_each(?4) j WHERE EXISTS(${activeOwner})
   AND NOT EXISTS(SELECT 1 FROM revisions r WHERE r.workspace_id=?1 AND r.body_key=j.value)
   AND NOT EXISTS(SELECT 1 FROM assets a WHERE a.workspace_id=?1 AND (a.source_key=j.value OR a.display_key=j.value))
   AND NOT EXISTS(SELECT 1 FROM upload_parts u JOIN assets a ON u.workspace_id=a.workspace_id AND a.id=u.asset_id
    WHERE u.workspace_id=?1 AND u.object_key=j.value AND a.state='pending')`)
   .bind(...scopeArgs(s),JSON.stringify(old)).all<{name:string}>()
  if(names.results.length)await b.BUCKET.delete(names.results.map(row=>row.name))
  removed=names.results.length
 }
 return {removed,nextCursor:page.truncated?page.cursor:undefined}
}
