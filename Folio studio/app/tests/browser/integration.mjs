import assert from 'node:assert/strict'
import {unzipSync} from 'fflate'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {actor,button,launch,origin} from './helpers.mjs'
import {client,db} from '../workers/client.mjs'
const workspace='integration-'+crypto.randomUUID()
const probe=()=>fetch(origin+'/api/session',{headers:{cookie:'folio-local=C'}})
assert.equal((await probe()).status,403)
const browser=await launch()
try{
 db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${workspace}','local','c@example.invalid')`)
 const r=await client('C')
 const node=(id,kind,children=[],layout={},text)=>({id,kind,state:'included',children,layout,text})
 const title='Integration drawing'
 const {projectId}=await r('POST','/projects',{title,mutationId:crypto.randomUUID(),document:{
 version:2,site:{title,homeId:'home',pageIds:['home'],navigation:['home'],theme:{spacing:31,font:'mono',fontSize:18,align:'right'}},
 pages:{home:{id:'home',name:'Home',state:'included',slug:'home',sections:['s']}},
 nodes:{s:node('s','section',['art']),art:node('art','group',['ring','a','b'],{mode:'freeform',width:720}),
 ring:{...node('ring','shape',[],{x:0,y:0,width:300,height:300}),shape:'circle',decorative:true},
 a:node('a','text',[],{x:0,y:10,width:270},'A study in light'),
 b:node('b','text',[],{x:0,y:155,width:270},'Second label')},private:{a:{notes:'INTEGRATION_PRIVATE'}},records:{},assets:{}}})
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 p.setDefaultTimeout(7000)
 p.on("pageerror",e=>console.error(e.message))
 const click=name=>button(p,name).click()
 await actor(p,'C')
 await click(/Integration drawing/)
 await click('Phone layout')
 await click('Layers')
 const select=name=>p.locator('.layers').getByRole('button',{name,exact:true}).click()
 await select('Freeform group')
 const art=p.locator('.page .folio-art')
 const fit=async(mode)=>p.locator('.page .folio-art[data-fit='+mode+']').waitFor()
 await fit('layers')
 await click('Lock layer')
 await select('A study in light')
 assert(await button(p,'Parent locked').isDisabled())
 assert.equal(await button(p,'Edit text').count(),0)
 await select('Freeform group')
 await click('Unlock layer')
 assert.equal(await p.locator('.page .section').evaluate(el=>getComputedStyle(el).gap),'31px')
 assert.equal(await p.locator('.page .folio-text').first().evaluate(el=>getComputedStyle(el).textAlign),'right')
 const mode=p.getByLabel('Phone composition')
 await mode.selectOption('stack')
 await fit('stack')
 await mode.selectOption('freeform')
 await fit('layers')
 await select('Second label')
 const field=async(label,v)=>{const el=p.getByLabel(label,{exact:true});await el.fill(String(v));await el.press('Enter')}
 await field('Phone y',350)
 await click('Phone layout')
 await field('Y',140)
 await click('Phone layout')
 assert.equal(await p.getByLabel('Phone y',{exact:true}).inputValue(),'350')
 await click('Reset for this size')
 await select('Freeform group')
 await click('Reset for this size')
 await select('A study in light')
 await field('Phone Text size',36)
 await fit('stack')
 await art.locator('.folio-shape').waitFor({state:'hidden'})
 await p.screenshot({path:'evidence/integration-stack.png'})
 await click('Save progress')
 await p.getByText('Cloud saved',{exact:true}).waitFor()
 assert.equal((await r('GET','/projects/'+projectId)).document.nodes.b.layout.y,140)
 await click('Review')
 await click('Confirm desktop')
 await click(/Phone · 390/)
 await p.locator('.folio-site .folio-art[data-fit=stack]').waitFor()
 await click('Confirm phone')
 await click('Prepare website ZIP')
 const download=p.waitForEvent('download')
 await p.getByRole('link',{name:'Download website ZIP'}).click()
 const files=unzipSync(new Uint8Array(await readFile(await (await download).path())))
 assert(!new TextDecoder().decode(files['index.html']).includes('INTEGRATION_PRIVATE'))
 const folder='test-results/integration'
 for(const [name,bytes] of Object.entries(files)){
  assert(!name.split('/').includes('..')&&!name.startsWith('/'))
  const file=join(folder,name)
  await mkdir(dirname(file),{recursive:true})
  await writeFile(file,bytes)
 }
 const visitor=await browser.newPage()
 visitor.setDefaultTimeout(3500)
 visitor.on('pageerror',e=>console.error(e))
 await visitor.context().setOffline(true)
 await visitor.goto(pathToFileURL(join(process.cwd(),folder,'index.html')).href)
 for(const width of [320,390,767,768,1023,1024,1440]){
  await visitor.setViewportSize({width,height:900})
  await visitor.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  assert.equal(await visitor.locator('section.folio-flow').evaluate(el=>getComputedStyle(el).gap),'31px')
  assert.equal(await visitor.locator('.folio-text').first().evaluate(el=>getComputedStyle(el).textAlign),'right')
  const result=await visitor.locator('.folio-art').getAttribute('data-fit')
  if(width<=390)assert.equal(result,'stack')
  if(width>=768)assert.equal(result,'layers')
  assert(await visitor.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(await visitor.locator('.folio-text').allTextContents(),['A study in light','Second label'])
 }
 await visitor.evaluate(()=>{document.body.style.zoom='200%'})
 await visitor.locator('.folio-art[data-fit]').waitFor()
 assert(await visitor.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 console.log('Integration seven widths, Auto, custom geometry, reset, phone type, Review, offline ZIP and 200% CSS zoom passed')
}finally{
 await browser.close()
 db(`UPDATE memberships SET active=0,subject=NULL,email='${workspace}@example.invalid' WHERE workspace_id='${workspace}' AND issuer='local'`)
}
