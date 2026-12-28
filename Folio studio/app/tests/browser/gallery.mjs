import assert from 'node:assert/strict'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {unzipSync} from 'fflate'
import sharp from 'sharp'
import {actor,button,launch,origin} from './helpers.mjs'
import {db} from '../workers/client.mjs'
const workspace='gallery-'+crypto.randomUUID()
const probe=()=>fetch(origin+'/api/session',{headers:{cookie:'folio-local=C'}})
assert.equal((await probe()).status,403,'Run separately from other C fixtures')
const browser=await launch()
try{
 db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${workspace}','local','c@example.invalid')`)
 const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
 page.setDefaultTimeout(10000)
 await actor(page,'C')
 await button(page,'Start blank').click()
 await page.getByLabel('Design name').fill('Colour field gallery')
 await button(page,'Create design').click()
 for(const [color,name] of [['#a69bdf','Evening tide'],['#eaa877','Dawn shore']]){
  const buffer=await sharp(Buffer.from(`<svg width="560" height="280" xmlns="http://www.w3.org/2000/svg"><rect width="560" height="280" fill="${color}"/><circle cx="350" cy="126" r="68" fill="#fff6c8"/><path d="M0 280L0 198Q220 140 460 190L560 164V280Z" fill="#384970"/></svg>`)).png().toBuffer()
  await button(page,'Image').click()
  await page.getByLabel('Image file').setInputFiles({name:'study.png',mimeType:'image/png',buffer})
  await page.locator('dialog .photo-preview').waitFor()
  await page.getByLabel('Image description').fill(name)
  await page.getByLabel('Caption (optional)').fill('Study · '+name)
  await button(page,'Insert image').click()
  await page.locator('.page img[alt="'+name+'"]').waitFor()
 }
 const image=page.locator('.page img[alt="Dawn shore"]')
 const frame=page.locator('.frame-settings')
 await frame.getByLabel('Width (px)').fill('360')
 assert.equal(await frame.getByLabel('Height (px)').inputValue(),'180')
 await frame.getByLabel('Keep proportions').uncheck()
 await frame.getByLabel('Height (px)').fill('360')
 await frame.getByLabel('Image fit').selectOption('cover')
 await frame.getByLabel('Mask').selectOption('circle')
 await frame.getByLabel('Focus X').fill('70')
 await button(page,'Apply frame').click()
 const style=el=>el.evaluate(img=>[getComputedStyle(img).objectFit,getComputedStyle(img).objectPosition,getComputedStyle(img).clipPath])
 const target=await style(image)
 assert.deepEqual(target.slice(0,2),['cover','70% 50%'])
 assert.match(target[2],/circle/)
 await button(page,'Undo').click()
 assert.equal((await style(image))[0],'contain')
 await button(page,'Redo').click()
 assert.deepEqual(await style(image),target)
 await button(page,'Layers').click()
 await button(page,'Section 1').click()
 await page.getByRole('combobox',{name:'Flow',exact:true}).selectOption('grid')
 for(const [label,value] of [['Gap (px)','24'],['Maximum columns','2'],['Minimum card width (px)','280']]){
  const field=page.getByLabel(label,{exact:true})
  await field.fill(value)
  await field.press('Enter')
 }
 await page.screenshot({path:'evidence/t19-desktop.png'})
 await button(page,'＋ Section').click()
 await button(page,'Add text to section 2').click()
 await page.getByLabel('Heading text').fill('After the tide')
 await page.getByLabel('Heading text').press('Enter')
 await button(page,'Save progress').click()
 await page.getByText('Cloud saved',{exact:true}).waitFor()
 const peer=await browser.newPage({viewport:{width:1440,height:900}})
 let release
 const slow=new Promise(resolve=>{release=resolve})
 await peer.route('**/api/assets/*',async route=>{await slow;await route.continue()})
 await actor(peer,'C')
 await button(peer,/Colour field gallery/).click()
 const heading=peer.locator('.page h1')
 await heading.waitFor()
 const frameDuring=await peer.locator('.page img').last().boundingBox()
 const y=(await heading.boundingBox()).y
 assert(frameDuring.height>0&&y>frameDuring.y+frameDuring.height)
 release()
 await peer.locator('.page img').last().evaluate(img=>img.decode())
 assert.equal((await heading.boundingBox()).y,y)
 await peer.close()
 await button(page,'Review').click()
 const modal=page.getByRole('dialog',{name:'Review website'})
 await button(page,'Confirm desktop').click()
 await button(page,/Phone · 390/).click()
 const mobile=modal.getByRole('img',{name:'Dawn shore'})
 assert.deepEqual(await style(mobile),target)
 const mobileFrame=await mobile.boundingBox()
 await page.screenshot({path:'evidence/t19-phone.png'})
 await button(page,'Confirm phone').click()
 await button(page,'Prepare website ZIP').click()
 const dl=page.waitForEvent('download')
 await modal.getByRole('link',{name:'Download website ZIP'}).click()
 const files=unzipSync(new Uint8Array(await readFile(await (await dl).path())))
 const folder='test-results/t19'
 for(const [name,bytes] of Object.entries(files)){
  assert(!name.split('/').includes('..')&&!name.startsWith('/'))
  const file=join(folder,name)
  await mkdir(dirname(file),{recursive:true})
  await writeFile(file,bytes)
 }
 const visitor=await browser.newPage({viewport:{width:390,height:844}})
 await visitor.context().setOffline(true)
 await visitor.goto(pathToFileURL(join(process.cwd(),folder,'index.html')).href)
 const exported=visitor.getByRole('img',{name:'Dawn shore'})
 await exported.evaluate(img=>img.decode())
 assert.deepEqual(await style(exported),target)
 assert.equal((await exported.boundingBox()).width,mobileFrame.width)
 assert.equal((await exported.boundingBox()).height,mobileFrame.height)
 await visitor.setViewportSize({width:1200,height:900})
 for(const [width,columns] of [[584,2],[583,1]]){
  const tracks=await visitor.locator('main section').first().evaluate((section,width)=>{
   section.style.width=width+'px'
   return getComputedStyle(section).gridTemplateColumns.split(' ')
  },width)
  assert.equal(tracks.length,columns)
 }
 console.log('T19 two-card 584/583 boundary, delayed media, undo/redo, phone Review and offline ZIP passed')
}finally{
 await browser.close()
 db(`UPDATE memberships SET active=0,subject=NULL,email='${workspace}@example.invalid' WHERE workspace_id='${workspace}' AND issuer='local'`)
}
