import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blank,defineCatalog,parse,starterTemplates,writingStarter} from '../../src/document'

test('legacy starters and retired starter versions reopen independently of catalog membership',()=>{
  for (const design of [blank('Home'),writingStarter('Work')]) {
    assert.deepEqual(parse(design),design)
    design.site.starter={name:'archived-portfolio',version:3}
    assert.deepEqual(parse(design),design)
    design.site.starter.name='../images'
    assert.throws(()=>parse(design))
  }
})

test('catalog rejects ambiguous definitions and private source data',()=>{
  const entry=starterTemplates[0]
  assert.throws(()=>defineCatalog([entry,entry]),/Duplicate/)
  assert.throws(()=>defineCatalog([{...entry,id:'blank'}]),/reserved/)
  const bad=defineCatalog([{...entry,create(title){
    const doc=entry.create(title)
    doc.private[doc.site.homeId]={notes:'PRIVATE'}
    return doc
  }}])
  assert.throws(()=>bad[0].create('Home'),/private/)
})

test('each starter creates an independent editable document with matching provenance',()=>{
  for(const entry of starterTemplates){
    const first=entry.create('One')
    const second=entry.create('Two')
    assert.notEqual(first.site.homeId,second.site.homeId)
    assert.equal(first.site.starter?.name,entry.id)
    assert.ok(Object.keys(first.nodes).every(id=>!second.nodes[id]))
    assert.ok(Object.keys(first.records).every(id=>!second.records[id]))
  }
})
