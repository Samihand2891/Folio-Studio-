import assert from 'node:assert/strict'
import {client,db} from './client.mjs'

// Run alone. C must be uninvited before and after this synthetic local check.
const probe=()=>fetch('http://127.0.0.1:4321/api/session',{headers:{cookie:'folio-local=C'}})
assert.equal((await probe()).status,403)
const ws='quota-'+crypto.randomUUID()
try{
 db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${ws}','local','c@example.invalid');
 WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i<25)
 INSERT INTO assets(workspace_id,id,purpose,type,bytes,digest,state,created_at,expires_at)
 SELECT '${ws}','quota-'||i,'display','image/png',10485760-CASE WHEN i=25 THEN 512 ELSE 0 END,
 'quota-'||i,'pending',0,9999999999999 FROM n;`)
 const c=await client('C')
 const requests=['a','b'].map(token=>({type:'image/png',purpose:'display',extension:'png',bytes:512,
  mutationId:crypto.randomUUID(),digest:token.repeat(64)}))
 const results=await Promise.all(requests.map(r=>c('POST','/assets',r,null)))
 assert.deepEqual(results.map(r=>r.status).sort(),[200,429])
 const i=results.findIndex(r=>r.status===200)
 assert.deepEqual(await c('POST','/assets',requests[i]),results[i].result)
 const id=results[i].result.assetId
 db(`WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i<5)
 INSERT INTO upload_leases SELECT '${ws}','lease-'||i,9999999999999 FROM n;`)
 await c('PUT','/assets/'+id+'/parts/0',new Uint8Array(512),429)
}finally{
 const sql=['upload_leases','upload_parts','upload_receipts','assets','memberships']
  .map(table=>`DELETE FROM ${table} WHERE workspace_id='${ws}';`).join('\n')
 db(sql)
}
assert.equal((await probe()).status,403)
console.log('Atomic final allowance, reservation replay and part concurrency limit passed')
