import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {unzipSync,strFromU8} from 'fflate'
import {actor,button,launch,origin} from './helpers.mjs'
import {client,db} from '../workers/client.mjs'

const workspace='history-'+crypto.randomUUID()
const probe=()=>fetch(origin+'/api/session',{headers:{cookie:'folio-local=C'}})
assert.equal((await probe()).status,403,'Fixture C is already in use')
const browser=await launch()
try{
 db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${workspace}','local','c@example.invalid')`)
 const c=await client('C')
 const title='Design timeline'
 const node=(id,kind,children,params={})=>({id,kind,children,state:'included',layout:{},...params})
 const document={
   version:2,site:{title,homeId:'home',pageIds:['home','work'],navigation:['home','work'],theme:{}},
   pages:{home:{id:'home',name:'Home',slug:'home',state:'included',sections:['intro']},
     work:{id:'work',name:'Work',slug:'work',state:'included',sections:['gallery']}},
   nodes:{
    intro:node('intro','section',['first']),first:node('first','project',[],{recordId:'sample'}),
    gallery:node('gallery','section',['second']),second:node('second','project',[],{recordId:'sample'})
   },
   records:{sample:{id:'sample',kind:'project',title:'Earlier sketch',body:'Pencil',state:'included'}},
   private:{first:{notes:'HISTORY_PRIVATE'}},assets:{}
 }
 const {projectId,revisionId}=await c('POST','/projects',{title,document,mutationId:crypto.randomUUID()})
 const path='/projects/'+projectId
 const log=()=>c('GET',path+'/revisions')
 const head=()=>c('GET',path)
 const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
 page.setDefaultTimeout(10000)
 const click=name=>button(page,name).click()
 const versions=page.getByRole('dialog',{name:'Version history'})
 const canvas=page.locator('.page .folio-work h2')
 await actor(page,'C')
 await click(/Design timeline Saved/)
 await click('History')
 await versions.getByLabel('Name the current checkpoint').fill('Before color')
 await click('Save checkpoint')
 await versions.getByText('Checkpoint saved · Before color').waitFor()
 assert.equal((await log()).revisions.length,1)
 await page.keyboard.press('Escape')
 assert(await button(page,'History').evaluate(el=>el===document.activeElement))
 await canvas.click()
 await click('Edit content')
 await page.getByLabel('Project title').fill('Today in color')
 await click('Apply project')
 await click('History')
 await versions.getByText(/Save progress before previewing/).waitFor()
 assert(await versions.getByLabel('Saved version').isDisabled())
 await page.keyboard.press('Escape')
 await click('Save progress')
 await page.getByText('Cloud saved',{exact:true}).waitFor()
 const today=await head()
 await click('Review')
 await click('Confirm desktop')
 await click(/Phone · 390/)
 await click('Confirm phone')
 await click('Prepare website ZIP')
 const download=page.waitForEvent('download')
 await page.getByRole('link',{name:'Download website ZIP'}).click()
 const zip=await download
 const original=await readFile(await zip.path())
 assert.match(strFromU8(unzipSync(original)['index.html']),/Today in color/)
 await page.keyboard.press('Escape')
 const start=await log()
 await click('History')
 await versions.getByText(/Workspace storage/).waitFor()
 await versions.getByLabel('Saved version').selectOption(revisionId)
 await versions.getByLabel('Restore scope').selectOption('home')
 await click('Preview restore')
 await versions.getByText(/Independent copy/).waitFor()
 await versions.locator('.folio-work h2').filter({hasText:'Earlier sketch'}).waitFor()
 await page.screenshot({path:'evidence/t27-desktop.png'})
 await versions.getByLabel('Inspect page').selectOption('work')
 await versions.locator('.folio-work h2').filter({hasText:'Today in color'}).waitFor()
 await page.setViewportSize({width:390,height:844})
 await page.screenshot({path:'evidence/t27-narrow.png'})
 assert(await versions.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 await page.setViewportSize({width:1440,height:900})
 await click('Cancel preview')
 assert.deepEqual(await log(),start)
 await click('Preview restore')
 let lost=false
 await page.route('**/restore',async route=>{
   if(route.request().postDataJSON().preview||lost)return route.continue()
   const result=await route.fetch()
   assert.equal(result.status(),200)
   lost=true
   await route.abort()
 })
 await click('Confirm restore')
 await versions.getByText(/Confirmation may have reached/).waitFor()
 await click('Retry confirmation')
 await versions.waitFor({state:'hidden'})
 assert.equal(await canvas.textContent(),'Earlier sketch')
 assert.equal((await log()).revisions.length,start.revisions.length+1)
 assert((await log()).checkpoints.some(cp=>cp.automatic&&cp.revisionId===today.revisionId))
 const restored=await head()
 assert.notEqual(restored.document.nodes.first.recordId,restored.document.nodes.second.recordId)
 assert.deepEqual(restored.document.nodes.second,today.document.nodes.second)
 assert.deepEqual(restored.document.records.sample,today.document.records.sample)
 await click('Open page Work')
 assert.equal(await canvas.textContent(),'Today in color')
 await click('Undo')
 await click('Save progress')
 await page.getByText('Cloud saved',{exact:true}).waitFor()
 assert.deepEqual((await head()).document,today.document)
 await page.reload()
 await click(/Design timeline Saved/)
 assert.equal(await canvas.textContent(),'Today in color')
 assert.deepEqual(await readFile(await zip.path()),original)
 console.log('T27 checkpoint, preview, cancel, linked Home restore, dropped reply, Work isolation, undo and reload passed')
}finally{
 await browser.close()
 db(`UPDATE memberships SET active=0,subject=NULL,email='${workspace}@example.invalid' WHERE workspace_id='${workspace}' AND issuer='local'`)
 assert.equal((await probe()).status,403)
}
