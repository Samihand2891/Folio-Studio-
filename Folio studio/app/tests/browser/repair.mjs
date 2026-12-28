import assert from 'node:assert/strict'
import {unzipSync} from 'fflate'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {actor,button,launch,origin} from './helpers.mjs'
import {client,db} from '../workers/client.mjs'
const workspace='repair-'+crypto.randomUUID()
assert.equal((await fetch(origin+'/api/session',{headers:{cookie:'folio-local=R'}})).status,403)
const browser=await launch()
try{
 db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${workspace}','local','r@example.invalid')`)
 const r=await client('R')
 const node=(id,kind,text,link)=>({id,kind,text,link,layout:{},children:[],state:'included'})
 const title='Repair fixture'
 await r('POST','/projects',{title,mutationId:crypto.randomUUID(),document:{
 version:2,site:{title,homeId:'home',pageIds:['home'],navigation:['home'],theme:{}},
 pages:{home:{id:'home',name:'Home',state:'included',slug:'home',sections:['s']}},
 nodes:{s:{...node('s','section'),children:['hidden','hero','action','external']},
 hidden:{...node('hidden','heading','Hidden sibling'),layout:{hidden:true}},
 hero:node('hero','heading','Long coastal study notes'),
 action:node('action','link','Read more',{kind:'unresolved',label:'Missing'}),
 external:node('external','link','Details',{kind:'external',url:'https://example.invalid'})},private:{},records:{},assets:{}}})
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 p.setDefaultTimeout(7500)
 // Reproduce a narrow clipping regression in the test renderer. Normal headings grow naturally.
 await p.addInitScript(()=>{
  const attach=Element.prototype.attachShadow
  Element.prototype.attachShadow=function(opts){
   const root=attach.call(this,opts)
   const style=document.createElement('style')
   style.textContent='@container visitor (width < 400px){h1{max-height:65px;overflow:hidden}}'
   root.append(style)
   return root
  }
 })
 const click=name=>button(p,name).click()
 await actor(p,'R')
 await click(/Repair fixture/)
 const review=async()=>{await click(await button(p,'Return to Review').count()?'Return to Review':'Review');await p.getByText('Checked all pages at 7 widths').waitFor()}
 const problem=pattern=>p.locator('.review-checks li').filter({hasText:pattern})
 const fix=async(pattern,id)=>{
  await problem(pattern).getByRole('button',{name:'Fix in editor'}).click()
  await p.locator('[data-folio-node='+id+'][data-selected=true]:focus').waitFor()
 }
 await review()
 assert(await button(p,'Prepare website ZIP').isDisabled())
 await problem(/Content is clipped/).waitFor()
 await p.screenshot({path:'evidence/t24-issues.png'})
 await fix(/included destination/,'action')
 await p.getByLabel('Destination',{exact:false}).filter({has:p.locator('option[value="home:"]')}).selectOption('home:')
 await review()
 assert.equal(await problem(/included destination/).count(),0)
 await fix(/Content is clipped/,'hero')
 assert.equal(await button(p,'Phone layout').getAttribute('aria-pressed'),'true')
 await p.getByLabel('Phone Text size',{exact:true}).fill('14')
 await p.getByLabel('Phone Text size',{exact:true}).press('Enter')
 await review()
 assert.equal(await problem(/Content is clipped/).count(),0)
 await problem(/External destination/).waitFor()
 await click('Confirm desktop')
 await click(/Phone · 390/)
 await click('Confirm phone')
 await click('Prepare website ZIP')
 await p.getByRole('link',{name:'Download website ZIP'}).waitFor()
 await p.screenshot({path:'evidence/t24-repaired.png'})
 const download=p.waitForEvent('download')
 await p.getByRole('link',{name:'Download website ZIP'}).click()
 const files=unzipSync(new Uint8Array(await readFile(await (await download).path())))
 const folder=join(process.cwd(),'test-results/t24')
 for(const [name,bytes] of Object.entries(files)){
  const file=join(folder,name);await mkdir(dirname(file),{recursive:true});await writeFile(file,bytes)
 }
 const visitor=await browser.newPage({viewport:{width:390,height:844}})
 await visitor.context().setOffline(true)
 await visitor.goto(pathToFileURL(join(folder,'index.html')).href)
 assert.equal(await visitor.locator('h1').evaluate(el=>getComputedStyle(el).fontSize),'14px')
 for(const width of [320,390,767,768,1023,1024,1440]){
  await visitor.setViewportSize({width,height:900})
  assert(await visitor.locator('h1').isVisible())
  assert.equal(await visitor.locator('a.folio-link').first().getAttribute('href'),'index.html')
  assert(await visitor.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 await visitor.setViewportSize({width:390,height:844})
 await visitor.screenshot({path:'evidence/t24-phone.png'})
 const diagnostics=await p.evaluate(async()=>{
  const {measure}=await import('/src/studio/measure.tsx')
  const n=(id,kind,text)=>({id,kind,text,children:[],layout:{},state:'included'})
  const doc={version:2,site:{title:'Measured checks',homeId:'home',pageIds:['home'],navigation:[],theme:{}},
   pages:{home:{id:'home',name:'Home',slug:'home',state:'included',sections:['hidden-section','section']}},
   nodes:{'hidden-section':{...n('hidden-section','section'),layout:{hidden:true}},
    section:{...n('section','section'),children:['group']},
    group:{...n('group','group'),children:['hidden','label','cover','outline'],layout:{mode:'freeform',width:720},phone:{mode:'freeform'}},
    hidden:{...n('hidden','heading','Ignore'),layout:{hidden:true}},
    label:{...n('label','heading','Title'),layout:{x:0,y:0,width:300},z:0},
    cover:{...n('cover','link','Opaque cover'),link:{kind:'external',url:'https://example.invalid'},layout:{x:0,y:0,width:500},z:1,style:{background:'#000000'}},
    outline:{...n('outline','shape'),shape:'circle',decorative:true,layout:{x:0,y:0,width:300,height:300},z:2}},private:{},records:{},assets:{}}
  // Give the covering action a known solid face tall enough to fully cover a heading.
  const native=Element.prototype.attachShadow
  Element.prototype.attachShadow=function(options){
   const shadow=native.call(this,options),style=document.createElement('style')
   style.textContent='.folio-link{min-height:180px;background:rgb(0,0,0)}'
   shadow.append(style);return shadow
  }
  const covered=await measure(doc,new AbortController().signal)
  delete doc.nodes.cover
  doc.nodes.group.children=['hidden','label','outline']
  const decorative=await measure(doc,new AbortController().signal)
  Element.prototype.attachShadow=native
  return {covered,decorative}
 })
 assert(diagnostics.covered.some(i=>i.nodeId==='label'&&i.severity==='block'&&i.code==='overlap'))
 assert(diagnostics.decorative.some(i=>i.nodeId==='outline'&&i.severity==='warning'))
 assert(!diagnostics.decorative.some(i=>i.severity==='block'))
 console.log('Repair focus, simulated phone clipping, broken target, recheck and warning-only ZIP passed')
}finally{
 await browser.close()
 db(`UPDATE memberships SET active=0,subject=NULL,email='${workspace}@example.invalid' WHERE workspace_id='${workspace}' AND issuer='local'`)
}
