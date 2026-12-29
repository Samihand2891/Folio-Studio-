import type {Design} from '../../document'
import type {Bindings} from '../services/session'
import {activeOwner,scopeArgs,type Scope} from './accounts'
import {digest} from '../http'

export type Manifest=Design['assets']
export type Descriptor=Manifest[string]
type Reservation=Pick<Descriptor,'purpose'|'type'|'bytes'|'digest'>
export type AssetRow=Reservation & {
 id:string,state:'pending'|'ready'|'expired'|'retiring',expires_at:number,
 width:number|null,height:number|null,source_key:string|null,
 display_key:string|null,display_bytes:number,display_digest:string|null
}

const day=86400000
// Every active reservation counts once towards source quota. Display variants
// and stored revisions also consume space in the larger workspace budget.
const mediaBytes=`(SELECT COALESCE(SUM(bytes),0) FROM assets WHERE workspace_id=?1 AND state!='expired')`
export const storageBytes=`((SELECT COALESCE(SUM(bytes),0) FROM revisions WHERE workspace_id=?1 AND snapshot_state!='expired')+
 (SELECT COALESCE(SUM(bytes+display_bytes),0) FROM assets WHERE workspace_id=?1 AND state!='expired')+
 (SELECT COALESCE(SUM(body_bytes),0) FROM import_sessions WHERE workspace_id=?1 AND cleaned=0)+
 (SELECT COALESCE(SUM(CASE WHEN status='preparing' THEN 314572800 ELSE COALESCE(bytes,0) END),0) FROM website_exports WHERE workspace_id=?1 AND (body_key IS NOT NULL OR status='preparing')))`

export async function lookup(db:D1Database,s:Scope,id:string){
 return db.prepare(`SELECT * FROM assets WHERE workspace_id=?1 AND id=?4 AND EXISTS(${activeOwner})`)
  .bind(...scopeArgs(s),id).first<AssetRow>()
}

export async function reservation(db:D1Database,s:Scope,mutationId:string){
 return db.prepare(`SELECT request_digest,asset_id FROM upload_receipts WHERE workspace_id=?1
  AND actor=?2 AND mutation_id=?4 AND EXISTS(${activeOwner})`).bind(...scopeArgs(s),mutationId)
  .first<{request_digest:string,asset_id:string}>()
}

export async function reserve(db:D1Database,s:Scope,a:Reservation,mutationId:string,hash:string){
 const now=Date.now()
 await db.batch([
  db.prepare(`UPDATE assets SET state='expired' WHERE workspace_id=?1 AND state='pending'
   AND expires_at<=?4 AND EXISTS(${activeOwner})`).bind(...scopeArgs(s),now),
  db.prepare(`INSERT OR IGNORE INTO assets(workspace_id,id,purpose,type,bytes,digest,state,created_at,expires_at)
   SELECT ?1,?4,?5,?6,?7,?8,'pending',?9,?10 WHERE EXISTS(${activeOwner})
   AND ${mediaBytes}+?7<=262144000 AND ${storageBytes}+?7<=1073741824
   AND NOT EXISTS(SELECT 1 FROM upload_receipts WHERE workspace_id=?1 AND actor=?2 AND mutation_id=?11)`)
   .bind(...scopeArgs(s),crypto.randomUUID(),a.purpose,a.type,a.bytes,a.digest,now,now+day,mutationId),
  db.prepare(`INSERT OR IGNORE INTO upload_receipts SELECT workspace_id,?2,?4,?5,id FROM assets
   WHERE workspace_id=?1 AND purpose=?6 AND digest=?7 AND type=?8 AND bytes=?9
   AND state IN ('pending','ready') AND EXISTS(${activeOwner})`)
   .bind(...scopeArgs(s),mutationId,hash,a.purpose,a.digest,a.type,a.bytes)
 ])
}

type Part={part:number,digest:string,object_key:string}
export async function parts(db:D1Database,s:Scope,id:string){
 return (await db.prepare(`SELECT part,digest,object_key FROM upload_parts WHERE workspace_id=?1
  AND asset_id=?4 AND EXISTS(${activeOwner}) ORDER BY part`).bind(...scopeArgs(s),id).all<Part>()).results
}

export async function lease(db:D1Database,s:Scope){
 const token=crypto.randomUUID(),now=Date.now()
 const [,result]=await db.batch([
  db.prepare('DELETE FROM upload_leases WHERE workspace_id=? AND expires_at<=?').bind(s.workspaceId,now),
  db.prepare(`INSERT INTO upload_leases SELECT ?1,?4,?5 WHERE EXISTS(${activeOwner})
   AND (SELECT COUNT(*) FROM upload_leases WHERE workspace_id=?1)<5`).bind(...scopeArgs(s),token,now+60000)
 ])
 if(!result.meta.changes)return null
 return ()=>db.prepare('DELETE FROM upload_leases WHERE workspace_id=? AND id=?').bind(s.workspaceId,token).run()
}

async function store(b:Bindings,s:Scope,folder:string,bytes:ArrayBuffer,hash:string){
 const key=folder+'/'+s.workspaceId+'/'+crypto.randomUUID()
 if(!await b.BUCKET.put(key,bytes,{sha256:hash,onlyIf:{etagDoesNotMatch:'*'}}))throw Error('Write failed')
 return key
}

