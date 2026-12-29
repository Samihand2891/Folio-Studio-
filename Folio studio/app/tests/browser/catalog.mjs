import assert from 'node:assert/strict'
import {actor,button,launch,origin} from './helpers.mjs'
import {client,db} from '../workers/client.mjs'

const probe=()=>fetch(origin+'/api/session',{headers:{cookie:'folio-local=C'}})
assert.equal((await probe()).status,403,'Fixture C is already in use')
const browser=await launch()
let workspace
const release=()=>{if(workspace)db(`UPDATE memberships SET active=0,subject=NULL,email=workspace_id||'@example.invalid' WHERE workspace_id='${workspace}' AND issuer='local'`)}
try{
 workspace='catalog-'+crypto.randomUUID()
 db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${workspace}','local','c@example.invalid')`)
 let c=await client('C')
 const page=await browser.newPage({viewport:{width:1440,height:1000}})
 page.setDefaultTimeout(10000)
 await actor(page,'C')
 await button(page,'Start blank').waitFor()
 await button(page,'Preview Writing').waitFor()
 const cards=page.locator('.catalog-card')
 await cards.first().waitFor()
 const templates=await cards.evaluateAll(items=>items.map(el=>({id:el.dataset.templateId,name:el.querySelector('strong').textContent,category:el.querySelector('.catalog-category').textContent})))
 assert(templates.some(item=>item.id==='writing'))
 if(process.env.REQUIRE_PORTFOLIOS)assert(templates.some(item=>item.id!=='writing'),'Portfolio collection must be integrated')
 assert.equal(await page.locator('.catalog-miniature .folio-site').count(),templates.length,'Every mini preview uses actual site renderer')
 assert.equal(await page.locator('.catalog-miniature:not([inert])').count(),0)
 const search=page.getByRole('searchbox',{name:'Search templates'})
 await search.fill('no-such-template-xyz')
 await page.getByRole('heading',{name:'No matching templates'}).waitFor()
 assert.equal(await cards.count(),0)
 await button(page,'Clear filters').click()
 for(const item of templates){
   await search.fill(item.name.toUpperCase())
   assert(await page.locator(`[data-template-id="${item.id}"]`).count())
 }
 await search.fill('')
 for(const category of new Set(templates.map(item=>item.category))){
   await page.getByRole('group',{name:'Template category'}).getByRole('button',{name:category,exact:true}).click()
   assert.deepEqual(await cards.locator('.catalog-category').allTextContents(),templates.filter(item=>item.category===category).map(item=>item.category))
 }
 await page.getByRole('group',{name:'Template category'}).getByRole('button',{name:'All',exact:true}).click()
 await page.locator('.template-catalog').scrollIntoViewIfNeeded()
 await page.screenshot({path:'evidence/t43-catalog-desktop.png'})
 const initial=(await c('GET','/projects')).projects
 for(const item of templates){
   await button(page,'Explore '+item.name).click()
   const preview=page.getByRole('dialog',{name:item.name+' template preview',exact:true})
   await preview.locator('.folio-site').waitFor()
   const pages=preview.getByRole('navigation',{name:'Template pages'}).getByRole('button')
   for(let i=0;i<await pages.count();i++){
     await pages.nth(i).click()
     await preview.locator('.preview-sheet main').waitFor()
   }
   await preview.getByRole('button',{name:'Phone',exact:true}).click()
   assert.equal(await preview.locator('.preview-sheet').evaluate(el=>el.style.width),'390px')
   const menu=preview.getByRole('button',{name:'Menu',exact:true})
   if(await menu.isVisible()){
     await menu.click()
     const links=preview.locator('.folio-navigation a')
     if(await links.count())await links.first().click()
   }
   await preview.getByRole('button',{name:'Desktop',exact:true}).click()
   assert.equal(await preview.locator('.preview-sheet').evaluate(el=>el.style.width),'1440px')
   await preview.getByLabel('Design name').fill('Cancelled '+item.name)
   await page.keyboard.press('Escape')
   await preview.waitFor({state:'detached'})
   assert.equal(await button(page,'Explore '+item.name).evaluate(el=>el===document.activeElement),true,'Cancel restores focus')
 }
 assert.deepEqual((await c('GET','/projects')).projects,initial,'Browsing and cancellation create nothing')
 await page.setViewportSize({width:390,height:844})
 await page.locator('.template-catalog').scrollIntoViewIfNeeded()
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Narrow gallery stays within viewport')
 await page.screenshot({path:'evidence/t43-catalog-phone.png'})
 await button(page,'Explore '+templates[0].name).click()
 let preview=page.getByRole('dialog',{name:templates[0].name+' template preview',exact:true})
 await preview.getByRole('button',{name:'Phone',exact:true}).click()
 assert(await preview.evaluate(el=>el.scrollWidth<=el.clientWidth),'Narrow dialog controls fit')
 await page.screenshot({path:'evidence/t43-preview-phone.png'})
 await preview.getByRole('button',{name:'Cancel',exact:true}).click()
 await page.setViewportSize({width:1440,height:1000})
 const created=[]
 for(const [index,item] of templates.entries()){
   if(index&&index%4===0){
     release()
     workspace='catalog-'+crypto.randomUUID()
     db(`INSERT INTO memberships(workspace_id,issuer,email) VALUES ('${workspace}','local','c@example.invalid')`)
     c=await client('C')
     await page.reload()
   }
   await button(page,'Explore '+item.name).click()
   preview=page.getByRole('dialog',{name:item.name+' template preview',exact:true})
   const name='Catalog '+item.name
   await preview.getByLabel('Design name').fill(name)
   if(item.id!=='writing'){
     await preview.getByRole('button',{name:'Phone',exact:true}).click()
     await page.screenshot({path:`evidence/t43-${item.id}-phone.png`})
     await preview.getByRole('button',{name:'Desktop',exact:true}).click()
     await page.screenshot({path:`evidence/t43-${item.id}-desktop.png`})
   }
   await preview.getByRole('button',{name:'Use this template',exact:true}).click()
   await page.locator('.page').waitFor()
   const project=(await c('GET','/projects')).projects.find(project=>project.title===name)
   const head=await c('GET','/projects/'+project.projectId)
   assert.equal(head.document.site.starter.name,item.id)
   assert.equal(head.document.site.title,name)
   assert(Object.values(head.document.nodes).some(node=>node.kind==='heading'))
   await page.locator('.tools').getByRole('button',{name:'T Text',exact:true}).click()
   const field=page.getByLabel('Heading text')
   await field.fill('Edited '+item.id)
   await field.press('Enter')
   await button(page,'Save progress').click()
   await page.getByText('Cloud saved',{exact:true}).waitFor()
   const edited=await c('GET','/projects/'+project.projectId)
   assert(Object.values(edited.document.nodes).some(node=>node.text==='Edited '+item.id))
   assert.notEqual(edited.revisionId,head.revisionId)
   for(const previous of created.filter(previous=>previous.workspace===workspace)){
     assert.equal((await c('GET','/projects/'+previous.projectId)).revisionId,previous.revisionId,'New templates preserve existing work')
   }
   created.push({...project,workspace,revisionId:edited.revisionId})
   await button(page,'Back to workspace').click()
   await page.reload()
   await button(page,new RegExp(name)).click()
   await page.locator('.page').getByText('Edited '+item.id,{exact:true}).waitFor()
   await button(page,'Back to workspace').click()
 }
 // Direct paths remain available, independently of filtering.
 await search.fill('no-such-template-xyz')
 await button(page,'Start blank').click()
 await page.getByRole('dialog',{name:'Start blank',exact:true}).getByRole('button',{name:'Cancel',exact:true}).click()
 await button(page,'Preview Writing').click()
 await page.getByRole('dialog',{name:'Writing preview',exact:true}).getByRole('button',{name:'Cancel',exact:true}).click()
 console.log(`T43 search, categories, actual miniatures, desktop/phone navigation, cancel/focus, ${templates.length} editable starter copies and reopen passed (${templates.map(item=>item.id).join(', ')})`)
}finally{
 await browser.close()
 release()
 assert.equal((await probe()).status,403)
}
