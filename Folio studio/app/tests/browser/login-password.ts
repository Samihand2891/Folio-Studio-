import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import type {Browser,Page} from 'playwright'
import {loginSandbox} from '../../tools/login-fixture'
import {launch} from './helpers.mjs'

const port=8794
const box=await loginSandbox({port})
const {origin,DB}=box
const login=origin+'/login'
const sessionURL=origin+'/api/session'
const emailEndpoint=origin+'/api/auth/sign-in/email'
const projectsURL=origin+'/api/projects'
const cookieName='__Secure-folio.session_token'

type Owner={email:string,password:string,workspaceId:string,userId:string}
type Session={accountId:string,workspaceId:string,csrf:string,local:boolean,signIn?:string}

async function submitPassword(page:Page,email:string,password:string){
 await page.getByLabel('Email',{exact:true}).fill(email)
 const passwordField=page.getByLabel('Password',{exact:true})
 await page.keyboard.press('Tab')
 assert.ok(await passwordField.evaluate(input=>input===document.activeElement),'Tab should reach the password field.')
 await passwordField.fill(password)
 const submit=page.getByRole('button',{name:'Sign in',exact:true})
 await page.keyboard.press('Tab')
 assert.ok(await submit.evaluate(button=>button===document.activeElement),'Tab should reach Sign in.')
 const response=page.waitForResponse(response=>response.url()===emailEndpoint&&response.request().method()==='POST')
 await page.keyboard.press('Enter')
 return response
}

async function openWorkspace(page:Page,owner:Owner){
 const response=await submitPassword(page,owner.email,owner.password)
 assert.equal(response.status(),200,'Invited credentials should sign in successfully.')
 await page.getByRole('heading',{name:'My designs'}).waitFor()
 assert.equal(page.url(),origin+'/')
 const session=await page.context().request.get(sessionURL)
 assert.equal(session.status(),200)
 assert.match(session.headers()['cache-control'],/private, no-store/)
 const data=await session.json() as Session
 assert.equal(data.accountId,owner.userId)
 assert.equal(data.workspaceId,owner.workspaceId)
 assert.equal(data.signIn,'folio')
 assert.equal(data.local,false)
 assert.ok(typeof data.csrf==='string'&&data.csrf.length>0,'The authenticated session should provide write protection.')
 assert.deepEqual(Object.keys(data).sort(),['accountId','csrf','limits','local','signIn','workspaceId'])
 return data
}

