import assert from 'node:assert/strict'
import {test} from 'node:test'
import {blank,changeText,formatText,insert,parse,projectVisitor,setTextKind,type Snapshot} from '../../src/document'
import {staticFiles} from '../../src/renderer/server'

function fixture():Snapshot{
 const doc=blank('Typeset notes')
 const pageId=doc.site.homeId
 return changeText(insert({doc,pageId},'heading','heading','section'),'heading','Coastal notes')
}
test('selected formatting survives insertion and partial toggles without losing other styles',()=>{
 let state=fixture()
 state=formatText(state,'heading',{from:0,to:7},'bold')
 state=formatText(state,'heading',{from:0,to:7},'italic')
 state=changeText(state,'heading','📓 Coastal notes')
 assert.deepEqual(state.doc.nodes.heading.marks,[
   {kind:'bold',from:3,to:10},{kind:'italic',from:3,to:10}
 ])
 state=formatText(state,'heading',{from:5,to:8},'bold')
 assert.deepEqual(state.doc.nodes.heading.marks,[
   {kind:'bold',from:3,to:5},{kind:'italic',from:3,to:10},{kind:'bold',from:8,to:10}
 ])
 const corrupt=structuredClone(state.doc)
 corrupt.nodes.heading.marks=[{kind:'bold',from:0,to:9999}]
 assert.throws(()=>parse(corrupt),/ranges inside the text/)
})

test('inline destinations validate and export as semantic, relative markup',()=>{
 let state=fixture()
 state=setTextKind(state,'heading','h2')
 state=formatText(state,'heading',{from:0,to:7},'link',{kind:'page',pageId:state.pageId,sectionId:'section'})
 state=formatText(state,'heading',{from:0,to:7},'italic')
 const {document,issues}=projectVisitor(state.doc)
 assert.equal(issues.length,0)
 const html=staticFiles(document,[{id:state.pageId,file:'index.html'}],new Map()).get('index.html')!
 assert.match(html,/<h2\b[\s\S]*?href="#section-section"><em>Coastal<\/em><\/a> notes<\/h2>/)
 const invalid=structuredClone(state.doc)
 invalid.nodes.section.state='draft'
 invalid.nodes.section.children=[]
 // Move the formatted node out of the draft section so Review has a visible broken link.
 invalid.pages[state.pageId].sections.unshift('intro')
 invalid.nodes.intro={id:'intro',kind:'section',state:'included',layout:{},children:['heading']}
 assert.equal(projectVisitor(parse(invalid)).issues[0]?.code,'link-missing')
})
