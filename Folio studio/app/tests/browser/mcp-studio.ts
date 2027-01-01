import assert from 'node:assert/strict'
import {createHash,randomBytes,randomUUID} from 'node:crypto'
import {resolve} from 'node:path'
import {oauthSandbox,usingCertificate} from '../../tools/mcp-oauth'
import {connectOAuth} from '../../tools/mcp-client'
import {issuer,resource,studioOrigin} from '../../src/server/services/mcpOAuth'
import {proposalReceiptSchema} from '../../src/document'
import {launch} from './helpers.mjs'
import type {BrowserContext} from 'playwright'

const box=await oauthSandbox(true,true,resolve('test-results/mcp-studio-build'))
const browser=await launch()
const call=usingCertificate(box.certificate)
const {projectId,revisionId,unshared,home}=box.designs.A
const base='mcp/projects/'+projectId+'/proposals'
const clientId='folio-local-client'
const redirectUri='http://127.0.0.1:8793/callback'
const json=async<T>(response:Response,status=200):Promise<T>=>{
 assert.equal(response.status,status)
 return await response.json() as T
}
const auth={
 A:{'Cf-Access-Jwt-Assertion':await box.assertion('A')},
 B:{'Cf-Access-Jwt-Assertion':await box.assertion('B')}
}

type Access={access_token:string,scope:string,refresh_token?:string}
let callback:URL|undefined
let loseApplyReply=false
let losePreviewReply=false
const applyMutations:string[]=[]
const errors:string[]=[]
const outside:string[]=[]

async function context(actor:'A'|'B'):Promise<BrowserContext>{
 const ctx=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:860}})
 await ctx.route('**/*',async route=>{
  const url=new URL(route.request().url())
  if(url.origin+url.pathname===redirectUri){
   callback=url
   return route.fulfill({status:200,contentType:'text/plain',body:'Returned to local test client'})
  }
  if(url.origin!==studioOrigin){
   outside.push(url.origin)
   return route.abort()
  }
  const incoming=route.request()
  const headers=new Headers({...incoming.headers(),...auth[actor]})
  headers.delete('accept-encoding')
  const body=incoming.postDataBuffer()
  const response=await call(url.href,{method:incoming.method(),headers,body:body?new Uint8Array(body):undefined})
  if(url.pathname.endsWith('/consent/preview')&&losePreviewReply&&response.ok){
   losePreviewReply=false
   return route.fulfill({status:503,json:{error:{message:'Test interrupted the sharing preview.'}}})
  }
  if(url.pathname.endsWith('/apply')){
   applyMutations.push((route.request().postDataJSON() as {mutationId:string}).mutationId)
   if(loseApplyReply&&response.ok){
    loseApplyReply=false
    return route.fulfill({status:503,json:{error:{message:'Test interrupted the reply. Retry Apply.'}}})
   }
  }
  await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),
   body:Buffer.from(await response.arrayBuffer())})
 })
 ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)))
 return ctx
}

async function begin(){
 const verifier=randomBytes(32).toString('base64url'),state=randomBytes(16).toString('base64url')
 const params=new URLSearchParams({client_id:clientId,redirect_uri:redirectUri,resource,state,response_type:'code',
  scope:'folio:read folio:write offline_access',code_challenge_method:'S256',
  code_challenge:createHash('sha256').update(verifier).digest('base64url')})
 const response=await call(issuer+'/authorize?'+params)
 assert.equal(response.status,303)
 const url=new URL(response.headers.get('location')!)
 assert.equal(url.origin+url.pathname,studioOrigin+'/mcp/consent')
 callback=undefined
 return {url,verifier,state}
}

