import assert from 'node:assert/strict'
import {client,db} from './client.mjs'

const a=await client('A'),b=await client('B')
const {projectId}=await b('POST','/projects',{title:'Revision fixture',mutationId:'a555a555-5555-4555-b555-555555555555'})
const p='/projects/'+projectId,r=p+'/revisions'
const head=()=>b('GET',p)
const history=async()=>(await b('GET',r)).revisions
const start=await head(),before=await history()
const request=(base,title)=>({
 mutationId:crypto.randomUUID(),baseRevisionId:base.revisionId,
 document:{...base.document,site:{...base.document.site,title}}
})
const choices=['Blue','Violet'].map(title=>request(start,title))
const race=await Promise.all(choices.map(req=>b('PUT',r,req,null)))
assert.deepEqual(race.map(res=>res.status).sort(),[200,409])
const won=race.findIndex(res=>res.status===200)
const accepted=race[won].result
assert.equal(race[1-won].result.error.code,'conflict')
assert.equal((await head()).revisionId,accepted.revisionId)
assert.equal((await history()).length,before.length+1)
const next=request(await head(),'Another edit')
const [receipt,duplicate]=await Promise.all([b('PUT',r,next),b('PUT',r,next)])
assert.deepEqual(duplicate,receipt)
assert.deepEqual(await b('PUT',r,choices[won]),accepted)
assert.equal((await b('PUT',r,{...choices[won],document:next.document},409)).error.code,'replay')
assert.equal((await b('GET',r+'/'+accepted.revisionId)).document.site.title,choices[won].document.site.title)
assert.equal((await b('GET',r+'/'+start.revisionId)).digest,start.digest)
const latest=await head()
assert.equal(latest.digest,receipt.digest)
assert.equal(latest.document.site.title,'Another edit')
const bad=request(latest,'Malformed')
bad.document.assets={alien:{purpose:'display',type:'image/png',bytes:500,width:1,height:1,digest:'0'.repeat(64)}}
await b('PUT',r,bad,422)
await b('PUT',r,{...next,document:{...next.document,version:9}},422)
await a('GET',r,undefined,404)
await a('GET',r+'/'+receipt.revisionId,undefined,404)
await a('PUT',r,next,404)
assert.match(projectId,/^[a-f0-9-]{36}$/)
try{
 db(`CREATE TRIGGER fixture_abort_save BEFORE INSERT ON receipts WHEN NEW.project_id='${projectId}' AND NEW.operation='save' BEGIN SELECT RAISE(ABORT, 'fixture interruption'); END;`)
 await b('PUT',r,request(latest,'Interrupted'),503)
}finally{
 db('DROP TRIGGER IF EXISTS fixture_abort_save')
}
assert.deepEqual(await head(),latest)
assert.equal((await history()).length,before.length+2)
console.log('Revision race, replay, altered retry, invalid assets, private history and transactional interruption passed')
