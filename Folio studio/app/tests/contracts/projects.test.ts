import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blank,parse} from '../../src/document'
import {createProject,type Bindings,type Session} from '../../src/server'
test('blank excludes private data and rejects cycles, ownership claims and script URLs',()=>{
 const d=blank('Sample')
 assert.deepEqual(d.private,{})
 assert.throws(()=>parse({...d,owner:'B'}))
 const page=d.pages[d.site.homeId]
 page.sections.push('section')
 d.nodes.section={kind:'section',id:'section',layout:{},state:'included',children:['section']}
 assert.throws(()=>parse(d))
 d.nodes.section.children=[]
 d.nodes.section.link={kind:'external',url:'javascript:alert()'}
 assert.throws(()=>parse(d))
})
test('failed object staging never reaches a database commit',async()=>{
 let attempted=false
 const b={DB:{prepare:()=>({bind:()=>({first:async()=>null})}),batch:()=>{attempted=true}},BUCKET:{put:async()=>{throw Error('write failed')}}} as unknown as Bindings
 await assert.rejects(createProject(b,{} as Session,{title:'Example',mutationId:crypto.randomUUID()}),/write failed/)
 assert.equal(attempted,false)
})
