import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import sharp from 'sharp'
import {actor,button,launch,origin} from './helpers.mjs'
import {client,db} from '../workers/client.mjs'

const workspace='flow-ui-'+crypto.randomUUID()
const probe=()=>fetch(origin+'/api/session',{headers:{cookie:'folio-local=C'}})
assert.equal((await probe()).status,403,'Fixture C is already in use')
db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${workspace}','local','c@example.invalid')`)
let browser
try{
 browser=await launch()
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 page.setDefaultTimeout(10000)
 const c=await client('C')
 const title='Responsive placements'
 const {projectId}=await c('POST','/projects',{title,mutationId:crypto.randomUUID(),document:{
  version:2,site:{title,homeId:'home',pageIds:['home'],navigation:['home'],theme:{}},
  pages:{home:{id:'home',name:'Home',slug:'home',state:'included',sections:['section']}},
  nodes:{
   section:{id:'section',kind:'section',state:'included',children:['heading','locked'],layout:{}},
   heading:{id:'heading',kind:'heading',state:'included',children:[],text:'Field studies',layout:{}},
   locked:{id:'locked',kind:'text',state:'included',children:[],text:'Locked footer',locked:true,layout:{}},
  },
  assets:{},records:{},private:{},
 }})
 await actor(page,'C')
 await button(page,/Responsive placements/).click()
 const section=page.locator('.page [data-folio-node=section]')
 const heading=section.locator('[data-folio-node=heading]')
 const locked=section.locator('[data-folio-node=locked]')
 await button(page,'Image').click()
 const buffer=await sharp({create:{width:320,height:230,channels:3,background:'#b59ae9'}}).png().toBuffer()
 await page.getByLabel('Image file').setInputFiles({name:'portrait.png',mimeType:'image/png',buffer})
 await page.getByLabel('Image description').fill('Violet portrait')
 await button(page,'Insert image').click()
 await page.locator('.page img').waitFor()
 await button(page,'Save progress').click()
 await page.getByText('Cloud saved',{exact:true}).waitFor()
 const saved=await c('GET','/projects/'+projectId)
 const photoId=Object.values(saved.document.nodes).find(node=>node.kind==='image').id
 const photo=section.locator('[data-folio-node="'+photoId+'"]')
 const logicalWidth=await section.evaluate(el=>el.getBoundingClientRect().width)
 await page.getByLabel('Canvas zoom').selectOption('50')
 assert(Math.abs((await section.boundingBox()).width/logicalWidth-.5)<.01)
 const siblingOrder=async()=>section.locator('.object[data-folio-node]').evaluateAll(el=>el.map(node=>node.dataset.folioNode))
 const row=()=>section.locator('.object.folio-flow')
 async function startDrag(){
  await photo.hover()
  const handle=await button(page,'Move Violet portrait').boundingBox()
  assert(handle)
  await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2)
  await page.mouse.down()
 }
 async function to(target,position){
  const rect=await target.boundingBox()
  const px={left:.14,right:.86,before:.5,after:.5,center:.5}[position]
  const py={left:.5,right:.5,before:.12,after:.88,center:.5}[position]
  await page.mouse.move(rect.x+rect.width*px,rect.y+rect.height*py,{steps:6})
 }
 for(const [side,order] of [['left',[photoId,'heading']],['right',['heading',photoId]]]){
  await startDrag()
  await to(heading,side)
  await page.locator('.page [data-drop='+side+']').waitFor()
  await mkdir('evidence',{recursive:true})
  if(side==='left')await page.screenshot({path:'evidence/t18-guide.png'})
  await page.mouse.up()
  await row().waitFor()
  assert.deepEqual(await row().locator('[data-folio-node]').evaluateAll(nodes=>nodes.map(n=>n.dataset.folioNode)),order)
  const [a,b]=await Promise.all([photo.boundingBox(),heading.boundingBox()])
  assert(Math.abs(a.y-b.y)<1)
  await page.keyboard.press('Control+z')
  assert.deepEqual(await siblingOrder(),['heading','locked',photoId])
 }
 for(const [edge,order] of [['before',[photoId,'heading','locked']],['after',['heading',photoId,'locked']]]){
  await startDrag()
  await to(heading,edge)
  await page.locator('.page [data-drop='+edge+']').waitFor()
  await page.mouse.up()
  assert.deepEqual(await siblingOrder(),order)
  await page.keyboard.press('Control+z')
 }
 await startDrag()
 await to(heading,'left')
 await page.keyboard.press('Escape')
 await page.mouse.up()
 assert.deepEqual(await siblingOrder(),['heading','locked',photoId])
 await startDrag()
 await to(locked,'before')
 await page.getByText('Unlock the destination before moving here.').waitFor()
 await page.mouse.up()
 assert.deepEqual(await siblingOrder(),['heading','locked',photoId])
 await startDrag()
 await to(heading,'center')
 await page.mouse.up()
 await page.getByRole('dialog',{name:'Move to'}).waitFor()
 assert.deepEqual(await siblingOrder(),['heading','locked',photoId])
 await page.keyboard.press('Escape')
 for(const position of ['before','after','left','right']){
  await photo.focus()
  await page.keyboard.press('Tab')
  assert.equal(await page.locator(':focus').getAttribute('aria-label'),'Move Violet portrait')
  await page.keyboard.press('Enter')
  const dialog=page.getByRole('dialog',{name:'Move to'})
  await dialog.getByLabel('Target').selectOption('heading')
  await dialog.getByLabel('Position').selectOption(position)
  const submit=dialog.getByRole('button',{name:'Move object'})
  await submit.focus()
  await page.keyboard.press('Enter')
  assert.equal(await row().count(),position==='left'||position==='right'?1:0)
  if(position==='right')break
  await page.keyboard.press('Control+z')
 }
 await page.getByLabel('Canvas zoom').selectOption('100')
 await page.screenshot({path:'evidence/t18-desktop.png'})
 await button(page,'Preview').click()
 await page.getByRole('button',{name:'Phone',exact:true}).click()
 const preview=page.getByRole('dialog',{name:'Draft preview'})
 const [previewHeading,previewImage]=await Promise.all([preview.getByText('Field studies').boundingBox(),preview.getByRole('img').boundingBox()])
 assert(previewImage.y>=previewHeading.y+previewHeading.height)
 await page.screenshot({path:'evidence/t18-phone.png'})
 await button(page,'Exit preview').click()
 await button(page,'Save progress').click()
 await page.getByText('Cloud saved',{exact:true}).waitFor()
 const reopened=await c('GET','/projects/'+projectId)
 const group=Object.values(reopened.document.nodes).find(node=>node.kind==='group')
 assert.deepEqual(group.children,['heading',photoId])
 assert(reopened.document.nodes[photoId].assetId&&reopened.document.nodes[photoId].alt==='Violet portrait')
 console.log('Four pointer and keyboard placements at 50%, Undo, locked/cancelled/center drops, phone stack, and saved IDs passed')
}finally{
 await browser?.close()
 db(`UPDATE memberships SET active=0,subject=NULL,email='${workspace}@example.invalid' WHERE workspace_id='${workspace}' AND issuer='local'`)
 assert.equal((await probe()).status,403)
}