type Session={csrf:string,agentConnections?:boolean}
async function api<T>(path:string,actor:'A'|'B'='A',status=200,init?:RequestInit){
 return json<T>(await call(studioOrigin+'/api/'+path,{...init,headers:{...auth[actor],...init?.headers}}),status)
}
async function approve(page:Awaited<ReturnType<BrowserContext['newPage']>>,allowProposals:boolean){
 const authorization=await begin()
 await page.goto(authorization.url.href)
 await page.getByRole('heading',{name:'Connect your agent'}).waitFor()
 assert.equal(await page.getByRole('button',{name:'Approve access'}).isDisabled(),true)
 await page.getByLabel('Saved design').selectOption(projectId)
 await page.getByLabel('Share Home',{exact:true}).check()
 await page.getByLabel('Project descriptions',{exact:true}).check()
 if(allowProposals)await page.getByLabel('Allow private proposals').check()
 await page.getByRole('button',{name:'Preview sharing'}).click()
 const preview=page.getByRole('region',{name:'Consent preview'})
 await preview.waitFor()
 assert.match(await preview.innerText(),/1 shared pages · 7 shared placements/)
 assert.doesNotMatch(await preview.innerText(),/PRIVATE_|@example.invalid/)
 assert.equal(await page.getByLabel('Allow continued access after the first token expires').isChecked(),false)
 await page.getByLabel('Share the design title').check()
 assert.equal(await page.getByRole('button',{name:'Approve access'}).isDisabled(),true)
 await page.getByRole('button',{name:'Preview sharing'}).click()
 await preview.getByText('Shared design title: Field notes',{exact:true}).waitFor()
 const asB=await call(studioOrigin+'/api/mcp/consent?request='+authorization.url.searchParams.get('request'),{headers:auth.B})
 assert.equal(asB.status,404)
 await page.getByRole('button',{name:'Approve access'}).click()
 await page.waitForURL(redirectUri+'?*')
 const url=callback
 assert.ok(url)
 assert.equal(url.searchParams.get('state'),authorization.state)
 assert.equal(url.searchParams.get('iss'),issuer)
 const code=url.searchParams.get('code')
 assert.ok(code)
 const access=await json<Access>(await call(issuer+'/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
  body:new URLSearchParams({grant_type:'authorization_code',client_id:clientId,redirect_uri:redirectUri,
   resource,code,code_verifier:authorization.verifier})}))
 assert.equal(access.scope,allowProposals?'folio:read folio:write':'folio:read')
 assert.equal(access.refresh_token,undefined)
 return access
}

