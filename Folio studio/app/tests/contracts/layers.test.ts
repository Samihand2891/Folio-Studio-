import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blank,addGroup,addShape,layerAction,editNode,activeGroup,projectVisitor,insert,moveIntoGroup} from '../../src/document'
test('layer copies are independent and private labels and locks are not projected',()=>{
 const doc=blank('Studies')
 const group=addGroup({doc,pageId:doc.site.homeId})
 const circle=editNode(addShape(group,'circle'),{layerName:'Private name'})
 const copy=layerAction(circle,'duplicate')
 assert.notEqual(copy.selected,circle.selected)
 assert.equal(activeGroup(copy)?.children.length,2)
 const locked=editNode({...copy,selected:group.selected},{locked:true})
 assert.throws(()=>layerAction({...locked,selected:copy.selected},'remove'))
 const result=projectVisitor(locked.doc)
 assert.deepEqual(result.issues,[])
 assert.equal(result.document.nodes[group.selected!].locked,undefined)
 assert.equal(result.document.nodes[copy.selected!].layerName,undefined)
 assert.equal(result.document.nodes[copy.selected!].shape,'circle')
 const text=insert({...circle,selected:undefined},'text','label','section')
 const moved=moveIntoGroup(text,group.selected!)
 assert.equal(activeGroup(moved)?.children.at(-1),'label')
})
