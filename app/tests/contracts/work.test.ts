import {test} from 'node:test'
import assert from 'node:assert/strict'
import {addPage,addWork,blank,copyWork,editWork,linkWork,projectVisitor,removeWork,unusedProjects,workPlacements} from '../../src/document'

test('linking and unlinking preserve independent local values and displaced records',()=>{
 const doc=blank('Studies')
 const home=doc.site.homeId
 const work=editWork(addWork(addPage({doc,pageId:home},'Work','work')),{title:'First study',body:'Details'},{state:'included',caption:'Original'})
 const copy=editWork(copyWork(work,home),{title:'Home study',body:'Hidden text'},{state:'included',hideBody:true,caption:'Local'})
 const projected=projectVisitor(copy.doc)
 assert(!JSON.stringify(projected.document).includes('Hidden text'))
 const linked=linkWork(copy,work.selected!)
 const id=work.doc.nodes[work.selected!].recordId!
 assert.equal(workPlacements(linked.doc,id).length,2)
 assert.equal(unusedProjects(linked.doc)[0].title,'Home study')
 assert.equal(linked.doc.nodes[linked.selected!].caption,'Local')
 const detached=copyWork(linked,home,true)
 assert.notEqual(detached.doc.nodes[detached.selected!].recordId,id)
 assert.equal(detached.doc.nodes[detached.selected!].caption,'Local')
 assert.equal(Object.keys(projectVisitor(linked.doc).document.records).length,1)
 const removed=removeWork(linked,id)
 assert.equal(workPlacements(removed.doc,id).length,1)
 const gone=removeWork(linked,id,true)
 assert.equal(workPlacements(gone.doc,id).length,0)
 assert.deepEqual(projectVisitor(gone.doc).document.records,{})
 linked.doc.nodes[work.selected!].locked=true
 assert.throws(()=>removeWork(linked,id,true),/Unlock/)
 assert.throws(()=>editWork(linked,{title:'Changed',body:'New'},{state:'included'}),/Unlock/)
})
test('link to an unpublished source never auto-includes the source placement',()=>{
 const doc=blank('Studio')
 const first=addWork({doc,pageId:doc.site.homeId})
 const second=addWork(first)
 const joined=linkWork(second,first.selected!)
 const published=editWork(joined,{title:'Public',body:'Summary'},{state:'included'})
 const site=projectVisitor(published.doc).document
 assert(!site.nodes[first.selected!])
 assert(site.nodes[second.selected!])
})
