import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const origin='http://127.0.0.1:4321'
export const db=sql=>execFileSync('npm',['run','db','--',sql],{stdio:'pipe'})

export async function client(name){
 const cookie='folio-local='+name
 const session=await fetch(origin+'/api/session',{headers:{cookie}})
 assert.equal(session.status,200)
 const {csrf}=await session.json()
 return async(method,path,body,status=200)=>{
  const bytes=body instanceof Uint8Array
  const response=await fetch(origin+'/api'+path,{
   headers:{origin,cookie,'content-type':bytes?'application/octet-stream':'application/json','X-Folio-CSRF':csrf},
   method,body:bytes?body:JSON.stringify(body)
  })
  assert.equal(response.headers.get('cache-control'),'private, no-store')
  assert.ok(response.headers.get('x-request-id'))
  const result=response.headers.get('content-type')?.startsWith('image/')?
   new Uint8Array(await response.arrayBuffer()):await response.json()
  if(status!==null)assert.equal(response.status,status,path+' '+JSON.stringify(result.error))
  return status===null?{result,status:response.status}:result
 }
}
