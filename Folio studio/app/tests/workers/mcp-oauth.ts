import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {request as httpsRequest} from 'node:https'
import {checkServerIdentity} from 'node:tls'
import {Client,StreamableHTTPClientTransport} from '@modelcontextprotocol/client'
import {oauthSandbox} from '../../tools/mcp-oauth'
import {issuer,resource,resourceMetadata,studioOrigin} from '../../src/server/services/mcpOAuth'
import {agentSnapshotSchema,type AgentSnapshotGrant} from '../../src/document'
import {closeWorkspace,closureChallenge,digest,removeClosedWorkspace,saveRevision} from '../../src/server'

const version='2026-07-28'
const {mf,b,designs:{A,B},assertion,outbound,certificate}=await oauthSandbox()
const db=b.DB
const clientId='folio-local-client',redirectUri='http://127.0.0.1:8793/callback'
const verifier=randomBytes(32).toString('base64url')
const challenge=createHash('sha256').update(verifier).digest('base64url')
const usingCertificate=(ca:string)=>async (url:string,init:RequestInit={})=>{
  const address=new URL(url)
  assert.ok([issuer,studioOrigin].includes(address.origin))
  const headers=Object.fromEntries(new Headers(init.headers))
  const body=init.body==null?undefined:Buffer.from(await new Response(init.body).arrayBuffer())
  if(body)headers['content-length']=String(body.byteLength)
  return new Promise<Response>((resolve,reject)=>{
    const request=httpsRequest(address,{headers,method:init.method,ca,family:4,signal:init.signal??undefined,
      checkServerIdentity:(_host,cert)=>checkServerIdentity(address.hostname,cert)},reply=>{
      const chunks:Buffer[]=[]
      reply.on('data',chunk=>chunks.push(chunk))
      reply.on('error',reject)
      reply.on('end',()=>resolve(new Response(chunks.length?new Uint8Array(Buffer.concat(chunks)):null,{
        status:reply.statusCode,headers:reply.headers as HeadersInit
      })))
    })
    request.on('error',reject)
    request.setTimeout(10_000,()=>request.destroy(new Error('Local Worker request timed out.')))
    request.end(body)
  })
}
const call=usingCertificate(certificate)
const json=async <T>(response:Awaited<ReturnType<typeof call>>,status=200):Promise<T>=>{
  if(response.status!==status)assert.fail('Expected '+status+' but received '+response.status+' at '+new URL(response.url||issuer).pathname)
  return await response.json() as T
}
type Tokens={access_token:string;refresh_token?:string;expires_in:number;scope:string}
type Consent={preview:string;snapshot:unknown;scopes:string[];capabilities:{offline:boolean}}
const clean=(result:unknown)=>assert.doesNotMatch(JSON.stringify(result),/PRIVATE_|private-contact|folio_at_|folio_local_|sandbox-|example.invalid|body_key|token_hash/)
async function session(actor:'A'|'B'){
  const proof=await assertion(actor)
  const {csrf}=await json<{csrf:string}>(await call(studioOrigin+'/api/session',{headers:{'Cf-Access-Jwt-Assertion':proof}}))
  return {'Cf-Access-Jwt-Assertion':proof,Origin:studioOrigin,'X-Folio-CSRF':csrf,'content-type':'application/json'}
}
async function begin(scope='folio:read',overrides:Record<string,string>={}){
  const params=new URLSearchParams({client_id:clientId,redirect_uri:redirectUri,response_type:'code',
    resource,scope,state:'local-client-state',code_challenge:challenge,code_challenge_method:'S256',...overrides})
  return call(issuer+'/authorize?'+params)
}
async function start(scope?:string){
  const response=await begin(scope)
  assert.equal(response.status,303)
  const url=new URL(response.headers.get('location')!)
  assert.equal(url.origin,studioOrigin)
  assert.equal(url.pathname,'/api/mcp/consent')
  return {url:url.href,request:url.searchParams.get('request')!}
}
const post=(path:string,headers:HeadersInit,payload:unknown)=>call(studioOrigin+'/api/mcp/'+path,{
  method:'POST',headers,body:JSON.stringify(payload)
})
const preview=(request:string,headers:HeadersInit,scopes:string[],design=A,selection:AgentSnapshotGrant=design.grant)=>
  post('consent/preview',headers,{request,projectId:design.projectId,scopes,selection})