let browser:Browser|undefined
const secrets:string[]=[]
try{
 const ownerA=await box.seedPassword('password-a@example.invalid')
 secrets.push(ownerA.password)
 const ownerB=await box.seedPassword('password-b@example.invalid')
 secrets.push(ownerB.password)
 const wrongPassword=randomBytes(24).toString('base64url')
 secrets.push(wrongPassword)
 browser=await launch()
 const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844},serviceWorkers:'block'})
 // Accept the disposable certificate only in this context, with outbound navigation blocked.
 assert.equal(origin,`https://127.0.0.1:${port}`)
 let outsideRequests=0
 await context.route('**/*',route=>{
  if(new URL(route.request().url()).origin===origin)return route.continue()
  outsideRequests++
  return route.abort()
 })
 const page=await context.newPage()
 let pageErrors=0
 page.on('pageerror',()=>{pageErrors++})
 const request=context.request
 assert.equal((await request.get(sessionURL)).status(),401)
 assert.equal((await request.get(origin+'/local',{maxRedirects:0})).status(),404)
 const anonymous=await request.post(emailEndpoint,{
  headers:{Origin:'https://elsewhere.example.invalid'},data:{email:ownerA.email,password:ownerA.password},maxRedirects:0
 })
 assert.equal(anonymous.status(),403,'Sign-in should require the studio origin.')

 const signedOut=await page.goto(origin)
 assert.equal(page.url(),login)
 assert.match((await signedOut?.headerValue('cache-control'))??'',/private, no-store/)
 await page.getByRole('heading',{name:'Sign in',exact:true}).waitFor()
 assert.ok(await page.getByRole('button',{name:'Continue with Google'}).isDisabled())
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Sign in should fit the narrow viewport.')
 const wrong=await submitPassword(page,ownerA.email,wrongPassword)
 assert.equal(wrong.status(),401)
 await page.getByRole('alert').getByText('Check your email and password, then try again.').waitFor()
 assert.equal(page.url(),login)
 assert.equal((await request.get(sessionURL)).status(),401)

 const sessionA=await openWorkspace(page,ownerA)
 secrets.push(sessionA.csrf)
 const cookie=(await context.cookies(origin)).find(cookie=>cookie.name===cookieName)
 if(!cookie)throw Error('Expected the secure Folio session cookie.')
 secrets.push(cookie.value)
 assert.equal(cookie.httpOnly,true)
 assert.equal(cookie.secure,true)
 assert.equal(cookie.domain,'127.0.0.1')
 assert.equal(cookie.path,'/')
 assert.ok(cookie.sameSite==='Strict'||cookie.sameSite==='Lax','The session cookie should restrict cross-site use.')
 assert.equal(await page.evaluate(name=>document.cookie.includes(name+'='),cookieName),false)

 const data={title:'Password verification design',mutationId:randomUUID()}
 const csrf={'X-Folio-CSRF':sessionA.csrf}
 assert.equal((await request.post(projectsURL,{data,headers:{Origin:origin}})).status(),403)
 assert.equal((await request.post(projectsURL,{data,headers:{Origin:'https://elsewhere.example.invalid',...csrf}})).status(),403)
 const created=await request.post(projectsURL,{data,headers:{Origin:origin,...csrf}})
 assert.equal(created.status(),200)
 const {projectId}=await created.json() as {projectId:string}
 const projectURL=projectsURL+'/'+projectId
 await page.reload()
 await page.getByRole('button',{name:/Password verification design/}).waitFor()

 await page.getByRole('button',{name:'Sign out',exact:true}).click()
 await page.getByRole('heading',{name:'Sign in',exact:true}).waitFor()
 assert.equal(page.url(),login)
 assert.equal((await context.cookies(origin)).some(cookie=>cookie.name===cookieName),false)
 assert.equal((await request.get(sessionURL)).status(),401)
 const revoked=await request.get(sessionURL,{headers:{Cookie:`${cookieName}=${cookie.value}`},maxRedirects:0})
 assert.equal(revoked.status(),401,'Signing out should invalidate the old session on the Worker.')

 const sessionB=await openWorkspace(page,ownerB)
 secrets.push(sessionB.csrf)
 assert.equal(await page.getByRole('button',{name:/Password verification design/}).count(),0)
 assert.deepEqual(await (await request.get(projectsURL)).json(),{projects:[]})
 assert.equal((await request.get(projectURL)).status(),404)
 await DB.prepare('UPDATE folio_auth_session SET expiresAt=? WHERE userId=?')
  .bind(new Date(Date.now()-60_000).toISOString(),ownerB.userId).run()
 assert.equal((await request.get(sessionURL)).status(),401)
 await page.reload()
 await page.getByRole('heading',{name:'Sign in',exact:true}).waitFor()
 assert.equal(page.url(),login)
 await openWorkspace(page,ownerB)

 assert.equal(pageErrors,0,'The sign-in journey should have no uncaught page errors.')
 assert.equal(outsideRequests,0,'Password sign-in should stay on the studio origin.')
 assert.deepEqual(box.outbound(),{tokenExchanges:0,blockedOutbound:0})
 console.log('Password sign-in passed in Chromium and the isolated HTTPS Worker.')
}catch(error){
 let message=error instanceof Error ? error.stack??error.message : String(error)
 for(const secret of secrets)message=message.replaceAll(secret,'[redacted]')
 throw Error(message)
}finally{
 try{await browser?.close()}finally{await box.mf.dispose()}
}
