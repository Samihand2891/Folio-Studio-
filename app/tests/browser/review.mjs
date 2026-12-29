import assert from 'node:assert/strict'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {unzipSync} from 'fflate'
import sharp from 'sharp'
import {actor,button,launch,origin} from './helpers.mjs'
import {db} from '../workers/client.mjs'

const workspace='review-ui-'+crypto.randomUUID()
const probe=await fetch(origin+'/api/session',{headers:{cookie:'folio-local=C'}})
assert.equal(probe.status,403,'Fixture C is already in use')
db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${workspace}','local','c@example.invalid')`)
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
 page.setDefaultTimeout(10000)
 await actor(page,'C')
 await button(page,'Start blank').click()
 await page.getByLabel('Design name').fill('Field Portfolio')
 await button(page,'Create design').click()
 const heading=async(text)=>{
  await button(page,'Add text').click()
  await page.getByLabel('Heading text').fill(text)
  await page.getByLabel('Heading text').press('Enter')
 }
 await heading('Coastal fieldwork')
 await button(page,'Image').click()
 const image=await sharp({create:{width:320,height:210,channels:3,background:'#b792da'}}).png().toBuffer()
 await page.locator('input[type=file]').setInputFiles({name:'coast.png',mimeType:'image/png',buffer:image})
 await page.locator('dialog .photo-preview').waitFor()
 await page.getByLabel('Image description').fill('Violet color study')
 await button(page,'Insert image').click()
 await button(page,/Add page/).click()
 await page.getByLabel('Page name',{exact:true}).last().fill('Work')
 await button(page,'Create page').click()
 await heading('Projects by the shore')
 await button(page,'Open page Home').click()
 const startReview=async(tab,screenshot=false,race=false)=>{
  await button(tab,'Review').click()
  const modal=tab.getByRole('dialog',{name:'Review website'})
  const prepare=modal.getByRole('button',{name:'Prepare website ZIP'})
  await prepare.waitFor()
  assert(await prepare.isDisabled())
  await button(tab,'Confirm desktop').click()
  await modal.getByText('Desktop: pass · Phone: pending').waitFor()
  await button(tab,/Phone · 390/).click()
  if(screenshot)await tab.screenshot({path:'evidence/t14-phone.png'})
  let finished
  let reportReady
  if(race){
   let hold=true
   finished=new Promise(resolve=>{reportReady=resolve})
   await tab.route(/\/exports\/[^/?]+$/,async route=>{
    const res=await route.fetch()
    if(route.request().method()==='DELETE'){
     hold=false
     assert.equal(res.status(),409)
     return route.fulfill({response:res})
    }
    const job=await res.json()
    if(hold&&job.status==='ready'){
     reportReady(job)
     return route.fulfill({response:res,json:{...job,status:'preparing',download:null}})
    }
    return route.fulfill({response:res})
   })
  }
  await button(tab,'Confirm phone').click()
  await prepare.click()
  if(finished){
   const job=await Promise.race([finished,new Promise((_,reject)=>setTimeout(()=>reject(Error('Export did not finish')),8000).unref())])
   await button(tab,'Cancel preparation').click()
   assert.equal(await modal.getByRole('link',{name:'Download website ZIP'}).getAttribute('href'),job.download)
  }
  const link=modal.getByRole('link',{name:'Download website ZIP'})
  await link.waitFor()
  if(screenshot){
   await button(tab,/Desktop · 1440/).click()
   await tab.screenshot({path:'evidence/t14-desktop.png'})
  }
  const download=tab.waitForEvent('download')
  await link.click()
  return unzipSync(new Uint8Array(await readFile(await (await download).path())))
 }
 const files=await startReview(page,true)
 const folder='test-results/t14/examples/field'
 for(const [name,bytes] of Object.entries(files)){
  const file=join(folder,name)
  await mkdir(dirname(file),{recursive:true})
  await writeFile(file,bytes)
 }
 const visitor=await browser.newPage()
 await visitor.context().setOffline(true)
 await visitor.goto(pathToFileURL(join(process.cwd(),folder,'index.html')).href)
 await visitor.getByRole('heading',{name:'Coastal fieldwork'}).waitFor()
 await visitor.getByRole('img',{name:'Violet color study'}).evaluate(img=>img.decode())
 await visitor.getByRole('link',{name:'Work',exact:true}).click()
 await visitor.getByRole('heading',{name:'Projects by the shore'}).waitFor()
 await visitor.getByRole('link',{name:'Home',exact:true}).click()
 await visitor.getByRole('heading',{name:'Coastal fieldwork'}).waitFor()
 await button(page,'Back to editor').click()
 await page.locator('.page h1').dblclick()
 await page.getByLabel('Heading text').fill('Revised fieldwork')
 await page.getByLabel('Heading text').press('Enter')
 await button(page,'Review').click()
 await page.getByText('Desktop: pending · Phone: pending').waitFor()
 assert(await button(page,'Prepare website ZIP').isDisabled())
 const peer=await browser.newPage({acceptDownloads:true})
 await actor(peer,'B')
 await button(peer,/Export browser fixture/).click()
 const other=await startReview(peer,false,true)
 assert(Object.keys(other).includes('work/index.html'))
 assert(!Buffer.from(other['index.html']).includes('Coastal fieldwork'))
 console.log('Two accounts reviewed and downloaded separate archives. Offline images and return links passed; new edits required both checks again.')
}finally{
 await browser.close()
 db(`UPDATE memberships SET active=0,subject=NULL,email='${workspace}@example.invalid'
   WHERE workspace_id='${workspace}' AND issuer='local'`)
}
