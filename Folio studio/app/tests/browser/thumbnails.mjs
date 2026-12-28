import assert from 'node:assert/strict'
import {actor,button,launch} from './helpers.mjs'
import {client} from '../workers/client.mjs'
const a=await client('A')
const title='Field notes'
const {projectId}=await a('POST','/projects',{title,mutationId:'81fcb9bd-1fdc-4448-81fd-c7ae043b9ff5'})
const path='/projects/'+projectId
const {document:d,revisionId}=await a('GET',path)
if(!d.nodes.intro){
 d.pages[d.site.homeId].sections=['hero']
 d.nodes.hero={id:'hero',kind:'section',state:'included',layout:{},children:['intro','body']}
 d.nodes.intro={id:'intro',kind:'heading',layout:{},children:[],text:'Notes from the coast',state:'included'}
 d.nodes.body={id:'body',kind:'text',layout:{},children:[],text:'Sketches and observations from the water’s edge.',state:'included'}
 d.private.hero={notes:'THUMB_PRIVATE'}
 await a('PUT',path+'/revisions',{baseRevisionId:revisionId,mutationId:crypto.randomUUID(),document:d})
}
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 page.setDefaultTimeout(6000)
 await actor(page)
 const card=button(page,/Field notes/)
 await card.locator('.sketch-heading').waitFor()
 assert(!(await page.locator('body').textContent()).includes('THUMB_PRIVATE'))
 assert(await page.locator('.saved-paper:empty').count()>0)
 await page.screenshot({path:'evidence/t36-desktop.png'})
 await page.setViewportSize({width:390,height:844})
 await card.scrollIntoViewIfNeeded()
 await page.screenshot({path:'evidence/t36-phone.png',fullPage:true})
 await page.setViewportSize({width:1440,height:900})
 await page.route('**/api'+path,r=>r.abort(),{times:1})
 await page.reload()
 await card.locator('[data-fallback=true]').waitFor()
 await card.focus()
 await page.keyboard.press('Enter')
 await page.getByLabel('Home canvas').waitFor()
 await button(page,'Sign out').click()
 await page.waitForURL('**/local')
 assert(!(await page.locator('body').textContent()).includes('Notes from the coast'))
 console.log('Saved and blank sketches, fallback, keyboard and signout passed')
}finally{await browser.close()}
