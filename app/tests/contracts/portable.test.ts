import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blank,parse,projectVisitor,type Design} from '../../src/document'
import {pageFile} from '../../src/renderer'
import {staticFiles} from '../../src/renderer/server'
import {zipLength,type ZipInput} from '../../src/server/storage/zip'

function fixture():Design{
 const doc=blank('Selected works')
 const home=doc.site.homeId
 doc.site.pageIds=[home,'work','draft']
 doc.site.navigation=[home,'work','draft']
 doc.pages[home].sections=['intro']
 doc.pages.work={id:'work',name:'Work',slug:'work',state:'included',sections:['projects']}
 doc.pages.draft={id:'draft',name:'DRAFT_MARKER',slug:'draft-only',state:'draft',sections:['draftSection']}
 doc.nodes={
  intro:{id:'intro',kind:'section',state:'included',children:['title','bio','button','portrait','sample'],layout:{},anchor:'intro'},
  title:{id:'title',kind:'heading',state:'included',children:[],layout:{},text:'Selected work'},
  bio:{id:'bio',kind:'text',state:'included',children:[],layout:{},text:'Hello visitor'},
  button:{id:'button',kind:'link',state:'included',children:[],layout:{},text:'See work',link:{kind:'page',pageId:'work',sectionId:'projects'}},
  portrait:{id:'portrait',kind:'image',state:'included',children:[],layout:{width:96,height:64},assetId:'asset1',alt:'Portrait'},
  sample:{id:'sample',kind:'heading',state:'sample',children:[],layout:{},text:'SAMPLE_MARKER'},
  projects:{id:'projects',kind:'section',state:'included',children:['projectsTitle','back','draftHeading'],layout:{},anchor:'projects'},
  projectsTitle:{id:'projectsTitle',kind:'heading',state:'included',children:[],layout:{},text:'Projects'},
  back:{id:'back',kind:'link',state:'included',children:[],layout:{},text:'Back home',link:{kind:'page',pageId:home}},
  draftHeading:{id:'draftHeading',kind:'heading',state:'draft',children:[],layout:{},text:'DRAFT_MARKER'},
  draftSection:{id:'draftSection',kind:'section',state:'included',children:[],layout:{},anchor:'draft'}
 }
 doc.assets={asset1:{purpose:'display',type:'image/webp',bytes:256,width:96,height:64,digest:'a'.repeat(64)}}
 doc.private={[home]:{notes:'PRIVATE_MARKER'}}
 return parse(doc)
}

function render(doc:Design){
 const projected=projectVisitor(doc)
 const visitor=projected.document
 const routes=visitor.site.pageIds.map(id=>({id,file:pageFile(visitor,id)}))
 const media=new Map(projected.media.map(id=>[id,`assets/${id}.webp`]))
 return {projected,files:staticFiles(visitor,routes,media)}
}

test('two-page export has relative pages, anchors, assets and media',()=>{
 const {projected,files}=render(fixture())
 assert.deepEqual(projected.media,['asset1'])
 assert.deepEqual([...files.keys()].sort(),['assets/site.css','assets/site.js','index.html','work/index.html'])
 const home=files.get('index.html')!
 const work=files.get('work/index.html')!
 assert.match(home,/<title>Selected works<\/title>/)
 assert.match(home,/href="work\/index\.html#projects"/)
 assert.match(home,/id="intro"/)
 assert.match(home,/href="assets\/site\.css"/)
 assert.match(home,/src="assets\/site\.js"/)
 assert.match(home,/src="assets\/asset1\.webp"/)
 assert.match(work,/href="\.\.\/index\.html"/)
 assert.match(work,/id="projects"/)
 assert.match(work,/href="\.\.\/assets\/site\.css"/)
 assert.match(work,/src="\.\.\/assets\/site\.js"/)
 assert.match(work,/Projects/)
})

test('private, draft and sample markers never enter generated files',()=>{
 const {files}=render(fixture())
 const output=[...files.values()].join('\n')
 for(const marker of ['PRIVATE_MARKER','DRAFT_MARKER','SAMPLE_MARKER'])assert(!output.includes(marker),marker)
 assert.deepEqual([...files.keys()].filter(k=>k.endsWith('.html')),['index.html','work/index.html'])
 assert(!files.has('draft-only/index.html'))
 assert.match(files.get('index.html')!,/Selected work/)
 assert.match(files.get('work/index.html')!,/Projects/)
})

test('static HTML escapes user text and avoids root-absolute or remote local references',()=>{
 const doc=blank('<script>alert(1)</script> & Co')
 const home=doc.site.homeId
 doc.pages[home].sections=['intro']
 doc.nodes={
  intro:{id:'intro',kind:'section',state:'included',children:['heading','body'],layout:{}},
  heading:{id:'heading',kind:'heading',state:'included',children:[],layout:{},text:'<script>alert(1)</script> & <b>bold</b>'},
  body:{id:'body',kind:'text',state:'included',children:[],layout:{},text:'A & B <img src=x onerror=alert(1)>'}
 }
 const files=staticFiles(parse(doc),[{id:home,file:'index.html'}],new Map())
 const page=files.get('index.html')!
 assert(!/<script>alert/i.test(page))
 assert(!page.includes('<b>bold</b>'))
 assert(!page.includes('<img src=x'))
 assert(page.includes('&lt;script&gt;alert(1)&lt;/script&gt;'))
 assert(page.includes('&amp;'))
 for(const file of files.values()){
  assert(!/(?:src|href)\s*=\s*["']\/(?!\/)/.test(file))
  assert(!/(?:src|href)\s*=\s*["']https?:\/\//.test(file))
 }
 assert(!/https?:\/\//.test(page))
})

const entry=(path:string,size=10):ZipInput=>({path,size,open:async()=>{throw Error('not opened')}})

test('zipLength accepts safe paths deterministically and rejects unsafe archives',()=>{
 const safe=[entry('index.html',12),entry('work/index.html',7),entry('assets/site.css',3)]
 const length=zipLength(safe)
 assert.equal(zipLength(safe),length)
 assert(length>=22+12+7+3)
 for(const bad of ['../evil','/absolute','assets\\evil','assets/../evil','a//b']){
  assert.throws(()=>zipLength([entry(bad)]),/Invalid or duplicate archive path/,bad)
 }
 assert.throws(()=>zipLength([entry('Foo.txt'),entry('foo.txt')]),/Invalid or duplicate archive path/)
 assert.throws(()=>zipLength([entry('same.txt'),entry('same.txt')]),/Invalid or duplicate archive path/)
 for(const device of ['con.txt','assets/NUL','COM1.png','lpt9.txt']){
  assert.throws(()=>zipLength([entry(device)]),/Invalid or duplicate archive path/,device)
 }
 assert.ok(zipLength(Array.from({length:1000},(_,i)=>entry(`file-${i}.txt`,1)))>0)
 assert.throws(()=>zipLength(Array.from({length:1001},(_,i)=>entry(`file-${i}.txt`,1))),/Archive exceeds limits/)
 assert.throws(()=>zipLength([entry('large.bin',300*1024*1024)]),/Archive exceeds limits/)
 assert.throws(()=>zipLength([entry('negative.bin',-1)]),/Invalid archive entry size/)
 assert.throws(()=>zipLength([entry('nan.bin',Number.NaN)]),/Invalid archive entry size/)
})
