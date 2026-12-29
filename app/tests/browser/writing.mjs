import sharp from 'sharp'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {unzipSync} from 'fflate'
import {actor,button,launch,origin} from './helpers.mjs'
import {client,db} from '../workers/client.mjs'

const workspace='writing-'+crypto.randomUUID()
const probe=()=>fetch(origin+'/api/session',{headers:{cookie:'folio-local=C'}})
assert.equal((await probe()).status,403,'Fixture C is already in use')
const browser=await launch()
try{
 db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${workspace}','local','c@example.invalid')`)
 const c=await client('C')
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 page.setDefaultTimeout(10000)
 await actor(page,'C')
 const starter=page.getByRole('dialog',{name:'Writing preview'})
 const create=async title=>{
   await starter.getByLabel('Design name').fill(title)
   await button(page,'Use this starter').click()
   await page.getByLabel('Home canvas').waitFor()
 }
 await button(page,'Preview Writing').click()
 await starter.getByRole('link',{name:'Writing'}).click()
 await starter.getByRole('link',{name:'A pocket of blue'}).waitFor()
 await page.screenshot({path:'evidence/t23-desktop.png'})
 await button(page,'Phone').click()
 await page.screenshot({path:'evidence/t23-phone.png'})
 await starter.getByRole('link',{name:'A pocket of blue'}).click()
 await starter.getByRole('link',{name:/Back to Writing/}).click()
 await create('Walking notebook')
 for(const width of [930,390]){
   await page.setViewportSize({width,height:780})
   for(const selector of ['.editor .top','.editor .tools']){
     const container=page.locator(selector)
     assert(await container.evaluate(el=>{
       const shown=[...el.children].filter(child=>child.getBoundingClientRect().width)
       el.scrollLeft=0
       const left=shown[0].getBoundingClientRect().left>=el.getBoundingClientRect().left-1
       el.scrollLeft=el.scrollWidth
       const right=shown.at(-1).getBoundingClientRect().right<=el.getBoundingClientRect().right+1
       el.scrollLeft=0
       return left&&right
     }),selector+' can reach both ends at '+width)
   }
 }
 await page.setViewportSize({width:1440,height:900})
 async function replace(selector,label,value){
   await page.locator(selector).dblclick()
   await page.getByLabel(label).fill(value)
   await page.getByLabel(label).press('Enter')
   await button(page,'Include this item').click()
 }
 await replace('.page h1','Heading text','Sketchbook')
 await replace('.page p.folio-text','Block text','Two observations about walking.')
 await page.getByRole('combobox',{name:'Text font',exact:true}).selectOption('mono')
 await button(page,'Open page Writing').click()
 const name=page.getByLabel('Page name',{exact:true}).last()
 await name.fill('Journal')
 await name.press('Enter')
 for(const [title,date] of [['Rain shadow','2026-01-16'],['Winter sun','2026-02-17']]){
   await button(page,'Add dated entry').click()
   const dialog=page.getByRole('dialog',{name:'Add dated entry'})
   await dialog.getByLabel('Entry title').fill(title)
   await dialog.getByLabel('Entry date').fill(date)
   await dialog.getByLabel('Article text').fill('First line of '+title)
   await dialog.getByLabel('Include entry in website').check()
   await button(page,'Create entry').click()
   await page.getByLabel(title+' canvas').waitFor()
   if(title==='Rain shadow'){
     await button(page,'Image').click()
     const buffer=await sharp({create:{width:240,height:125,channels:3,background:'#aad2c0'}}).png().toBuffer()
     await page.getByLabel('Image file').setInputFiles({name:'study.png',mimeType:'image/png',buffer})
     await page.getByLabel('Image description').fill('Study in green')
     await button(page,'Insert image').click()
   }
   await button(page,'Open page Journal').click()
 }
 await button(page,'Save progress').click()
 await page.getByText('Cloud saved',{exact:true}).waitFor()
 const [first]=(await c('GET','/projects')).projects
 await button(page,'Review').click()
 const review=page.getByRole('dialog',{name:'Review website'})
 await button(page,'Confirm desktop').click()
 await button(page,/Phone · 390/).click()
 assert.equal(await review.locator('.entry-list li').count(),2)
 await button(page,'Confirm phone').click()
 await button(page,'Prepare website ZIP').click()
 const download=page.waitForEvent('download')
 await review.getByRole('link',{name:'Download website ZIP'}).click()
 const zip=await download
 const files=unzipSync(new Uint8Array(await readFile(await zip.path())))
 const root=resolve('test-results/t23',workspace)
 for(const [name,bytes] of Object.entries(files)){
   assert.match(name,/^[a-z0-9._-]+(?:\/[a-z0-9._-]+)*$/i)
   assert(!name.split('/').includes('..'))
   assert.doesNotMatch(new TextDecoder().decode(bytes),/Rowan Vale|pocket of blue|example\.invalid/)
   const path=join(root,name)
   await mkdir(join(path,'..'),{recursive:true})
   await writeFile(path,bytes)
 }
 const offline=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}})
 offline.setDefaultTimeout(6000)
 await offline.context().setOffline(true)
 await offline.goto(pathToFileURL(join(root,'index.html')).href)
 await offline.getByRole('heading',{name:'Sketchbook'}).waitFor()
 assert.match(await offline.locator('p.folio-text').evaluate(el=>getComputedStyle(el).fontFamily),/mono/i)
 await offline.getByRole('link',{name:'Journal'}).click()
 for(const title of ['Rain shadow','Winter sun']){
   await offline.getByRole('link',{name:title}).click()
   await offline.getByText('First line of '+title).waitFor()
   if(title==='Rain shadow')await offline.getByAltText('Study in green').evaluate(img=>img.decode())
   await offline.getByRole('link',{name:/Back to Journal/}).click()
 }
 await page.reload()
 await button(page,'Preview Writing').click()
 await create('Independent writing')
 await page.locator('.page h1').filter({hasText:'Rowan Vale'}).waitFor()
 assert.equal((await c('GET','/projects/'+first.projectId)).revisionId,first.revisionId)
 console.log('T23 desktop and phone starter, independent copies, two entries, rename, sample exclusion, no-script offline ZIP passed')
}finally{
 await browser.close()
 db(`UPDATE memberships SET active=0,subject=NULL,email='${workspace}@example.invalid' WHERE workspace_id='${workspace}' AND issuer='local'`)
 assert.equal((await probe()).status,403)
}
