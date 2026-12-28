import assert from 'node:assert/strict'
const origin='http://127.0.0.1:4321'
async function client(name){
 const cookie='folio-local='+name
 const {csrf}=await (await fetch(origin+'/api/session',{headers:{cookie}})).json()
 return async(path='',body,status=200)=>{
 const res=await fetch(origin+'/api/projects'+path,{headers:{origin,cookie,'content-type':'application/json','X-Folio-CSRF':csrf},method:body?'POST':'GET',body:JSON.stringify(body)})
 const value=await res.json()
 assert.equal(res.status,status,JSON.stringify(value.error))
 return value
 }
}
const a=await client('A'),b=await client('B')
const payload={title:'Morning study',mutationId:'024ef696-9408-49d2-babf-b27f9774fb89'}
const [first,retry]=await Promise.all([a('',payload),a('',payload)])
assert.deepEqual(first,retry)
const path='/'+first.projectId
const {document:d}=await a(path)
assert.equal(d.site.title,payload.title)
assert.equal(d.pages[d.site.homeId].name,'Home')
assert.deepEqual(d.nodes,{})
assert.equal((await a()).projects.filter(p=>p.projectId===first.projectId).length,1)
assert(!(await b()).projects.some(p=>p.projectId===first.projectId))
await b(path,undefined,404)
await a('',{...payload,title:'Altered'},409)
await a('',{...payload,mutationId:crypto.randomUUID(),document:{...d,site:{...d.site,pageIds:[]}}},422)
console.log('Durable Home, scoped list, replay, invalid tree and foreign read passed')
