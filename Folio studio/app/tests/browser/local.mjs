import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('test-results',{recursive:true})
const browser=await chromium.launch()
try{
 const page=await browser.newPage({baseURL:'http://127.0.0.1:4321'})
 for(const key of ['A','B']){
   await page.context().clearCookies()
   await page.setViewportSize(key==='A'?{width:1280,height:820}:{width:390,height:844})
   await page.goto('/')
   await page.getByRole('heading',{name:'Choose a workspace'}).waitFor()
   await page.screenshot({path:'test-results/local-'+key+'.png'})
   await page.keyboard.press('Tab')
   if(key==='B')await page.keyboard.press('Tab')
   await page.keyboard.press('Enter')
   await page.waitForURL('http://127.0.0.1:4321/')
   assert.equal((await (await page.request.get('/api/session')).json()).accountId,key)
 }
 console.log('Local account selection A/B passed')
}finally{await browser.close()}
