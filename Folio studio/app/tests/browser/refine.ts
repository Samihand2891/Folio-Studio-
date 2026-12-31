import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {unzipSync} from 'fflate'
import {actor,button,launch,origin} from './helpers.mjs'
import {client,db} from '../workers/client.mjs'
import {roughOutline} from '../fixtures/website'
import {print} from '../fixtures/website-art'
import {flowLeaves,parse,projectVisitor,sectionNodes,type Design,type WebsiteCandidate,type WebsitePlan} from '../../src/document'

const workspace='refine-'+crypto.randomUUID()
const session=()=>fetch(origin+'/api/session',{headers:{cookie:'folio-local=R'}})
assert.equal((await session()).status,403,'R already in use')
const browser=await launch()
const evidence=resolve('evidence')
const output=resolve('test-results/w05')
const widths=[320,390,767,768,1023,1024,1440]
const editorialOrder=['Transit Study','River Atlas','Orchard']
const indexOrder=['River Atlas','Orchard','Transit Study']
const editorialBrief='Make an editorial case-study portfolio. Lead with Transit Study. Give each project a shareable page and a way back to the project list.'
const indexBrief='Make a one-page compact engineering index. Order River Atlas, Orchard, then Transit Study. Add a jump to the projects. No contact button. No detail pages.'
const serialized=(doc:Design)=>JSON.parse(JSON.stringify(doc))
let pageWidths=0
let brokenImageHeights:{loaded:number,missing:number}|undefined

