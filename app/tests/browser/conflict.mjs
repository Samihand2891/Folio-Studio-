import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {actor,button,launch,origin} from './helpers.mjs'
import {client,db} from '../workers/client.mjs'

const id=crypto.randomUUID()
const temporary='conflict-'+id
const probe=async()=>fetch(origin+'/api/session',{headers:{cookie:'folio-local=C'}})
assert.equal((await probe()).status,403)
const browser=await launch()
try{
 db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${temporary}','local','c@example.invalid')`)
 const c=await client('C')
 const title='Studio notes'
 const node=(id,text)=>({id,kind:'heading',state:'included',text,layout:{},children:[]})
 const doc={
  version:2,site:{title,homeId:'home',pageIds:['home','work'],navigation:['home','work'],theme:{}},
  pages:{home:{id:'home',slug:'home',name:'Home',state:'included',sections:['intro']},
   work:{id:'work',slug:'work',name:'Work',state:'included',sections:['gallery']}},
  nodes:{intro:{id:'intro',kind:'section',state:'included',layout:{},children:['first']},
   gallery:{id:'gallery',kind:'section',state:'included',layout:{},children:['second']},
   first:node('first','Paper forms'),second:node('second','Field sketches')},
  records:{},assets:{},private:{home:{notes:'PRIVATE_CONFLICT'}}
 }
 const {projectId}=await c('POST','/projects',{title,mutationId:crypto.randomUUID(),document:doc})
 const p='/projects/'+projectId
 const head=()=>c('GET',p)
 const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
 const peer=await browser.newPage({viewport:{width:1440,height:900}})
 for(const target of [page,peer])target.setDefaultTimeout(7000)
 const edit=async(tab,text)=>{
  await tab.locator('.page h1').dblclick()
  await tab.getByLabel('Heading text').fill(text)
  await tab.getByLabel('Heading text').press('Enter')
  await tab.getByText('Local saved',{exact:true}).waitFor()
 }
 const savePeer=async text=>{
  await edit(peer,text)
  await button(peer,'Save progress').click()
  await peer.getByText('Cloud saved',{exact:true}).waitFor()
 }
 const dialog=page.getByRole('dialog',{name:'Compare versions'})
 const open=async tab=>{
  await actor(tab,'C')
  await button(tab,/^Studio notes Saved/).click()
  await tab.getByLabel('Home canvas').waitFor()
 }
 const conflict=async(mine,theirs)=>{
  await open(page);await open(peer)
  await button(peer,'Open page Work').click()
  await page.context().setOffline(true)
  await edit(page,mine)
  await savePeer(theirs)
  await page.context().setOffline(false)
  await button(page,'Compare versions').click()
  await dialog.getByText(theirs,{exact:true}).waitFor()
  await dialog.getByText(mine,{exact:true}).waitFor()
 }
 await conflict('Paper forms in blue','Pencil studies')
 await page.screenshot({path:'evidence/t26-desktop.png'})
 await page.setViewportSize({width:390,height:844})
 await page.screenshot({path:'evidence/t26-phone.png'})
 await page.setViewportSize({width:1440,height:900})
 await page.keyboard.press('Escape')
 await page.waitForFunction(()=>document.activeElement?.textContent==='Compare versions')
 await page.keyboard.press('Enter')
 await dialog.getByText('Pencil studies',{exact:true}).waitFor()
 await savePeer('Pencil and ink studies')
 await button(page,'Use my version').click()
 await dialog.getByText('Pencil and ink studies',{exact:true}).waitFor()
 assert.equal((await head()).document.nodes.second.text,'Pencil and ink studies')
 let dropped=false
 await page.route('**/api/projects',async route=>{
  if(!dropped&&route.request().method()==='POST'){
   dropped=true
   const response=await route.fetch()
   assert.ok(response.ok())
   return route.abort()
  }
  await route.continue()
 })
 await button(page,'Keep both').click()
 await dialog.getByText(/Could not finish/).waitFor()
 await button(page,'Close').click()
 await button(page,'Compare versions').click()
 await button(page,'Keep both').click()
 await page.getByRole('heading',{name:'My designs'}).waitFor()
 const list=await c('GET','/projects')
 assert.equal(list.projects.length,2)
 const copy=await c('GET','/projects/'+list.projects.find(x=>x.projectId!==projectId).projectId)
 assert.equal(copy.document.nodes.first.text,'Paper forms in blue')
 assert.equal((await head()).document.nodes.second.text,'Pencil and ink studies')
 console.log('Second conflict, branch preservation, Escape and Keep both passed')

 await conflict('My own arrangement','New work online')
 const previous=await head()
 await button(page,'Use my version').click()
 await page.getByRole('heading',{name:'My designs'}).waitFor()
 assert.equal((await head()).document.nodes.first.text,'My own arrangement')
 assert((await c('GET',p+'/revisions')).checkpoints.some(pin=>pin.revisionId===previous.revisionId))
 await conflict('Private arrangement','New illustrations')
 assert(await button(page,'Use cloud').isDisabled())
 await dialog.getByLabel(/Include private notes/).check()
 const download=page.waitForEvent('download')
 await button(page,'Download private backup').click()
 const file=JSON.parse(await readFile(await (await download).path(),'utf8'))
 assert.equal(file.document.private.home.notes,'PRIVATE_CONFLICT')
 assert.equal(file.document.nodes.first.text,'Private arrangement')
 assert.equal(file.complete,true)
 assert(!JSON.stringify(file).includes(temporary))
 await dialog.getByLabel(/I saved my backup/).check()
 await button(page,'Use cloud').click()
 await page.getByRole('heading',{name:'My designs'}).waitFor()
 assert.equal((await head()).document.nodes.second.text,'New illustrations')
 console.log('Checkpoint before replacement, private backup confirmation and Use cloud passed')

 for(let i=0;i<3;i++)await c('POST','/projects',{title:'Capacity fixture '+i,mutationId:crypto.randomUUID()})
 await conflict('Preserved at capacity','Cloud at capacity')
 await dialog.getByText(/Workspace limit reached/).waitFor()
 for(const label of ['Use cloud','Use my version','Keep both'])assert(await button(page,label).isDisabled())
 await page.context().addCookies([{name:'folio-local',value:'A',url:origin}])
 await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
 await page.getByRole('heading',{name:'My designs'}).waitFor()
 assert(!await page.getByText('Preserved at capacity').count())
 await actor(page,'C')
 await button(page,/^Studio notes Saved/).click()
 await page.getByText('Preserved at capacity',{exact:true}).waitFor()
 assert.equal((await head()).document.nodes.second.text,'Cloud at capacity')
 console.log('Full quota, identity switch and recovery passed')
}finally{
 await browser.close()
 // Leave all synthetic designs intact, disassociate this temporary principal.
 db(`UPDATE memberships SET active=0,subject=NULL,email='${temporary}@example.invalid'
  WHERE workspace_id='${temporary}' AND issuer='local'`)
 assert.equal((await probe()).status,403)
}