const decide=(request:string,headers:HeadersInit,decision:'approve'|'deny',preview?:string)=>
  post('consent/decision',headers,{request,decision,...(preview?{preview}:{})})
function callback(response:Awaited<ReturnType<typeof call>>){
  assert.equal(response.status,303)
  const url=new URL(response.headers.get('location')!)
  assert.equal(url.origin+url.pathname,redirectUri)
  assert.equal(url.searchParams.get('state'),'local-client-state')
  assert.equal(url.searchParams.get('iss'),issuer)
  return url.searchParams
}
const token=(params:Record<string,string>)=>call(issuer+'/token',{
  method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({resource,client_id:clientId,...params})
})
const exchange=(code:string,overrides:Record<string,string>={})=>token({
  grant_type:'authorization_code',code,redirect_uri:redirectUri,code_verifier:verifier,...overrides
})
const refresh=(refreshToken:string,overrides:Record<string,string>={})=>token({grant_type:'refresh_token',refresh_token:refreshToken,...overrides})
async function grant(headers:HeadersInit,requested='folio:read',scopes=['folio:read'],design=A){
  const {request}=await start(requested)
  const view=await json<Consent>(await preview(request,headers,scopes,design))
  const code=callback(await decide(request,headers,'approve',view.preview)).get('code')
  assert.ok(code)
  return code
}
const inventory=async()=>({
  db:await Promise.all(['projects','revisions','receipts','reviews','website_exports','checkpoints'].map(table=>
    db.prepare('SELECT * FROM '+table+' ORDER BY rowid').all().then(result=>result.results))),
  r2:(await b.BUCKET.list()).objects.map(o=>[o.key,o.etag])
})
function raw(access:string,name?:string,args:Record<string,unknown>={},overrides:HeadersInit={}){
  const method=name?'tools/call':'server/discover'
  return call(resource,{method:'POST',headers:{authorization:'Bearer '+access,accept:'application/json, text/event-stream',
    'content-type':'application/json','mcp-protocol-version':version,'mcp-method':method,...(name?{'mcp-name':name}:{}),...overrides},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params:{...(name?{name,arguments:args}:{}),_meta:{
      'io.modelcontextprotocol/protocolVersion':version,'io.modelcontextprotocol/clientInfo':{name:'local-check',version:'1'},
      'io.modelcontextprotocol/clientCapabilities':{}
    }}})})
}
const checkGrantError=async(response:Awaited<ReturnType<typeof call>>,error='invalid_grant')=>{
  assert.deepEqual(await json(response,400),{error})
}
const selected=(design=A)=>({projectId:design.projectId,revisionId:design.revisionId})
type Connection={id:string;clientName:string;projectId:string;lastUsedAt:number|null;offline:boolean;scopes:string[]}
const list=(headers:HeadersInit)=>call(studioOrigin+'/api/mcp/connections',{headers}).then(r=>json<{connections:Connection[]}>(r))
const revoke=(id:string,headers:HeadersInit)=>call(studioOrigin+'/api/mcp/connections/'+id,{method:'DELETE',headers})
try{
  const before=await inventory()
  const anonymous=await call(resource,{headers:{cookie:'folio-local=A'}})
  assert.equal(anonymous.status,401)
  assert.match(anonymous.headers.get('www-authenticate')!,new RegExp('resource_metadata="[^"]+/mcp"'))
  const prm=await json<{resource:string;authorization_servers:string[];scopes_supported:string[]}>(await call(resourceMetadata))
  assert.equal(prm.resource,resource)
  assert.deepEqual(prm.authorization_servers,[issuer])
  assert.deepEqual(prm.scopes_supported,['folio:read','folio:write'])
  const as=await json<Record<string,unknown>>(await call(issuer+'/.well-known/oauth-authorization-server'))
  assert.equal(as.issuer,issuer)
  assert.equal(as.authorization_endpoint,issuer+'/authorize')
  assert.equal(as.token_endpoint,issuer+'/token')
  assert.equal(as.authorization_response_iss_parameter_supported,true)
  assert.deepEqual(as.code_challenge_methods_supported,['S256'])
  assert.equal('registration_endpoint' in as,false)
  assert.equal('client_id_metadata_document_supported' in as,false)
  for(const path of ['/','/local','/api/projects','/api/session','/register','/mcp?token=synthetic']){
    assert.equal((await call(issuer+path)).status,404)
  }
  for(const path of ['/mcp','/token','/authorize','/.well-known/oauth-authorization-server']){
    assert.equal((await call(studioOrigin+path)).status,404)
  }
  assert.equal((await call(issuer+'/token',{method:'POST',headers:{Origin:studioOrigin}})).status,403)
  const invalidClients:Record<string,string>[]=[
    {redirect_uri:redirectUri+'/'},{redirect_uri:redirectUri+'?x=1'},
    {redirect_uri:redirectUri.replace(':8793',':8794')},
    {client_id:issuer+'/arbitrary-metadata'},{client_id:'folio-local-secondary'}
  ]
  for(const bad of invalidClients){
    const denied=await begin('folio:read',bad)
    assert.equal(denied.status,400)
    assert.equal(denied.headers.get('location'),null)
  }
  assert.equal(callback(await begin('folio:read',{code_challenge_method:'plain'})).get('error'),'invalid_request')
  assert.equal(callback(await begin('folio:export')).get('error'),'invalid_scope')
  assert.equal(callback(await begin('folio:read',{resource:studioOrigin+'/mcp'})).get('error'),'invalid_target')

  const owner=await session('A'),other=await session('B')
  assert.equal((await call(resource,{headers:{Host:'untrusted.invalid:8792'}})).status,404)
  assert.equal((await call(resource+'?access_token=fixture')).status,404)
  assert.equal((await raw('folio_local_'+'0'.repeat(64))).status,401)
  const competing=await start()
  const pendingRow=(request:string)=>digest(request).then(hash=>db.prepare(`SELECT workspace_id,subject,issuer,preview_hash,
    project_id,revision_id,selection,approved_scope FROM mcp_oauth_requests WHERE hash=?`).bind(hash).first())
  const owners=[[owner,A],[other,B]] as const
  const claimers=await Promise.all(owners.map(([headers,design])=>preview(competing.request,headers,['folio:read'],design)))
  const winner=claimers.findIndex(r=>r.status===200)
  assert.notEqual(winner,-1)
  const loser=1-winner
  assert.ok([404,409].includes(claimers[loser].status))
  const winningView=await json<Consent>(claimers[winner])
  assert.equal((await pendingRow(competing.request))?.workspace_id,owners[winner][1].s.workspaceId)
  assert.equal(callback(await decide(competing.request,owners[winner][0],'deny',winningView.preview)).get('error'),'access_denied')
  const {request,url}=await start('folio:read offline_access')
  assert.equal((await call(url,{headers:{cookie:'folio-local=A'}})).status,401)
  assert.equal((await call(url,{headers:{'Cf-Access-Jwt-Assertion':await assertion('A',true)}})).status,401)
  assert.equal((await call(url,{headers:{'Cf-Access-Jwt-Assertion':owner['Cf-Access-Jwt-Assertion']+'invalid'}})).status,401)
  const metadata=await json<{workspaceId:string;requestedScopes:string[]}>(await call(url,{headers:owner}))
  assert.equal(metadata.workspaceId,A.s.workspaceId)
  assert.deepEqual(metadata.requestedScopes,['folio:read','offline_access'])
  assert.equal((await preview(request,owner,['folio:read'],B)).status,404)
  assert.equal((await preview(request,owner,['folio:read','folio:write'])).status,400)
  const poisoned=structuredClone(A.grant)
  poisoned.pages[0].placementIds.push('linked')
  assert.equal((await preview(request,owner,['folio:read'],A,poisoned)).status,422)
  const overFields=structuredClone(A.grant)
  overFields.pages[0].fields=['title']
  overFields.pages[0].placementFields=[{nodeId:'name',fields:['text']}]
  assert.equal((await preview(request,owner,['folio:read'],A,overFields)).status,422)
  assert.equal((await preview(request,{...owner,'X-Folio-CSRF':'wrong'},['folio:read'])).status,403)
  assert.equal((await preview(request,{...owner,Origin:issuer},['folio:read'])).status,403)
  const {preview:approved,snapshot,scopes,capabilities}=await json<Consent>(await preview(request,owner,['folio:read']))
  assert.deepEqual(scopes,['folio:read'])
  assert.equal(capabilities.offline,false)
  clean(snapshot)
  const bound=await pendingRow(request)
  assert.deepEqual(JSON.parse(String(bound?.selection)),A.grant)
  assert.equal(bound?.approved_scope,'folio:read')
  assert.equal((await call(url,{headers:other})).status,404)
  assert.equal((await decide(request,other,'approve',approved)).status,404)
  assert.equal((await decide(request,other,'deny',approved)).status,404)
  assert.equal((await preview(request,other,['folio:read'],B)).status,404)
  assert.equal((await decide(request,owner,'approve',randomBytes(32).toString('base64url'))).status,409)
  assert.equal((await post('consent/decision',owner,{request,decision:'approve',preview:approved,scopes:['folio:write']})).status,422)
  assert.deepEqual(await pendingRow(request),bound)
  assert.deepEqual((await list(owner)).connections,[])
  const code=callback(await decide(request,owner,'approve',approved)).get('code')!
  assert.ok(code)
  assert.equal((await decide(request,owner,'approve',approved)).status,404)
  await checkGrantError(await exchange(code,{code_verifier:randomBytes(32).toString('base64url')}))
  await checkGrantError(await exchange(code,{redirect_uri:redirectUri+'/'}))
  await checkGrantError(await exchange(code,{client_id:'folio-local-secondary',redirect_uri:'https://localhost:8793/secondary'}))
  await checkGrantError(await exchange(code,{resource:studioOrigin+'/mcp'}),'invalid_target')
  await checkGrantError(await exchange(code,{scope:'offline_access'}))
  const racing=await Promise.all([exchange(code),exchange(code)])
  assert.deepEqual(racing.map(r=>r.status).sort(),[200,400])
  const losing=racing.find(r=>r.status===400)!
  await checkGrantError(losing)
  const read=await json<Tokens>(racing.find(r=>r.status===200)!)
  assert.equal(read.scope,'folio:read')
  assert.equal(read.refresh_token,undefined)
  assert.ok(read.expires_in>0&&read.expires_in<=900)

  const transport=new StreamableHTTPClientTransport(new URL(resource),{
    requestInit:{headers:{authorization:'Bearer '+read.access_token}},
    fetch:async (input,init)=>call(String(input),init)
  })
  const sdk=new Client({name:'folio-oauth-check',version:'1'},{versionNegotiation:{mode:{pin:version}},logger:{}})
  await sdk.connect(transport)
  try{
    assert.deepEqual((await sdk.discover()).supportedVersions,[version])
    assert.deepEqual((await sdk.listTools()).tools.map(tool=>tool.name).sort(),
      ['folio_get_builder_contract','folio_get_design','folio_list_projects','folio_whoami'])
    const tool=async (name:string,args:Record<string,unknown>={})=>{
      const result=await sdk.callTool({name,arguments:args})
      clean(result)
      return result.structuredContent as Record<string,unknown>|undefined
    }
    const projects=(await tool('folio_list_projects'))?.projects as {projectId:string;title:string}[]
    assert.deepEqual(projects.map(({projectId,title})=>({projectId,title})),[{projectId:A.projectId,title:'Field notes'}])
    assert.deepEqual(agentSnapshotSchema.parse(await tool('folio_get_design',selected())),snapshot)
    for(const selection of [selected(B),{...selected(),pageId:'work'},{...selected(),projectId:A.unshared.projectId}]){
      assert.equal((await tool('folio_get_design',selection))?.code,'not_found')
    }
    assert.equal((await tool('folio_get_design',{...selected(),fields:['destinations']}))?.code,'invalid_selection')
    const blocked=await raw(read.access_token,'folio_submit_proposal',{})
    assert.equal(blocked.status,403)
    assert.match(blocked.headers.get('www-authenticate')!,/insufficient_scope/)
  }finally{await sdk.close()}
  const own=(await list(owner)).connections
  assert.equal(own.length,1)
  assert.equal(own[0].projectId,A.projectId)
  assert.ok(own[0].lastUsedAt)
  assert.deepEqual(own[0].scopes,['folio:read'])
  assert.deepEqual((await list(other)).connections,[])
  assert.equal((await revoke(own[0].id,other)).status,404)
  assert.equal((await raw(read.access_token)).status,200)
  assert.equal((await revoke(own[0].id,owner)).status,204)
  assert.equal((await raw(read.access_token)).status,401)

  const reversibleCode=await grant(owner)
  await db.prepare(`CREATE TRIGGER fail_test_token_insert BEFORE INSERT ON mcp_oauth_tokens BEGIN
    SELECT RAISE(ABORT,'fixture token write interrupted'); END`).run()
  try{
    assert.deepEqual(await json(await exchange(reversibleCode),503),{error:'temporarily_unavailable'})
  }finally{await db.prepare('DROP TRIGGER fail_test_token_insert').run()}
  assert.equal((await exchange(reversibleCode)).status,200)
  assert.equal((await revoke((await list(owner)).connections[0].id,owner)).status,204)

  const denied=await start()
  assert.equal((await preview(denied.request,owner,['folio:read','offline_access'])).status,400)
  const rejection=callback(await decide(denied.request,owner,'deny'))
  assert.equal(rejection.get('error'),'access_denied')
  assert.equal(rejection.has('code'),false)
  assert.equal((await decide(denied.request,owner,'deny')).status,404)

  const offlineText='folio:read offline_access'
  const offlineCode=await grant(owner,offlineText,offlineText.split(' '))
  const initial=await json<Tokens>(await exchange(offlineCode,{scope:'offline_access'}))
  assert.ok(initial.refresh_token)
  await checkGrantError(await refresh(initial.refresh_token,{client_id:'folio-local-secondary'}))
  await checkGrantError(await refresh(initial.refresh_token,{resource:studioOrigin+'/mcp'}),'invalid_target')
  const rotated=await json<Tokens>(await refresh(initial.refresh_token,{scope:'offline_access'}))
  assert.ok(rotated.refresh_token)
  assert.notEqual(initial.refresh_token,rotated.refresh_token)
  assert.equal((await raw(rotated.access_token)).status,200)
  await checkGrantError(await refresh(initial.refresh_token))
  assert.equal((await raw(initial.access_token)).status,401)
  assert.equal((await raw(rotated.access_token)).status,401)
  await checkGrantError(await refresh(rotated.refresh_token))

  const pendingExpiry=await start()
  const timedView=await json<Consent>(await preview(pendingExpiry.request,owner,['folio:read']))
  await db.prepare('UPDATE mcp_oauth_requests SET expires_at=0 WHERE hash=?').bind(await digest(pendingExpiry.request)).run()
  assert.equal((await decide(pendingExpiry.request,owner,'approve',timedView.preview)).status,404)

  const raceFamily=await json<Tokens>(await exchange(await grant(owner,offlineText,offlineText.split(' '))))
  const racingRefresh=await Promise.all([refresh(raceFamily.refresh_token!),refresh(raceFamily.refresh_token!)])
  assert.deepEqual(racingRefresh.map(r=>r.status).sort(),[200,400])
  const successor=await json<Tokens>(racingRefresh.find(r=>r.status===200)!)
  await checkGrantError(racingRefresh.find(r=>r.status===400)!)
  assert.equal((await raw(successor.access_token)).status,401)
  await checkGrantError(await refresh(successor.refresh_token!))

  const active=await json<Tokens>(await exchange(await grant(owner)))
  const activeConnection=(await list(owner)).connections[0]
  const abandoned=[]
  for(let i=0;i<23;i++)abandoned.push(await grant(owner,offlineText,offlineText.split(' ')))
  const capacity=await start(),capacityView=await json<Consent>(await preview(capacity.request,owner,['folio:read']))
  assert.equal((await decide(capacity.request,owner,'approve',capacityView.preview)).status,409)
  const abandonedHash=await digest(abandoned[0])
  const abandonedRow=await db.prepare(`SELECT c.code_expires_at,g.expires_at FROM mcp_oauth_connections c
    JOIN mcp_local_grants g ON g.token_hash=c.id WHERE c.code_hash=?`).bind(abandonedHash)
    .first<{code_expires_at:number;expires_at:number}>()
  assert.ok(abandonedRow)
  assert.equal(abandonedRow.code_expires_at,abandonedRow.expires_at)
  await db.prepare('UPDATE mcp_oauth_connections SET code_expires_at=0 WHERE code_hash=?').bind(abandonedHash).run()
  await checkGrantError(await exchange(abandoned[0]))
  const replacementCode=callback(await decide(capacity.request,owner,'approve',capacityView.preview)).get('code')!
  assert.equal(await db.prepare('SELECT id FROM mcp_oauth_connections WHERE code_hash=?').bind(abandonedHash).first(),null)
  assert.equal((await raw(active.access_token)).status,200)
  assert.ok((await list(owner)).connections.some(c=>c.id===activeConnection.id))

  const expiredAccess=await json<Tokens>(await exchange(replacementCode))
  const accessHash=await digest(expiredAccess.access_token)
  await db.prepare('UPDATE mcp_oauth_tokens SET expires_at=0 WHERE hash=?').bind(accessHash).run()
  assert.equal((await raw(expiredAccess.access_token)).status,401)

  const writer=await json<Tokens>(await exchange(await grant(other,'folio:read folio:write offline_access',
    ['folio:read','folio:write','offline_access'],B)))
  const write={projectId:B.projectId,baseRevisionId:B.revisionId,contractVersion:1,mutationId:crypto.randomUUID(),
    selection:B.home,layout:'compact',details:'none',preserve:['intro']}
  const submit=await json<{result:{structuredContent:{proposalId:string}}}>(await raw(writer.access_token,'folio_submit_proposal',write))
  clean(submit)
  const proposalId=submit.result.structuredContent.proposalId
  assert.ok(proposalId)
  const writerRotated=await json<Tokens>(await refresh(writer.refresh_token!))
  const retrieve=await json<{result:{structuredContent:{proposalId:string}}}>(
    await raw(writerRotated.access_token,'folio_get_proposal',{proposalId}))
  assert.equal(retrieve.result.structuredContent.proposalId,proposalId)
  const disabledCode=await grant(other,'folio:read',['folio:read'],B)
  await db.prepare('UPDATE memberships SET active=0 WHERE workspace_id=?').bind(B.s.workspaceId).run()
  assert.equal((await raw(writerRotated.access_token)).status,401)
  await checkGrantError(await refresh(writerRotated.refresh_token!))
  await checkGrantError(await exchange(disabledCode))
  assert.equal((await call(studioOrigin+'/api/mcp/connections',{headers:other})).status,403)
  assert.equal(await db.prepare('SELECT id FROM mcp_local_proposals WHERE id=?').bind(proposalId).first(),null)
  await db.prepare('UPDATE memberships SET active=1 WHERE workspace_id=?').bind(B.s.workspaceId).run()
  await checkGrantError(await refresh(writerRotated.refresh_token!))
  const closing=await json<Tokens>(await exchange(await grant(other,offlineText,offlineText.split(' '),B)))
  const closure=await closureChallenge(b,{...B.s,proofDigest:'fixture-challenge'})
  const closed=await closeWorkspace(b,{...B.s,proofDigest:'fixture-reauthenticated',authenticatedAt:Date.now()},
    {challengeId:closure.challengeId,confirm:'CLOSE WORKSPACE'})
  assert.equal((await raw(closing.access_token)).status,401)
  await checkGrantError(await refresh(closing.refresh_token!))
  assert.equal((await raw(active.access_token)).status,200)
  assert.deepEqual(await inventory(),before)

  const stale=await start()
  const staleView=await json<Consent>(await preview(stale.request,owner,['folio:read']))
  const edited=structuredClone(A.doc)
  edited.nodes.name.text='An updated synthetic heading'
  await saveRevision(b,A.s,A.projectId,{document:edited,baseRevisionId:A.revisionId,mutationId:crypto.randomUUID()})
  assert.equal((await raw(active.access_token)).status,401)
  assert.equal((await decide(stale.request,owner,'approve',staleView.preview)).status,409)
  assert.equal((await removeClosedWorkspace(b,B.s.workspaceId,closed.removeAfter+1)).removed,true)
  assert.equal(outbound(),0)
}finally{await mf.dispose()}

for(const [dev,enabled] of [[false,true],[true,false]] as const){
  const disabled=await oauthSandbox(dev,enabled)
  try{
    const probe=usingCertificate(disabled.certificate)
    assert.equal((await probe(resourceMetadata)).status,404)
    assert.equal((await probe(issuer+'/token',{method:'POST'})).status,404)
    assert.equal((await probe(studioOrigin+'/api/session',{headers:{'Cf-Access-Jwt-Assertion':await disabled.assertion('A')}})).status,404)
  }finally{await disabled.mf.dispose()}
}
console.log('MCP OAuth local Workers: metadata, consent, code and refresh races, SDK tools, expiry, capacity, suspension, closure and disabled guards passed.')
