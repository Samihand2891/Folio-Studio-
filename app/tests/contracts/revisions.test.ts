import assert from 'node:assert/strict'
import {test} from 'node:test'
import {blank} from '../../src/document'
import {saveRevision,type Bindings,type Session} from '../../src/server'

test('interrupted R2 staging never submits a revision batch',async()=>{
 const baseRevisionId=crypto.randomUUID()
 const mutationId=crypto.randomUUID()
 let attempted=false
 const b={
  BUCKET:{put:async()=>{throw Error('fixture interruption')}},
  DB:{
   prepare:()=>({bind:()=>({first:async(key:string)=>key==='head'?baseRevisionId:null})}),
   batch:()=>{attempted=true}
  }
 } as unknown as Bindings
 await assert.rejects(saveRevision(b,{} as Session,crypto.randomUUID(),
  {document:blank('Private'),baseRevisionId,mutationId}),/fixture interruption/)
 assert.equal(attempted,false)
})
