import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,writeFile} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {unzipSync} from 'fflate'
import {launch,origin} from './helpers.mjs'
import {client,db} from '../workers/client.mjs'
import {brief,cases,nestedPlan,roughOutline} from '../fixtures/website'
import {fresh} from '../fixtures/website-fresh'
import {print} from '../fixtures/website-art'
import {materializeCandidate,type WebsiteCandidate} from '../../src/document'

const workspace='website-'+crypto.randomUUID()
const cookie='folio-local=R'
const headers={cookie}
const session=()=>fetch(origin+'/api/session',{headers})
assert.equal((await session()).status,403,'R already in use')
const browser=await launch()
const widths=[320,390,767,768,1023,1024,1440]
const root=resolve('test-results/w02')
let count=0
try{
  db("INSERT INTO memberships(workspace_id,issuer,email) VALUES ('"+workspace+"','local','r@example.invalid')")
  const api=await client('R')
  const d=roughOutline()
  for(const id of ['portrait','orchard','river','transit'] as const){
    const image=await print(id)
    const {assetId}=await api('POST','/assets',{
      mutationId:crypto.randomUUID(),purpose:'display',type:'image/png',extension:'png',
      bytes:image.length,digest:createHash('sha256').update(image).digest('hex')
    })
    await api('PUT','/assets/'+assetId+'/parts/0',image)
    const {asset}=await api('POST','/assets/'+assetId+'/complete',{mutationId:crypto.randomUUID()})
    d.assets[assetId]=asset
    if(id==='portrait'){
      d.nodes.portrait={id:'portrait',kind:'image',children:[],state:'included',assetId,
        alt:'Illustrated profile on a gold ground',layout:{width:220,height:220},mask:'circle'}
      d.nodes.intro.children.push('portrait')
    }else{
      d.records[id+'-record'].assetId=assetId
      d.nodes[id].alt={orchard:'Oranges and leaves on a planting grid',river:'A river between contour lines',transit:'Intersecting transit lines'}[id]
      d.nodes[id].layout={width:560,height:280,focalX:44,focalY:53}
      d.nodes[id].crop='cover'
    }
  }
  const first=await api('POST','/projects',{title:d.site.title,document:d,mutationId:crypto.randomUUID()})
  const path='/projects/'+first.projectId
  const base=await api('GET',path)
  const route=path+'/candidates'
  const request={requestId:crypto.randomUUID(),baseRevisionId:first.revisionId,plan:brief(d,cases[0])}
  const forbidden=await fetch(origin+'/api'+route,{method:'POST',headers:{cookie,origin,'content-type':'application/json'},body:JSON.stringify(request)})
  assert.equal(forbidden.status,403)
  await api('POST',route,{...request,workspaceId:workspace},422)
  await api('POST',route,{...request,baseRevisionId:crypto.randomUUID()},409)
  await api('POST',route,{...request,plan:{...request.plan,scope:'foreign'}},422)
  await mkdir(root,{recursive:true})
  await mkdir('evidence',{recursive:true})
  await writeFile(resolve(root,'synthetic-outline.json'),JSON.stringify(d,null,2))

  for(const mode of ['editorial','compact','nested','paired']){
    const plan=mode==='nested'?nestedPlan(d):brief(d,mode==='paired'?fresh[1]:cases[mode==='compact'?1:0])
    plan.protected=['palette']
    plan.audience='PRIVATE_AUDIENCE'
    plan.brief+=' Keep PRIVATE_BRIEF out of the website.'
    const body={...request,requestId:crypto.randomUUID(),plan}
    const proposal:WebsiteCandidate=await api('POST',route,body)
    assert(proposal.complete,JSON.stringify(proposal.outcomes))
    assert.deepEqual(await api('POST',route,body),proposal)
    assert.doesNotMatch(JSON.stringify(proposal),/PRIVATE_/)
    assert.equal(proposal.media.length,4)
    assert.deepEqual(await api('GET',path),base)
    const folder=resolve(root,mode)
    await mkdir(folder,{recursive:true})
    await writeFile(resolve(folder,'synthetic-plan.json'),JSON.stringify(plan,null,2))
    await writeFile(resolve(folder,'candidate.json'),JSON.stringify(proposal,null,2))
    // Separate synthetic project, created through existing APIs for ZIP parity.
    // No Apply action and no save to the source project.
    const document=materializeCandidate(base.document,proposal.changes)
    const saved=await api('POST','/projects',{title:d.site.title,document,mutationId:crypto.randomUUID()})
    const copy='/projects/'+saved.projectId
    const review=await api('POST',copy+'/reviews',{revisionId:saved.revisionId,mutationId:crypto.randomUUID()})
    assert.deepEqual(review.document,proposal.document)
    assert.deepEqual(review.routes,proposal.routes)
    assert.equal(review.issues.filter(i=>i.severity==='block').length,0)
    for(const device of ['desktop','phone']){
      await api('POST',copy+'/reviews/'+review.reviewId+'/checks',{device,digest:review.digest,status:'pass'})
    }
    let job=await api('POST',copy+'/exports',{type:'website',reviewId:review.reviewId,revisionId:saved.revisionId,mutationId:crypto.randomUUID()},202)
    for(let n=0;job.status==='preparing'&&n<100;n++){
      await new Promise(r=>setTimeout(r,150))
      job=await api('GET',copy+'/exports/'+job.id)
    }
    assert.equal(job.status,'ready')
    const response=await fetch(origin+job.download,{headers})
    assert.equal(response.status,200)
    const archive=new Uint8Array(await response.arrayBuffer())
    const files=unzipSync(archive)
    await writeFile(resolve('evidence','w02-'+mode+'.zip'),archive)
    for(const [name,content] of Object.entries(files)){
      assert.match(name,/^[a-z0-9._-]+(?:\/[a-z0-9._-]+)*$/)
      assert(!name.split('/').includes('..'))
      assert.doesNotMatch(new TextDecoder().decode(content),/PRIVATE_|folio-local|workspaceId|planDigest|candidateId/)
      const dest=resolve(folder,'site',name)
      await mkdir(dirname(dest),{recursive:true})
      await writeFile(dest,content)
    }
    const site=(file:string)=>pathToFileURL(resolve(folder,'site',file)).href
    for(const javaScriptEnabled of [false,true]){
      const context=await browser.newContext({offline:true,javaScriptEnabled})
      const page=await context.newPage()
      page.setDefaultTimeout(5000)
      const exceptions:string[]=[]
      page.on('pageerror',e=>exceptions.push(e.message))
      for(const width of widths){
        await page.setViewportSize({width,height:900})
        for(const {file} of proposal.routes){
          await page.goto(site(file))
          assert.equal(await page.locator('h1').count(),1)
          assert.equal(await page.getByText(/Unsupported item|Unresolved link|Missing project/).count(),0)
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,mode+' '+file+' at '+width)
          assert.equal(await page.locator('img').evaluateAll(imgs=>imgs.every(i=>i.complete&&i.naturalWidth>0&&i.alt)),true)
          for(const href of await page.locator('a[href]').evaluateAll(links=>links.map(l=>l.getAttribute('href')!))){
            const address=new URL(href,page.url())
            assert.equal(address.protocol,'file:')
            assert(proposal.routes.some(r=>site(r.file)===address.href.split('#')[0]),address.href)
          }
          count++
        }
        await page.goto(site('index.html'))
        const cards=page.locator('.folio-work')
        const lead=mode==='compact'||mode==='paired'?'Transit Study':mode==='nested'?'River Atlas':'Orchard'
        assert.equal(await cards.first().locator('h2').innerText(),lead)
        assert.equal(await cards.count(),3)
        const boxes=await cards.evaluateAll(rows=>rows.map(el=>el.getBoundingClientRect().toJSON()))
        if(width>=1024&&mode==='paired'){
          assert.equal(boxes[0].y,boxes[1].y)
          assert.equal(boxes[0].width,boxes[1].width)
          assert(boxes[2].y>boxes[0].y)
          assert.equal(await cards.last().locator('.folio-index-row').count(),1)
        }else if(width>=1024&&mode!=='compact'){
          assert(boxes[0].width>1.8*boxes[1].width)
          assert.equal(boxes[1].y,boxes[2].y)
        }
        if(width<=390||mode==='compact')assert(boxes[1].y>boxes[0].y&&boxes[2].y>boxes[1].y)
        if(javaScriptEnabled&&(width===390||width===1440)){
          await page.screenshot({path:'evidence/w02-'+mode+'-'+width+'.png',fullPage:true})
        }
        if(mode==='compact'){
          assert.equal(await cards.locator('.folio-index-row').count(),3)
          assert.equal(await cards.locator('a').count(),0)
          await page.getByRole('link',{name:'Jump to projects'}).click()
          assert(page.url().endsWith('#projects'))
        }else if(width===390||width===1440){
          for(const title of ['Orchard','River Atlas','Transit Study']){
            const link=page.getByRole('link',{name:title,exact:true})
            await link.focus()
            await page.keyboard.press('Enter')
            await page.getByRole('link',{name:'Back to projects'}).waitFor()
            assert.equal(await page.locator('article h2').innerText(),title)
            assert.equal(await page.locator('article').count(),1)
            if(mode==='nested')assert(page.url().includes('/work/'))
            if(mode==='editorial'&&title==='Orchard'&&width===1440&&javaScriptEnabled){
              await page.screenshot({path:'evidence/w02-detail.png',fullPage:true})
            }
            await page.getByRole('link',{name:'Back to projects'}).click()
            assert.equal(page.url(),site('index.html')+'#projects')
            await page.locator('#projects:focus').waitFor()
            assert.equal(await page.evaluate(()=>document.activeElement?.id),'projects')
          }
          await page.getByRole('link',{name:lead,exact:true}).click()
          await page.goBack()
          assert.equal(page.url(),site('index.html')+'#projects')
        }
      }
      assert.deepEqual(exceptions,[])
      await context.close()
    }
    console.log('W02',mode,'HTTP → separate synthetic copy → review → downloaded ZIP → offline links and seven widths passed')
  }
  assert.deepEqual(await api('GET',path),base)
  console.log('W02',count,'Chromium page/width/script checks. Source unchanged.')
}finally{
  await browser.close()
  db("UPDATE memberships SET active=0,subject=NULL,email=workspace_id||'@example.invalid' WHERE workspace_id='"+workspace+"' AND issuer='local'")
}
