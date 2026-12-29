import assert from 'node:assert/strict'
import {launch,origin,actor,button} from './helpers.mjs'
const browser=await launch()
try {
 const page=await browser.newPage()
 page.setDefaultTimeout(6500)
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await actor(page)
 await page.getByRole('heading',{name:'My designs'}).waitFor()
 const csp=async()=> (await page.request.get(origin)).headers()['content-security-policy']
 const first=await csp()
 assert.match(first,/nonce-/)
 assert.notEqual(first,await csp())
 assert(!first.split('script-src')[1].includes('unsafe-inline'))
 const blocked=await page.evaluate(async()=>{
   const violations=window.violations=[]
   document.addEventListener('securitypolicyviolation',e=>violations.push(e.effectiveDirective))
   const script=document.createElement('script')
   script.textContent='document.title="unexpected"'
   document.body.append(script)
   await new Promise(resolve=>{
     const img=new Image()
     img.onerror=resolve
     img.src='https://example.invalid/test.jpg'
   })
   return {title:document.title,violations}
 })
 assert.notEqual(blocked.title,'unexpected')
 assert(blocked.violations.includes('script-src-elem'))
 await page.waitForFunction(()=>window.violations.includes('img-src'))
 await button(page,'Start blank').click()
 await page.getByLabel('Design name').waitFor()
 assert.deepEqual(errors,[])
 await page.context().clearCookies()
 const denied=await page.request.get(origin+'/api/projects')
 assert.equal(denied.status(),401)
 assert.match(denied.headers()['content-security-policy'],/script-src 'none'/)
 assert.equal(denied.headers()['cache-control'],'private, no-store')
 console.log('Hydration, nonce rotation, script and media policy, denied headers passed')
} finally {await browser.close()}