try{
 const a=await context('A'),b=await context('B'),page=await a.newPage()
 assert.equal((await call(studioOrigin+'/')).status,401)
 assert.equal((await api<Session>('session')).agentConnections,true)
 const denied=await begin()
 await page.goto(denied.url.href)
 await page.getByLabel('Saved design').selectOption(projectId)
 await page.getByLabel('Share Home',{exact:true}).check()
 await page.getByRole('button',{name:'Preview sharing'}).click()
 await page.getByRole('region',{name:'Consent preview'}).waitFor()
 await page.getByLabel('Share the design title').check()
 losePreviewReply=true
 await page.getByRole('button',{name:'Preview sharing'}).click()
 await page.getByText('Test interrupted the sharing preview.',{exact:true}).waitFor()
 await page.getByRole('button',{name:'Deny',exact:true}).click()
 await page.waitForURL(redirectUri+'?*')
 assert.equal(callback?.searchParams.get('error'),'access_denied')
 assert.deepEqual(await api('mcp/connections'),{connections:[]})

 const read=await approve(page,false)
 const writer=await approve(page,true)
 const client=await connectOAuth(writer.access_token,call)
 let discardId:string, applyId:string
 try{
  const snapshot=await client.callTool({name:'folio_get_design',arguments:{projectId,revisionId}})
  assert.doesNotMatch(JSON.stringify(snapshot.structuredContent),/PRIVATE_|@example.invalid/)
  for(const layout of ['compact','editorial'] as const){
   const result=await client.callTool({name:'folio_submit_proposal',arguments:{
    contractVersion:1,projectId,baseRevisionId:revisionId,mutationId:randomUUID(),selection:home,layout,
    lead:'orchard',details:'none',preserve:['intro']
   }})
   assert.ok(!result.isError,JSON.stringify(result.structuredContent))
   const receipt=proposalReceiptSchema.parse(result.structuredContent)
   if(layout==='compact')discardId=receipt.proposalId
   else applyId=receipt.proposalId
  }
 }finally{await client.close()}

 await page.goto(studioOrigin)
 await page.getByRole('button',{name:'Agent connections',exact:true}).click()
 const connections=page.getByRole('dialog',{name:'Agent connections'})
 const readConnection=connections.getByRole('listitem').filter({hasText:'Read only'})
 await readConnection.getByRole('button',{name:'Revoke access'}).click()
 await connections.getByRole('button',{name:'Confirm revoke'}).click()
 await readConnection.waitFor({state:'hidden'})
 await assert.rejects(connectOAuth(read.access_token,call))
 await connections.getByRole('button',{name:'Close',exact:true}).click()

 const foreign=await b.newPage()
 await foreign.goto(studioOrigin)
 await foreign.getByRole('button',{name:/Civic studies/}).click()
 await foreign.getByRole('button',{name:'Received proposals',exact:true}).click()
 await foreign.getByText('No proposals for this saved version.',{exact:true}).waitFor()
 await api(base,'B',404)
 await api(base+'/'+applyId!,'B',404)
 const otherSession=await api<Session>('session','B')
 await api(base+'/'+applyId!,'B',404,{method:'DELETE',headers:{
  Origin:studioOrigin,'X-Folio-CSRF':otherSession.csrf
 }})
 await api('mcp/projects/'+unshared.projectId+'/proposals/'+applyId!,'A',404)
 const proof={Authorization:'Bearer '+writer.access_token}
 assert.equal((await call(studioOrigin+'/api/'+base,{headers:proof})).status,401)
 assert.equal((await call(studioOrigin+'/api/'+base+'/'+applyId!,{method:'DELETE',headers:{...auth.A,Origin:studioOrigin}})).status,403)

 await page.getByRole('button',{name:/Field notes Saved/}).click()
 const button=page.getByRole('button',{name:'Received proposals',exact:true})
 const inbox=page.getByRole('dialog',{name:'Received proposals'})
 const proposal=page.getByRole('dialog',{name:'Review received proposal'})
 const current=()=>api<{document:unknown,revisionId:string}>('projects/'+projectId)
 const before=await current()
 async function open(receipt:string){
  const {proposals}=await api<{proposals:{proposalId:string}[]}>(base)
  const index=proposals.findIndex(item=>item.proposalId===receipt)
  assert.notEqual(index,-1)
  await inbox.getByRole('button',{name:new RegExp('^Open proposal '+(index+1)+' ')}).click()
  await proposal.getByRole('button',{name:'Phone',exact:true}).waitFor()
 }
 await button.click()
 await open(discardId!)
 await proposal.getByRole('button',{name:'Discard proposal'}).click()
 await inbox.waitFor()
 await inbox.getByRole('button',{name:/^Open proposal/}).waitFor()
 assert.equal((await api<{proposals:unknown[]}>(base)).proposals.length,1)
 assert.deepEqual(await current(),before)

 const opened=await api<{sourceDigest:string}>(base+'/'+applyId!)
 const session=await api<Session>('session')
 await api(base+'/'+applyId!+'/apply','B',404,{
  method:'POST',headers:{Origin:studioOrigin,'X-Folio-CSRF':otherSession.csrf,'Content-Type':'application/json'},
  body:JSON.stringify({baseRevisionId:revisionId,sourceDigest:opened.sourceDigest,mutationId:randomUUID(),protectedIds:[]})
 })
 const protectedTry=await api<{error:{code:string}}>(base+'/'+applyId!+'/apply','A',409,{
  method:'POST',headers:{Origin:studioOrigin,'X-Folio-CSRF':session.csrf,'Content-Type':'application/json'},
  body:JSON.stringify({baseRevisionId:revisionId,sourceDigest:opened.sourceDigest,mutationId:randomUUID(),protectedIds:['orchard']})
 })
 assert.equal(protectedTry.error.code,'protected-proposal')
 assert.deepEqual(await current(),before)
 await open(applyId!)
 const apply=proposal.getByRole('button',{name:'Apply with checkpoint'})
 assert.equal(await apply.isDisabled(),true)
 await proposal.getByRole('button',{name:'Phone',exact:true}).click()
 await proposal.getByRole('button',{name:'Current design',exact:true}).click()
 assert.equal(await apply.isDisabled(),true)
 await proposal.getByRole('button',{name:'Proposed website',exact:true}).click()
 assert.equal(await apply.isEnabled(),true)
 loseApplyReply=true
 await apply.click()
 await proposal.getByRole('alert').getByText('Test interrupted the reply. Retry Apply.').waitFor()
 const accepted=await current()
 assert.notEqual(accepted.revisionId,before.revisionId)
 await apply.click()
 await proposal.waitFor({state:'hidden'})
 assert.equal(applyMutations.length,2)
 assert.equal(applyMutations[0],applyMutations[1])
 assert.deepEqual(await current(),accepted)
 const history=await api<{checkpoints:{name:string,revisionId:string}[]}>('projects/'+projectId+'/revisions')
 assert.equal(history.checkpoints.filter(checkpoint=>checkpoint.name==='Before received proposal'&&checkpoint.revisionId===before.revisionId).length,1)
 await assert.rejects(connectOAuth(writer.access_token,call))
 assert.equal((await api<{proposals:unknown[]}>(base)).proposals.length,0)
 await page.keyboard.press('Control+z')
 await page.getByRole('button',{name:'Save progress'}).click()
 await page.getByRole('status').filter({hasText:'Cloud saved'}).waitFor()
 assert.deepEqual((await current()).document,before.document)
 assert.deepEqual(errors,[])
 assert.deepEqual(outside,[])
 assert.equal(box.outbound(),0)
 console.log('MCP studio passed browser consent, revocation, owner isolation, Discard, protected Apply, lost reply recovery and Undo.')
}finally{
 await browser.close()
 await box.mf.dispose()
}
