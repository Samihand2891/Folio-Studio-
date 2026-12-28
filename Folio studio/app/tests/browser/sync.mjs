import { actor,button,fixture,launch,reopen } from './helpers.mjs'
import assert from 'node:assert/strict'
const browser=await launch()
try {
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const peer=await browser.newPage()
 for(const tab of [page,peer])tab.setDefaultTimeout(7500)
 const state=name=>page.getByText(name,{exact:true}).waitFor()
 const field=page.getByLabel('Heading text')
 const save=async()=>{await button(page,'Save progress').click();await state('Cloud saved')}
 await fixture(page)
 // Reuse only this synthetic heading and restore empty Home through undo.
 const original=page.locator('.page h1')
 if(await original.count())throw Error('Run in a clean Pencil studies fixture. No data changed.')
 let release,proceed
 const delayed=new Promise(resolve=>{release=resolve})
 const second=new Promise(resolve=>{proceed=resolve})
 const sent=[]
 await page.route('**/revisions',async route=>{
   sent.push(route.request().postDataJSON())
   const n=sent.length
   if(n===2)await second
   const response=await route.fetch()
   if(n===1)await delayed
   if(n===3)return route.abort()
   if(n===5)return route.fulfill({status:200,contentType:'text/html',body:'Sign in'})
   await route.fulfill({response})
 })
 await button(page,'Add text').click()
 await field.fill('First draft')
 const first=page.waitForRequest(r=>r.method()==='PUT')
 await field.press('Control+s')
 await first
 await original.dblclick()
 await field.fill('Second draft')
 await field.press('Enter')
 await state('Local saved')
 const next=page.waitForRequest(r=>r.method()==='PUT')
 release()
 await next
 assert.equal(await page.getByText('Cloud saved',{exact:true}).count(),0)
 proceed()
 await state('Cloud saved')
 await page.context().setOffline(true)
 await state('Offline')
 await original.dblclick()
 await field.fill('Offline draft')
 await field.press('Enter')
 await state('Local saved')
 await page.screenshot({path:'evidence/t07-desktop.png'})
 await page.context().setOffline(false)
 await state('Cloud saved')
 assert.deepEqual(sent[2],sent[3])
 assert.equal(sent.length,4)
 await actor(peer)
 await reopen(peer)
 await peer.getByRole('heading',{name:'Offline draft'}).waitFor()
 await original.dblclick()
 await field.fill('Login test')
 await field.press('Enter')
 await button(page,'Save progress').click()
 await state('Sign in to sync')
 await page.setViewportSize({width:390,height:844})
 await page.screenshot({path:'evidence/t07-phone.png'})
 await button(page,'Retry sync').click()
 await state('Cloud saved')
 assert.deepEqual(sent[4],sent[5])
 await page.setViewportSize({width:1440,height:900})
 for(let i=0;i<4;i++)await button(page,'Undo').click()
 await button(page,'Add text').waitFor()
 await save()
 console.log('Ctrl+S, delayed acknowledgment, offline replay, second browser and HTML sign-in passed')
} finally {await browser.close()}
