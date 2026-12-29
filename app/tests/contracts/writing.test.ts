import {test} from 'node:test'
import assert from 'node:assert/strict'
import {addEntry,editPage,entries,pageFile,projectVisitor,writingStarter} from '../../src/document'
import {staticFiles} from '../../src/renderer/server'

test('Writing instances are independent, dated links derive from included pages and survive renames',()=>{
 const doc=writingStarter('Small editions')
 const second=writingStarter('Small editions')
 assert.notEqual(doc.site.homeId,second.site.homeId)
 assert.equal(doc.site.starter?.version,1)
 const pageId=doc.site.pageIds[1]
 const first=addEntry({doc,pageId},'Soft blue','2026-01-31','The color of a winter morning.','included')
 const secondDraft=addEntry({...first,pageId},'Private entry','2026-02-10','DRAFT')
 assert.equal(entries(secondDraft.doc,pageId).length,3)
 assert.throws(()=>addEntry({doc,pageId},'Bad date','2026-02-29','Example'))
 assert.throws(()=>addEntry({doc,pageId},'Empty body','2026-01-02','  '))
 const renamed=editPage({...secondDraft,pageId},{name:'Journal'})
 const visitor=projectVisitor(renamed.doc)
 assert.deepEqual(visitor.issues,[])
 const d=visitor.document
 assert.deepEqual(entries(d,pageId).map(p=>p.name),['Soft blue'])
 const files=staticFiles(d,d.site.pageIds.map(id=>({id,file:pageFile(d,id)})),new Map())
 assert.match(files.get('writing/index.html')!,/href="\.\.\/writing\/soft-blue\/index\.html"/)
 assert.match(files.get('writing/soft-blue/index.html')!,/Back to Journal/)
 assert.doesNotMatch([...files.values()].join(' '),/DRAFT|Rowan Vale|pocket of blue|example\.invalid|Private entry/)
 assert.deepEqual(doc.site.pageIds.length,3)
 assert.equal(second.pages[second.site.pageIds[1]].name,'Writing')
})

test('an empty dated article can be edited but cannot silently enter the website',()=>{
 const doc=writingStarter('Notebook')
 const entry=addEntry({doc,pageId:doc.site.pageIds[1]},'Day one','2026-04-02','Body','included')
 const section=entry.doc.pages[entry.pageId].sections[0]
 entry.doc.nodes[entry.doc.nodes[section].children[0]].text='   '
 assert.equal(projectVisitor(entry.doc).issues[0].code,'entry-empty')
})