export async function storePart(b:Bindings,s:Scope,id:string,part:number,bytes:ArrayBuffer,hash:string){
 const key=await store(b,s,'parts',bytes,hash)
 const result=await b.DB.prepare(`INSERT OR IGNORE INTO upload_parts
  SELECT workspace_id,id,?5,?6,?7 FROM assets WHERE workspace_id=?1 AND id=?4
   AND state='pending' AND expires_at>?8 AND EXISTS(${activeOwner})`)
 .bind(...scopeArgs(s),id,part,hash,key,Date.now()).run()
 if(!result.meta.changes)await b.BUCKET.delete(key)
}

export async function assemble(b:Bindings,s:Scope,a:AssetRow,count:number){
 const rows=await parts(b.DB,s,a.id)
 if(rows.length!==count)return null
 const bytes=new Uint8Array(a.bytes)
 let offset=0
 for(const [index,row] of rows.entries()){
  const chunk=await (await b.BUCKET.get(row.object_key))?.arrayBuffer()
  if(row.part!==index||!chunk||await digest(chunk)!==row.digest)throw Error('Missing part')
  bytes.set(new Uint8Array(chunk),offset)
  offset+=chunk.byteLength
 }
 if(offset!==a.bytes)throw Error('Bad length')
 return bytes.buffer
}

export async function finish(b:Bindings,s:Scope,a:AssetRow,source:ArrayBuffer,output:ArrayBuffer,width:number,height:number){
 const display=a.purpose==='display'
 const hash=display?await digest(output):null
 const sourceKey=await store(b,s,'originals',source,a.digest)
 const displayKey=hash?await store(b,s,'images',output,hash):null
 const result=await b.DB.prepare(`UPDATE assets SET state='ready',source_key=?5,width=?6,height=?7,
  display_key=?8,display_bytes=?9,display_digest=?10 WHERE workspace_id=?1 AND id=?4 AND state='pending'
  AND expires_at>?11 AND EXISTS(${activeOwner}) AND ${storageBytes}+?9<=1073741824`)
 .bind(...scopeArgs(s),a.id,sourceKey,width,height,displayKey,display?output.byteLength:0,hash,Date.now()).run()
 if(!result.meta.changes)await b.BUCKET.delete(displayKey?[sourceKey,displayKey]:sourceKey)
 if(result.meta.changes){
  // Parts stop being dependencies after the verified original becomes durable.
  // Keep part digests for idempotent replies. Delayed cleanup can retry leftovers.
  const keys=(await parts(b.DB,s,a.id)).map(row=>row.object_key)
  if(keys.length)await b.BUCKET.delete(keys)
 }
}

export async function imageObject(b:Bindings,a:AssetRow,source:boolean){
 const key=source?a.source_key:a.display_key
 const hash=source?a.digest:a.display_digest
 const bytes=source?a.bytes:a.display_bytes
 if(!key||!hash)return null
 const object=await b.BUCKET.get(key)
 if(!object||object.size!==bytes)throw Error('Image missing')
 return {body:object.body,bytes,digest:hash,type:source?a.type:'image/webp' as const}
}

// Packaging streams only the verified display derivative. The frozen asset
// descriptor is checked again so a changed manifest or stale row fails closed.
export async function exportDisplay(b:Bindings,s:Scope,id:string,expected:Descriptor){
 const row=await lookup(b.DB,s,id)
 if(!row||row.state!=='ready'||row.purpose!=='display'||!row.display_key||!row.display_digest||!row.display_bytes)
  throw Error('Missing display image')
 if(row.type!==expected.type||row.bytes!==expected.bytes||row.digest!==expected.digest||
    row.width!==expected.width||row.height!==expected.height)
  throw Error('Display image changed')
 return {bytes:row.display_bytes,digest:row.display_digest,open:async()=>{
  const object=await b.BUCKET.get(row.display_key!)
  if(!object||object.size!==row.display_bytes)throw Error('Missing display image')
  return object.body
 }}
}

export function matchesManifest(parameter:string){
 return `NOT EXISTS(SELECT 1 FROM json_each(${parameter}) j LEFT JOIN assets a
  ON a.workspace_id=?1 AND a.id=j.key AND a.state='ready'
   AND a.purpose=json_extract(j.value,'$.purpose') AND a.digest=json_extract(j.value,'$.digest')
   AND a.width=json_extract(j.value,'$.width') AND a.height=json_extract(j.value,'$.height')
   AND a.type=json_extract(j.value,'$.type') AND a.bytes=json_extract(j.value,'$.bytes')
  WHERE a.id IS NULL)`
}

export async function ownsManifest(db:D1Database,s:Scope,manifest:Manifest){
 return !!await db.prepare(`SELECT 1 WHERE EXISTS(${activeOwner}) AND ${matchesManifest('?4')}`)
  .bind(...scopeArgs(s),JSON.stringify(manifest)).first()
}

export function linkAssets(db:D1Database,s:Scope,p:string,id:string,manifest:string){
 return db.prepare(`INSERT INTO revision_assets SELECT workspace_id,project_id,revisions.id,j.key
  FROM revisions,json_each(?) j WHERE workspace_id=? AND project_id=? AND revisions.id=?`
 ).bind(manifest,s.workspaceId,p,id)
}

// Never force a creator to wait for expiry after a proven validation failure.
export async function rejectUpload(b:Bindings,s:Scope,id:string){
 const result=await b.DB.prepare(`UPDATE assets SET state='expired',expires_at=?5
  WHERE workspace_id=?1 AND id=?4 AND state='pending' AND EXISTS(${activeOwner})`)
  .bind(...scopeArgs(s),id,Date.now()).run()
 if(result.meta.changes){
  const keys=(await parts(b.DB,s,id)).map(row=>row.object_key)
  if(keys.length)await b.BUCKET.delete(keys)
 }
}
