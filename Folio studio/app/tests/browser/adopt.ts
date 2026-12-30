import sharp from 'sharp'
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {actor,button,launch,origin} from './helpers.mjs'
import {client,db} from '../workers/client.mjs'
import {roughOutline} from '../fixtures/website'
const workspace='adopt-'+crypto.randomUUID()
assert.equal((await fetch(origin+'/api/session',{headers:{cookie:'folio-local=R'}})).status,403,'R already in use')
const browser=await launch()
try{
 db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${workspace}','local','r@example.invalid')`)
 const api=await client('R'),doc=roughOutline()
 const created=await api('POST','/projects',{title:doc.site.title,document:doc,mutationId:crypto.randomUUID()})
 let source=await api('GET','/projects/'+created.projectId)
 const page=await browser.newPage({viewport:{width:1440,height:1050}});page.setDefaultTimeout(12000)
 page.on('console',msg=>{if(msg.type()==='error')console.log('Browser:',msg.text())})
 await actor(page,'R');await button(page,/Field notes/).click();await page.locator('.page').waitFor()
 assert.equal(await button(page,'Try website').isDisabled(),true)
 // A real UI edit saves a structurally equal source with freshly parsed key order.
 await page.locator('[data-folio-node="statement"]').dblclick()
 await page.getByLabel('Block text',{exact:true}).fill('I design tools for public spaces. These synthetic studies began with field notes and a timetable.')
 await page.getByLabel('Block text',{exact:true}).press('Enter')
 await button(page,'Save progress').click();await page.getByText('Cloud saved',{exact:true}).waitFor()
 await button(page,'Image').click()
 const buffer=await sharp({create:{width:360,height:180,channels:3,background:'#356b71'}}).png().toBuffer()
 await page.locator('input[type=file]').first().setInputFiles({name:'color.png',mimeType:'image/png',buffer})
 await page.getByLabel('Image description').fill('Teal color study')
 await button(page,'Insert image').click()
 await button(page,'Save progress').click();await page.getByText('Cloud saved',{exact:true}).waitFor()
 source=await api('GET','/projects/'+created.projectId)
 assert.equal(Object.keys(source.document.assets).length,1)
 // Horizontal toolbar scroll/focus keeps every action reachable.
 await button(page,'Sign out').scrollIntoViewIfNeeded();await button(page,'Sign out').focus()
 assert.ok(await button(page,'Sign out').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1}))

 async function plan(text='Lead with Orchard. Create shareable project pages with a way back. Use an editorial portfolio.'){
  await button(page,'Plan website').click();await page.getByLabel('What should visitors be able to do?').fill(text)
  await button(page,'Keep plan in this editor').click()
 }
 async function open(){
  await button(page,'Try website').click()
  await page.getByRole('heading',{name:'Feature outcomes'}).waitFor()
 }
 async function unchanged(){assert.equal((await api('GET','/projects/'+created.projectId)).revisionId,source.revisionId)}
 await plan()
 // An interrupted build can be retried, and a cancelled pending response stays discarded.
 let attempts=0
 await page.route('**/candidates',async route=>{
  attempts++
  if(attempts===1)return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{message:'Synthetic build interruption'}})})
  if(attempts===2||attempts===3){
   const response=await route.fetch(),body=await response.json()
   if(attempts===2)body.requestId=crypto.randomUUID();else body.planDigest='0'.repeat(64)
   return route.fulfill({response,json:body})
  }
  return route.continue()
 })
 await button(page,'Try website').click();await page.getByRole('alert').filter({hasText:'Synthetic build interruption'}).waitFor()
 for(let mismatch=0;mismatch<2;mismatch++){
  await button(page,'Retry build').click();await page.getByRole('alert').filter({hasText:/does not match this request/}).waitFor();await unchanged()
 }
 await button(page,'Retry build').click();await page.getByRole('heading',{name:'Feature outcomes'}).waitFor()
 await page.unroute('**/candidates')
 assert.equal(await button(page,'Apply with checkpoint').isDisabled(),true)
 await button(page,'Original outline').click();await page.getByRole('region',{name:'Original outline preview'}).waitFor()
 await button(page,'Proposed website').click()
 const preview=page.getByRole('region',{name:'Proposed website preview'})
 const links=preview.locator('a').filter({hasText:/Orchard|Transit Study|River Atlas/})
 assert.equal(await links.count(),3)
 await preview.getByRole('link',{name:'Orchard',exact:true}).click()
 await preview.getByRole('link',{name:/Back/}).waitFor()
 await page.goBack()
 await preview.getByRole('link',{name:'Orchard',exact:true}).waitFor()
 for(const title of ['Orchard','Transit Study','River Atlas']){
  await preview.getByRole('link',{name:title,exact:true}).click()
  await preview.getByRole('link',{name:/Back/}).click()
 }
 await page.getByLabel('Inspect proposal page').selectOption(doc.site.homeId)
 await page.screenshot({path:'evidence/w03-desktop.png'})
 await button(page,'Phone').click()
 await button(page,'Original outline').click();assert.ok(await button(page,'Apply with checkpoint').isDisabled());await button(page,'Proposed website').click()

 await page.screenshot({path:'evidence/w03-phone.png'})
 await page.setViewportSize({width:390,height:844})
 assert.ok(await page.getByRole('dialog',{name:'Try website proposal'}).evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 await page.screenshot({path:'evidence/w03-narrow.png'})
 await page.setViewportSize({width:1440,height:1050})
 await button(page,'Discard proposal').click();await unchanged()
 assert.equal(await button(page,'Try website').evaluate(el=>el===document.activeElement),true)
 let candidateCalls=0;page.on('request',r=>{if(r.url().endsWith('/candidates'))candidateCalls++})
 let releaseHead!:()=>void,headSeen!:()=>void
 const headGate=new Promise<void>(resolve=>releaseHead=resolve),headStarted=new Promise<void>(resolve=>headSeen=resolve)
 await page.route('**/api/projects/'+created.projectId,async route=>{
  const response=await route.fetch();headSeen();await headGate
  try{await route.fulfill({response})}catch{}
 })
 await button(page,'Try website').click();await headStarted
 await button(page,'Discard proposal').click();releaseHead()
 await page.unroute('**/api/projects/'+created.projectId)
 await page.waitForTimeout(100)
 assert.equal(candidateCalls,0,'no candidate request after a discarded pending head check')

 let releaseBuild!:()=>void,buildSeen!:()=>void
 const buildGate=new Promise<void>(resolve=>releaseBuild=resolve),buildStarted=new Promise<void>(resolve=>buildSeen=resolve)
 await page.route('**/candidates',async route=>{
  const response=await route.fetch();buildSeen();await buildGate
  try{await route.fulfill({response})}catch{}
 })
 await button(page,'Try website').click();await buildStarted
 await button(page,'Discard proposal').click();releaseBuild()
 await page.unroute('**/candidates')
 assert.equal(await page.getByRole('dialog',{name:'Try website proposal'}).count(),0);await unchanged()

 // Revise the private brief without changing the draft, and disclose unsupported services.
 await open();await button(page,'Revise brief').click()
 await page.getByLabel('What should visitors be able to do?').fill('Lead with Orchard. Create shareable project pages and a booking service.')
 await button(page,'Keep plan in this editor').click();await open()
 await page.getByRole('heading',{name:'Incomplete proposal'}).waitFor()
 await page.getByRole('heading',{name:'Unavailable',exact:true}).waitFor()
 await button(page,'Discard proposal').click();await unchanged()
 await plan();await open();await button(page,'Phone').click()
 // Checkpoint failure preserves the candidate and source, then retries the exact pin request.
 let pinAttempts:string[]=[]
 let releasePin!:()=>void,pinSeen!:()=>void
 const pinGate=new Promise<void>(resolve=>releasePin=resolve),pinStarted=new Promise<void>(resolve=>pinSeen=resolve)
 await page.route('**/checkpoints',async route=>{
  pinAttempts.push(route.request().postDataJSON().mutationId)
  if(pinAttempts.length===1)return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{message:'Synthetic checkpoint interruption'}})})
  pinSeen();await pinGate
  return route.continue()
 })
 await button(page,'Apply with checkpoint').click();await page.getByRole('alert').filter({hasText:'Synthetic checkpoint interruption'}).waitFor();await unchanged()
 await button(page,'Apply with checkpoint').click();await pinStarted
 await page.keyboard.press('Escape')
 assert.ok(await page.getByRole('dialog',{name:'Try website proposal'}).isVisible())
 assert.ok(await button(page,'Discard proposal').isDisabled());releasePin()
 await page.getByRole('dialog',{name:'Try website proposal'}).waitFor({state:'hidden'})
 await page.getByText('Cloud saved',{exact:true}).waitFor()
 assert.equal(pinAttempts.length,2);assert.equal(pinAttempts[0],pinAttempts[1])
 const accepted=await api('GET','/projects/'+created.projectId)
 assert.notEqual(accepted.revisionId,source.revisionId)
 assert.deepEqual(accepted.document.private,source.document.private)
 assert.deepEqual(accepted.document.records,source.document.records)
 assert.deepEqual(accepted.document.nodes.privateDraft,source.document.nodes.privateDraft)
 const history=await api('GET','/projects/'+created.projectId+'/revisions')
 assert.ok(history.checkpoints.some((cp:any)=>cp.name==='Before website proposal'&&cp.revisionId===source.revisionId))
 await button(page,'Undo').click();await page.getByText('Cloud saved',{exact:true}).waitFor()
 assert.deepEqual((await api('GET','/projects/'+created.projectId)).document,source.document)
 await button(page,'Redo').click();await page.getByText('Cloud saved',{exact:true}).waitFor()
 assert.deepEqual((await api('GET','/projects/'+created.projectId)).document,accepted.document)
 await page.reload();await button(page,/Field notes/).click();await page.locator('.page').waitFor()
 assert.equal(await button(page,'Try website').isDisabled(),true,'plan is session-only')
 await button(page,'Review').click()
 await page.getByText('Checked all pages at 7 widths').waitFor()
 await button(page,'Confirm desktop').click();await button(page,'Phone · 390').click();await button(page,'Confirm phone').click()
 await button(page,'Prepare website ZIP').click();await page.getByRole('link',{name:'Download website ZIP'}).waitFor({timeout:45000})
 const event=page.waitForEvent('download');await page.getByRole('link',{name:'Download website ZIP'}).click();const download=await event
 await mkdir('test-results/w03',{recursive:true});await download.saveAs('test-results/w03/accepted.zip')
 execFileSync('unzip',['-o','-q','test-results/w03/accepted.zip','-d','test-results/w03/site'])
 const html=await readFile('test-results/w03/site/index.html','utf8')
 assert.ok(!html.includes('PRIVATE_'));assert.match(html,/Orchard/)
 const offline=await browser.newContext({offline:true,viewport:{width:390,height:844}}),visitor=await offline.newPage()
 await visitor.goto('file://'+process.cwd()+'/test-results/w03/site/index.html')
 await visitor.getByRole('link',{name:'Orchard',exact:true}).click();await visitor.getByRole('link',{name:/Back/}).click()
 assert.ok(await visitor.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 await visitor.screenshot({path:'evidence/w03-zip-phone.png'});await offline.close()
 await button(page,'Back to editor').click()
 // A remote edit after generation blocks adoption and leaves the newer head intact.
 await plan('Make a compact engineering index.');await open();await button(page,'Phone').click()
 const beforeRace=await api('GET','/projects/'+created.projectId)
 const changed=structuredClone(beforeRace.document);changed.private.intro.notes='NEW_PRIVATE_NOTE'
 const raced=await api('PUT','/projects/'+created.projectId+'/revisions',{baseRevisionId:beforeRace.revisionId,document:changed,mutationId:crypto.randomUUID()})
 await button(page,'Apply with checkpoint').click();await page.getByRole('alert').filter({hasText:/newer cloud version/}).waitFor()
 assert.equal((await api('GET','/projects/'+created.projectId)).revisionId,raced.revisionId)
 await button(page,'Discard proposal').click()
 console.log('W03 local Worker/Chromium: comparison, details/return, phone/narrow, discard/focus, incomplete outcomes, checkpoint failure/retry, private preservation, Undo/Redo, reload, Review/ZIP offline parity and stale head passed.')
}finally{
 await browser.close()
 db(`UPDATE memberships SET active=0,subject=NULL,email=workspace_id||'@example.invalid' WHERE workspace_id='${workspace}' AND issuer='local'`)
}
