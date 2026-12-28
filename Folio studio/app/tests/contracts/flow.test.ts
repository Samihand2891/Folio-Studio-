import {test} from 'node:test'
import assert from 'node:assert/strict'
import {flowChildren,movePlacement,parse,placementProblem,projectVisitor,type Design} from '../../src/document'
import {staticFiles} from '../../src/renderer/server'

function fixture():Design{
 return parse({
  version:2,site:{title:'Field studies',homeId:'home',pageIds:['home','work'],navigation:['home','work'],theme:{}},
  pages:{home:{id:'home',name:'Home',slug:'home',state:'included',sections:['intro']},
   work:{id:'work',name:'Work',slug:'work',state:'included',sections:['work-intro']}},
  nodes:{
   intro:{id:'intro',kind:'section',state:'included',children:['text','photo'],layout:{order:['text','photo']},phone:{order:['photo','text']}},
   text:{id:'text',kind:'heading',state:'included',children:[],text:'A first study',layout:{}},
   photo:{id:'photo',kind:'image',state:'included',children:[],layout:{width:240,height:180},assetId:'asset',alt:'Portrait'},
   'work-intro':{id:'work-intro',kind:'section',state:'included',children:['locked'],layout:{}},
   locked:{id:'locked',kind:'text',state:'included',children:[],text:'Locked object',locked:true,layout:{}},
  },
  assets:{asset:{purpose:'display',type:'image/png',digest:'a'.repeat(64),width:240,height:180,bytes:401}},
  records:{},private:{photo:{notes:'PHOTO_NOTE_MARKER'}},
 })
}
test('side placement wraps stable IDs in responsive columns and updates both reading orders',()=>{
 const source=fixture()
 const original={doc:source,pageId:'home',selected:'photo'}
 const moved=movePlacement(original,'photo','text','left','new-row')
 assert.deepEqual(source.nodes.intro.children,['text','photo'])
 assert.deepEqual(moved.doc.nodes.intro.layout.order,['new-row'])
 assert.deepEqual(moved.doc.nodes.intro.phone?.order,['new-row'])
 assert.deepEqual(flowChildren(moved.doc.nodes['new-row']),['photo','text'])
 const projected=projectVisitor(moved.doc)
 assert.equal(projected.issues.length,0)
 const files=staticFiles(projected.document,[{id:'home',file:'index.html'},{id:'work',file:'work/index.html'}],
   new Map([['asset','assets/portrait.webp']]))
 const home=files.get('index.html')!
 assert.match(home,/grid-template-columns:repeat\(auto-fit/)
 assert(home.indexOf('alt="Portrait"')<home.indexOf('A first study'))
 assert(!home.includes('PHOTO_NOTE_MARKER'))
 const vertical=movePlacement(moved,'photo','text','after')
 assert.deepEqual(vertical.doc.nodes.intro.children,['new-row','photo'])
 assert.deepEqual(vertical.doc.private.photo,source.private.photo)
})
test('locked sources, locked destinations and nested cycles are rejected without mutation',()=>{
 const input={doc:fixture(),pageId:'home'}
 assert.match(placementProblem(input.doc,'photo','locked','left')??'',/Unlock/)
 assert.throws(()=>movePlacement(input,'locked','text','before'),/Unlock/)
 const nested=movePlacement(input,'photo','text','right','nested')
 assert.throws(()=>movePlacement(nested,'nested','photo','left'),/itself/)
 assert.deepEqual(input.doc.nodes.intro.children,['text','photo'])
})