try{
 db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${workspace}','local','r@example.invalid')`)
 const api=await client('R')
 const source=roughOutline()
 for(const kind of ['portrait','transit','river','orchard'] as const){
  const bytes=await print(kind)
  const {assetId}=await api('POST','/assets',{mutationId:crypto.randomUUID(),purpose:'display',type:'image/png',extension:'png',
    bytes:bytes.length,digest:createHash('sha256').update(bytes).digest('hex')})
  await api('PUT','/assets/'+assetId+'/parts/0',bytes)
  const {asset}=await api('POST','/assets/'+assetId+'/complete',{mutationId:crypto.randomUUID()})
  source.assets[assetId]=asset
  if(kind==='portrait'){
   source.nodes.portrait={id:'portrait',kind:'image',children:[],state:'included',assetId,alt:'Illustrated portrait on a gold ground',
    layout:{width:220,height:220},mask:'circle'}
   source.nodes.intro.children.push('portrait')
  }else{
   source.records[kind+'-record'].assetId=assetId
   source.nodes[kind].alt={transit:'Intersecting transit lines',river:'A river between contour lines',orchard:'Oranges and leaves on a planting grid'}[kind]
   source.nodes[kind].layout={width:560,height:280,focalX:44,focalY:53}
   source.nodes[kind].crop='cover'
  }
 }
 await mkdir(evidence,{recursive:true})
 await mkdir(output,{recursive:true})
 await writeFile(resolve(output,'rough-outline.json'),JSON.stringify(source,null,2))
 const page=await browser.newPage({viewport:{width:1440,height:1080},acceptDownloads:true})
 page.setDefaultTimeout(15000)
 page.on('pageerror',err=>console.error('Browser:',err))
 await actor(page,'R')

 async function open(title:string){
  await page.locator('button.design').filter({hasText:title}).click()
  await page.getByLabel('Home canvas').waitFor()
 }
 async function create(title:string){
  const document=parse({...source,site:{...source.site,title}})
  const {projectId}=await api('POST','/projects',{title,document,mutationId:crypto.randomUUID()})
  await page.reload()
  await open(title)
  return '/projects/'+projectId
 }
 async function plan(brief:string){
  await button(page,'Plan website').click()
  await page.getByLabel('What should visitors be able to do?').fill(brief+' Keep PRIVATE_BRIEF out of the website.')
  await page.getByLabel('Who is this for?').fill('PRIVATE_AUDIENCE')
  await page.getByLabel('Site colors',{exact:true}).check()
  await button(page,'Keep plan in this editor').click()
 }
 async function propose(action:'Try website'|'Try layout'){
  const [response]=await Promise.all([
   page.waitForResponse(r=>r.url().endsWith('/candidates')&&r.request().method()==='POST'),
   button(page,action).click()
  ])
  assert.equal(response.status(),200,await response.text())
  const candidate:WebsiteCandidate=await response.json()
  const request=response.request().postDataJSON() as {plan:WebsitePlan}
  await page.getByRole('heading',{name:'Feature outcomes',exact:true}).waitFor()
  return {candidate,plan:request.plan}
 }
 async function accept(dialogName:string){
  await button(page,'Phone').click()
  await button(page,'Apply with checkpoint').click()
  await page.getByRole('dialog',{name:dialogName}).waitFor({state:'hidden'})
  await page.getByText('Cloud saved',{exact:true}).waitFor()
 }
 async function save(){
  await button(page,'Save progress').click()
  await page.getByText('Cloud saved',{exact:true}).waitFor()
 }
 async function selectLayer(name:string){
  await button(page,'Layers').click()
  await button(page.locator('.layers'),name).click()
 }
 async function download(label:string){
  await button(page,'Review').click()
  await page.getByText('Checked all pages at 7 widths').waitFor()
  await button(page,'Confirm desktop').click()
  await button(page,'Phone · 390').click()
  await button(page,'Confirm phone').click()
  await button(page,'Prepare website ZIP').click()
  const link=page.getByRole('link',{name:'Download website ZIP'})
  await link.waitFor({timeout:45000})
  const pending=page.waitForEvent('download')
  await link.click()
  const archive=resolve(evidence,'w05-'+label+'.zip')
  await (await pending).saveAs(archive)
  await button(page,'Back to editor').click()
  const folder=resolve(output,label)
  const files=unzipSync(await readFile(archive))
  for(const [name,content] of Object.entries(files)){
   assert.match(name,/^[a-z0-9._-]+(?:\/[a-z0-9._-]+)*$/)
   assert(!name.split('/').includes('..'))
   assert.doesNotMatch(new TextDecoder().decode(content),/PRIVATE_|folio-local|workspaceId|planDigest|candidateId/)
   const dest=resolve(folder,name)
   await mkdir(dirname(dest),{recursive:true})
   await writeFile(dest,content)
  }
  return folder
 }

 const editorial=await create('Field notes · Editorial')
 await plan(editorialBrief)
 const build=await propose('Try website')
 assert(build.candidate.complete,JSON.stringify(build.candidate.outcomes))
 assert.equal(build.candidate.outcomes.find(o=>o.feature==='lead')?.targetId,'transit')
 assert.equal(build.candidate.routes.length,4)
 const website=page.getByRole('region',{name:'Proposed website preview'})
 assert.deepEqual(await website.locator('article h2').allTextContents(),editorialOrder)
 for(const title of editorialOrder){
  await website.getByRole('link',{name:title,exact:true}).click()
  await website.getByRole('link',{name:'Back to projects'}).click()
  await website.locator('#projects').waitFor()
 }
 await accept('Try website proposal')
 const accepted=await api('GET',editorial)
 assert.deepEqual(serialized(projectVisitor(accepted.document).document),build.candidate.document)
 const originalSite=await download('editorial')

 await selectLayer('Section 1')
 await button(page,'Lock layer').click()
 await save()
 const locked=await api('GET',editorial)
 assert.equal(locked.document.nodes.intro.locked,true)
 assert.equal(await button(page,'Try layout').count(),0)
 await selectLayer('Section 2')
 await button(page,'Try layout').scrollIntoViewIfNeeded()
 await page.screenshot({path:resolve(evidence,'w05-inspector.png')})

 // A session-only protection on this section blocks refinement. The rest of
 // the kept plan is carried through untouched.
 await button(page,'Plan website').click()
 const protection=page.getByLabel('section · projects',{exact:true})
 await protection.check()
 await button(page,'Keep plan in this editor').click()
 const protectedList=await propose('Try layout')
 assert.deepEqual(protectedList.plan.protected,['palette','projects'])
 assert.deepEqual(protectedList.candidate.changes,[])
 await page.getByText('Choose a flow list',{exact:false}).waitFor()
 assert(await button(page,'Apply with checkpoint').isDisabled())
 await button(page,'Discard proposal').click()
 assert.equal((await api('GET',editorial)).revisionId,locked.revisionId)
 await button(page,'Plan website').click()
 await protection.uncheck()
 await button(page,'Keep plan in this editor').click()

 const refinement=await propose('Try layout')
 assert.equal(refinement.plan.scope,'projects')
 assert.equal(refinement.plan.refinement,'compact')
 assert.deepEqual(refinement.plan.protected,['palette'])
 assert.equal(refinement.plan.action,'')
 assert.equal(refinement.plan.audience,'')
 assert(refinement.candidate.complete,JSON.stringify(refinement.candidate.outcomes))
 assert.deepEqual(refinement.candidate.routes,build.candidate.routes)
 const changed=refinement.candidate.affected.nodeIds
 assert(changed.includes('transit')&&changed.every(id=>sectionNodes(locked.document,['projects']).includes(id)))
 assert.deepEqual(await page.locator('.refinement-changes code').allTextContents(),changed)
 await page.getByText('Arrangement · Card → Compact row',{exact:true}).first().waitFor()
 assert(await button(page,'Apply with checkpoint').isDisabled())
 await button(page,'Current layout').click()
 const current=page.getByRole('region',{name:'Current layout preview'})
 assert.equal(await current.locator('.folio-index-row').count(),0)
 await button(page,'Phone').click()
 assert(await button(page,'Apply with checkpoint').isDisabled())
 await button(page,'Proposed layout').click()
 const proposed=page.getByRole('region',{name:'Proposed layout preview'})
 assert.equal(await proposed.locator('.folio-index-row').count(),3)
 await page.screenshot({path:resolve(evidence,'w05-comparison-phone.png')})
 await page.setViewportSize({width:390,height:844})
 assert(await page.getByRole('dialog',{name:'Try project list layout'}).evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 await page.setViewportSize({width:1440,height:1080})
 await button(page,'Desktop').click()
 await page.screenshot({path:resolve(evidence,'w05-comparison-desktop.png')})
 await page.keyboard.press('Escape')
 await page.getByRole('dialog',{name:'Try project list layout'}).waitFor({state:'hidden'})
 assert(await button(page,'Try layout').evaluate(el=>el===document.activeElement))
 assert.equal((await api('GET',editorial)).revisionId,locked.revisionId)

 await propose('Try layout')
 await accept('Try project list layout')
 const refined=await api('GET',editorial)
 const expected:Design=structuredClone(locked.document)
 for(const id of changed)expected.nodes[id].layout=refinement.candidate.document.nodes[id].layout
 assert.deepEqual(refined.document,expected)
 assert.deepEqual(flowLeaves(refined.document,['projects']),flowLeaves(locked.document,['projects']))
 const history=await api('GET',editorial+'/revisions')
 assert(history.checkpoints.some((entry:{name:string,revisionId:string})=>entry.name==='Before layout refinement'&&entry.revisionId===locked.revisionId))
 await button(page,'Plan website').click()
 assert.match(await page.getByLabel('What should visitors be able to do?').inputValue(),new RegExp(editorialBrief.slice(0,40)))
 assert(await page.getByLabel('Site colors',{exact:true}).isChecked())
 await button(page,'Cancel planning').click()
 await button(page,'Undo').click()
 await page.getByText('Cloud saved',{exact:true}).waitFor()
 assert.deepEqual((await api('GET',editorial)).document,locked.document)
 await button(page,'Redo').click()
 await page.getByText('Cloud saved',{exact:true}).waitFor()
 assert.deepEqual((await api('GET',editorial)).document,refined.document)
 await page.reload()
 await open('Field notes · Editorial')
 assert(await button(page,'Try website').isDisabled())
 assert.equal(await page.locator('.page .folio-index-row').count(),3)
 const compactEditorialSite=await download('refined')
 for(const {file} of build.candidate.routes.filter(route=>route.file!=='index.html')){
  assert.deepEqual(await readFile(resolve(compactEditorialSite,file)),await readFile(resolve(originalSite,file)))
 }

 // A newer saved revision invalidates this group proposal before checkpointing.
 await selectLayer('Section 2')
 const group=refined.document.nodes.projects.children.find((id:string)=>refined.document.nodes[id].kind==='group')!
 const childLayer=button(page.locator('.layers'),'PRIVATE_LAYER_river')
 await childLayer.locator('../..').locator(':scope > button').click()
 await page.getByLabel('Project list layout').selectOption('cards')
 const cards=await propose('Try layout')
 assert.equal(cards.plan.scope,group)
 assert.equal(cards.plan.refinement,'cards')
 assert(cards.candidate.complete)
 assert(cards.candidate.affected.nodeIds.every(id=>sectionNodes(refined.document,[group]).includes(id)))
 await button(page,'Phone').click()
 const beforeRace=await api('GET',editorial)
 const newer=structuredClone(beforeRace.document)
 newer.private.intro.notes='PRIVATE_CONCURRENT_EDIT'
 const won=await api('PUT',editorial+'/revisions',{baseRevisionId:beforeRace.revisionId,document:newer,mutationId:crypto.randomUUID()})
 await button(page,'Apply with checkpoint').click()
 await page.getByRole('alert').filter({hasText:'A newer cloud version is available'}).waitFor()
 assert.equal((await api('GET',editorial)).revisionId,won.revisionId)
 assert.deepEqual((await api('GET',editorial+'/revisions')).checkpoints,history.checkpoints)
 await button(page,'Discard proposal').click()

 const index=await create('Field notes · Index')
 await plan('Make a compact engineering index. Add a contact email link. Add a message form that stores messages.')
 const incomplete=await propose('Try website')
 assert(incomplete.candidate.outcomes.some(o=>o.feature==='contact'&&o.status==='needs-input'))
 assert(incomplete.candidate.outcomes.some(o=>o.feature==='service'&&o.status==='unavailable'))
 await button(page,'Discard proposal').click()
 await plan(indexBrief)
 const compact=await propose('Try website')
 assert(compact.candidate.complete,JSON.stringify(compact.candidate.outcomes))
 assert.equal(compact.candidate.routes.length,1)
 assert.deepEqual(await website.locator('article h2').allTextContents(),indexOrder)
 assert.equal(await website.locator('.folio-index-row').count(),3)
 await website.getByRole('link',{name:'Jump to projects'}).click()
 await website.locator('#projects :focus').waitFor()
 await accept('Try website proposal')
 assert.deepEqual(serialized(projectVisitor((await api('GET',index)).document).document),compact.candidate.document)
 const indexSite=await download('index')

 for(const [label,folder,routes,order,rows] of [
  ['editorial',originalSite,build.candidate.routes,editorialOrder,false],
  ['refined',compactEditorialSite,refinement.candidate.routes,editorialOrder,true],
  ['index',indexSite,compact.candidate.routes,indexOrder,true]
 ] as const){
  const url=(file:string)=>pathToFileURL(resolve(folder,file)).href
  for(const javaScriptEnabled of [false,true]){
   const context=await browser.newContext({offline:true,javaScriptEnabled})
   const visitor=await context.newPage()
   visitor.setDefaultTimeout(8000)
   for(const width of widths){
    await visitor.setViewportSize({width,height:900})
    for(const {file} of routes){
     await visitor.goto(url(file))
     assert.equal(await visitor.locator('h1').count(),1)
     assert(await visitor.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' '+file+' @ '+width)
     assert(await visitor.locator('img').evaluateAll(imgs=>imgs.length>0&&imgs.every(i=>i.complete&&i.naturalWidth>0&&i.alt)))
     pageWidths++
    }
    await visitor.goto(url('index.html'))
    const entries=visitor.locator('article')
    assert.deepEqual(await entries.locator('h2').allTextContents(),order)
    assert.equal(await entries.locator('.folio-index-row').count(),rows?3:0)
    const boxes=await entries.evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()))
    if(label==='editorial'&&width>=1024){
     assert(boxes[0].width>boxes[1].width*1.8)
     assert.equal(boxes[1].y,boxes[2].y)
    }
    if(rows||width<=390)assert(boxes[2].y>boxes[1].y&&boxes[1].y>boxes[0].y)
    if(width===390||width===1440){
     if(javaScriptEnabled)await visitor.screenshot({path:resolve(evidence,'w05-'+label+'-'+width+'.png'),fullPage:true})
     if(label==='index'){
      assert.equal(await visitor.locator('form,a[href^="mailto:"]').count(),0)
      assert.equal(await entries.locator('h2 a').count(),0)
      await visitor.getByRole('link',{name:'Jump to projects'}).focus()
      await visitor.keyboard.press('Enter')
      assert.equal(visitor.url(),url('index.html')+'#projects')
      await visitor.locator('#projects:focus').waitFor()
     }else{
      for(const title of order){
       await visitor.getByRole('link',{name:title,exact:true}).focus()
       await visitor.keyboard.press('Enter')
       assert.equal(await visitor.locator('article h2').innerText(),title)
       if(javaScriptEnabled&&width===1440&&title==='Transit Study'&&label==='editorial'){
        await visitor.screenshot({path:resolve(evidence,'w05-detail-1440.png'),fullPage:true})
       }
       await visitor.getByRole('link',{name:'Back to projects'}).click()
       assert.equal(visitor.url(),url('index.html')+'#projects')
       await visitor.locator('#projects:focus').waitFor()
      }
     }
    }
   }
   if(label==='index'){
    // Fault-only check. The downloaded media are verified above.
    await visitor.setViewportSize({width:320,height:900})
    await visitor.goto(url('index.html'))
    const image=visitor.locator('article img').first()
    const height=await image.evaluate(img=>img.getBoundingClientRect().height)
    await image.evaluate(img=>{img.src='missing-test-image.webp'})
    await visitor.waitForFunction(()=>{
     const current=document.querySelector<HTMLImageElement>('article img')
     return current?.complete&&current.naturalWidth===0
    })
    const missing=await image.evaluate(img=>img.getBoundingClientRect().height)
    brokenImageHeights={loaded:height,missing}
    assert(height>0&&Math.abs(height-missing)<=1,`Thumbnail height changed from ${height} to ${missing} px`)
    assert.equal(await visitor.locator('article').first().getByRole('img',{name:'A river between contour lines'}).count(),1)
    await visitor.locator('article h2').first().evaluate(heading=>{heading.textContent='LongUnbrokenProjectTitle'.repeat(7)})
    assert(await visitor.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
    const boxes=await visitor.locator('article').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()))
    assert(boxes[0].bottom<=boxes[1].top)
    if(javaScriptEnabled)await visitor.screenshot({path:resolve(evidence,'t22c-failed-thumbnail-320.png'),fullPage:true})
   }
   await context.close()
  }
 }
 await writeFile(resolve(output,'briefs-and-outcomes.json'),JSON.stringify({
  editorial:{brief:editorialBrief,outcomes:build.candidate.outcomes},
  index:{brief:indexBrief,outcomes:compact.candidate.outcomes},
  incomplete:incomplete.candidate.outcomes,
  refinement:{outcomes:refinement.candidate.outcomes,affected:refinement.candidate.affected},
  brokenImageHeights
 },null,2))
 console.log('W05 local Worker and Chromium comparison, W01 protections, checkpoint, discard, undo/redo, stale source, reload, and 3 Review ZIPs passed.')
 console.log('W05',pageWidths,'offline page, width and script combinations passed.')
 console.log('Missing image fallback at 320 px retained its description and reading order. Frame heights:',brokenImageHeights)
}finally{
 try{db(`UPDATE memberships SET active=0,subject=NULL,email=workspace_id||'@example.invalid' WHERE workspace_id='${workspace}' AND issuer='local'`)}
 finally{await browser.close()}
 assert.equal((await session()).status,403,'R was not released')
}
