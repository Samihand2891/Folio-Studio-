import assert from 'node:assert/strict'
import {sandbox,localWorker} from '../../tools/mcp-local'
import {connectFolio} from '../../tools/mcp-client'
import {authorize,resource} from '../../src/server/services/mcp'
import {saveRevision} from '../../src/server'
import {agentSnapshotSchema} from '../../src/document'

const version='2026-07-28'
const {mf,b,grants:{A,B},outbound}=await sandbox(true)
const db=b.DB
const inventory=async()=>({
  db:await Promise.all(['projects','revisions','receipts','reviews','website_exports','checkpoints'].map(table=>
    db.prepare('SELECT * FROM '+table+' ORDER BY rowid').all().then(r=>r.results))),
  files:(await b.BUCKET.list()).objects.map(o=>[o.key,o.etag])
})
const raw=(token:string,options:{url?:string,version?:string,headers?:Record<string,string>,method?:string,body?:string,name?:string,args?:Record<string,unknown>}={})=>{
  const protocol=options.version??version,method=options.method??'server/discover'
  return fetch(options.url??resource,{
    method:'POST',headers:{authorization:'Bearer '+token,accept:'application/json, text/event-stream',
      'content-type':'application/json','mcp-protocol-version':protocol,'mcp-method':method,...(options.name?{'mcp-name':options.name}:{}),...options.headers},
    body:options.body??JSON.stringify({jsonrpc:'2.0',id:1,method,params:{...(options.name?{name:options.name,arguments:options.args??{}}:{}),_meta:{
      'io.modelcontextprotocol/protocolVersion':protocol,
      'io.modelcontextprotocol/clientInfo':{name:'local-check',version:'1'},
      'io.modelcontextprotocol/clientCapabilities':{}
    }}})
  })
}
const select=(g:typeof A)=>({projectId:g.projectId,revisionId:g.revisionId})
const checkClean=(r:unknown)=>assert.doesNotMatch(JSON.stringify(r),/PRIVATE_|private-contact|folio_local_|sandbox-|example.invalid|body_key|token_hash|secret-marker/)
try{
  const before=await inventory()
  const challenge=await fetch(resource,{headers:{cookie:'folio-local=A'}})
  assert.equal(challenge.status,401)
  assert.match(challenge.headers.get('www-authenticate')!,/resource_metadata=/)
  const metadata=await fetch(new URL('/.well-known/oauth-protected-resource/mcp',resource))
  assert.equal((await metadata.json() as {resource:string}).resource,resource)
  for(const path of ['/','/local','/api/projects','/mcp?token=secret-marker']){
    assert.equal((await raw(A.token,{url:new URL(path,resource).href})).status,404)
  }
  assert.equal((await raw('not-a-grant')).status,401)
  assert.equal((await raw(A.token,{headers:{origin:'https://wrong.example'}})).status,403)
  assert.equal((await mf.dispatchFetch('http://wrong.example/mcp')).status,404)
  assert.equal((await raw(A.token,{headers:{'content-type':'text/plain'}})).status,415)
  assert.equal((await raw(A.token,{body:'{'})).status,400)
  assert.equal((await raw(A.token,{body:' '.repeat(131073)})).status,413)
  assert.equal(await db.prepare('SELECT count(*) as n FROM mcp_read_windows').first('n'),0)
  const unsupported=await raw(A.token,{version:'2200-01-01'})
  assert.equal(unsupported.status,400)
  const versionError=await unsupported.json() as any
  assert.equal(versionError.id,1)
  assert.equal(versionError.error.code,-32022)
  assert.deepEqual(versionError.error.data,{supported:[version],requested:'2200-01-01'})
  for(const requested of ['2025-11-25','secret-marker']){
    const legacy=await raw(A.token,{method:'initialize',version:'2025-11-25',body:JSON.stringify({
      jsonrpc:'2.0',id:'legacy-init',method:'initialize',params:{protocolVersion:requested}
    })})
    assert.equal(legacy.status,400)
    const rejection=await legacy.json() as any
    assert.equal(rejection.id,'legacy-init')
    assert.equal(rejection.error.code,-32022)
    assert.deepEqual(rejection.error.data,{supported:[version],...(requested==='2025-11-25'?{requested}:{})})
    checkClean(rejection)
  }
  for(const headers of [{'mcp-method':'tools/list'},{'mcp-protocol-version':'2200-01-01'},{'mcp-name':'secret-marker'}] as Record<string,string>[]){
    const mismatch=await raw(A.token,{method:'tools/call',name:'folio_whoami',headers})
    assert.equal(mismatch.status,400)
    const data=await mismatch.json() as any
    assert.equal(data.id,1)
    assert.equal(data.error.code,-32020)
    checkClean(data)
  }
  const envelope=async(method:string,name?:string,args?:Record<string,unknown>)=>{
    const response=await raw(A.token,{method,name,args})
    assert.equal(response.status,200)
    const data=await response.json() as any
    checkClean(data)
    assert.equal(data.id,1)
    assert.equal(data.jsonrpc,'2.0')
    assert.equal(data.result.resultType,'complete')
    assert.equal(data.result._meta['io.modelcontextprotocol/serverInfo'].name,'folio-local')
    return data.result
  }
  const catalog=await envelope('tools/list')
  assert.equal(catalog.ttlMs,0)
  assert.equal(catalog.cacheScope,'private')
  assert.equal((await envelope('tools/call','folio_whoami')).structuredContent.capabilities.submit,false)
  const bad=await envelope('tools/call','folio_whoami',{'secret-marker':true})
  assert.equal(bad.isError,true)
  assert.equal(bad.structuredContent.code,'invalid_selection')
  const unknown=await raw(A.token,{method:'folio/secret-marker'})
  assert.equal(unknown.status,404)
  const rejected=await unknown.json() as any
  assert.equal(rejected.error.code,-32601);checkClean(rejected)
  const ok=await raw(A.token)
  assert.equal(ok.status,200)
  assert.equal(ok.headers.get('access-control-allow-origin'),null)
  assert.match(ok.headers.get('cache-control')!,/no-store/)
  const a=await connectFolio(A.token),other=await connectFolio(B.token)
  try{
    assert.deepEqual((await a.discover()).supportedVersions,[version])
    const {tools}=await a.listTools()
    assert.deepEqual(tools.map(t=>t.name).sort(),['folio_get_builder_contract','folio_get_design','folio_list_projects','folio_whoami'])
    for(const tool of tools){
      assert.equal(tool.annotations?.readOnlyHint,true)
      assert.ok(tool.outputSchema);assert.equal(tool.inputSchema.additionalProperties,false)
    }
    const call=async(client:typeof a,name:string,args:Record<string,unknown>={})=>{
      const result=await client.callTool({name,arguments:args})
      checkClean(result)
      return {...result,structuredContent:result.structuredContent as Record<string,unknown>|undefined}
    }
    const read=(args:Record<string,unknown>)=>call(a,'folio_get_design',args)
    for(const [client,g] of [[a,A],[other,B]] as const){
      const projects=await call(client,'folio_list_projects')
      assert.equal((projects.structuredContent!.projects as {title:string}[])[0].title,g===A?'Field notes':'Shared design')
      assert.deepEqual((projects.structuredContent!.projects as {projectId:string}[]).map(p=>p.projectId),[g.projectId])
      assert.deepEqual((await call(client,'folio_whoami')).structuredContent!.scopes,['folio:read'])
      assert.equal((await call(client,'folio_get_builder_contract')).structuredContent!.mode,'read-only')
    }
    const snapshot=agentSnapshotSchema.parse((await read(select(A))).structuredContent)
    assert.equal(snapshot.pages.length,1)
    assert.equal(snapshot.pages[0].nodes.find(n=>n.id==='river')?.body,undefined)
    assert.equal(snapshot.pages[0].nodes.find(n=>n.id==='name')?.protected,true)
    assert.equal(snapshot.pages[0].nodes.find(n=>n.id==='transit')?.title,'Transit Study')
    assert.equal(snapshot.omitted.pages,1)
    for(const arg of [select(B),select({...A,...A.unshared}),{...select(A),pageId:'work'}]){
      assert.equal((await read(arg)).structuredContent!.code,'not_found')
    }
    assert.equal((await read({...select(A),revisionId:B.revisionId})).structuredContent!.code,'stale_revision')
    assert.equal((await call(other,'folio_get_design',select(B))).structuredContent!.code,'too_large')
    const narrowed=await call(other,'folio_get_design',{...select(B),pageId:B.home})
    assert.equal(agentSnapshotSchema.parse(narrowed.structuredContent).pages.length,1)
    for(const failed of [await read({...select(A),workspaceId:'secret-marker'}),await call(a,'folio_whoami',{token:'secret-marker'})]){
      assert.equal(failed.isError,true)
      assert.equal(failed.structuredContent?.code,'invalid_selection')
    }
    for(const name of ['folio_apply','folio_submit_proposal']){
      await assert.rejects(call(a,name),(error:any)=>{checkClean(error.message);return error.code===-32602})
    }
    console.log('SDK discovery, four read schemas, isolated grants, per-placement filtering, safe errors and narrowing passed.')
  }finally{await Promise.all([a.close(),other.close()])}
  const update=(sql:string)=>db.prepare('UPDATE mcp_local_grants SET '+sql+" WHERE subject='A'").run()
  await update("resource='https://other.invalid/mcp'");assert.equal((await raw(A.token)).status,401)
  await update("resource='"+resource+"'")
  for(const action of ['revoke','abort']){
    const abort=new AbortController()
    const bucket=new Proxy(b.BUCKET,{get(target,key){
      if(key!=='get')return Reflect.get(target,key)
      return async(name:string)=>{
        const object=await target.get(name)
        if(action==='abort')abort.abort()
        else await update('revoked=1')
        return object
      }
    }})
    const access=await authorize({...b,BUCKET:bucket},'Bearer '+A.token)
    assert.equal(access.status,200)
    const result=access.reader.design(select(A),abort.signal)
    if(action==='abort')await assert.rejects(result,{code:'cancelled'})
    else {
      await result
      assert.equal(await access.reader.stillAuthorized(),false)
      await update('revoked=0')
    }
  }
  await update("scope='other'");assert.equal((await raw(A.token)).status,403)
  await update("scope='folio:read',revoked=1");assert.equal((await raw(A.token)).status,401)
  assert.equal((await raw(B.token)).status,200)
  await update('revoked=0,expires_at=1');assert.equal((await raw(A.token)).status,401)
  await update('expires_at='+(Date.now()+60000))
  await db.prepare("UPDATE memberships SET active=0 WHERE subject='A'").run()
  assert.equal((await raw(A.token)).status,401)
  await db.prepare("UPDATE memberships SET active=1 WHERE subject='A'").run()
  await db.prepare("UPDATE mcp_read_windows SET minute=?, count=59 WHERE workspace_id=?").bind(Math.floor(Date.now()/60000),A.s.workspaceId).run()
  const limited=await Promise.all([raw(A.token),raw(A.token)])
  assert.deepEqual(limited.map(r=>r.status).sort(),[200,429])
  assert.ok(Number(limited.find(r=>r.status===429)!.headers.get('retry-after'))>0)
  assert.deepEqual(await inventory(),before)
  assert.equal(outbound(),0)
  await saveRevision(b,B.s,B.projectId,{mutationId:crypto.randomUUID(),baseRevisionId:B.revisionId,document:B.doc})
  assert.equal((await raw(B.token)).status,401)
  console.log('Expiry, revocation, suspension, rate race, stale grant, immutable inventories and zero outbound requests passed.')
}finally{await mf.dispose()}

for(const [dev,enabled] of [[false,true],[true,false]]){
  const locked=await localWorker(dev,enabled,0)
  try{
    assert.equal((await locked.mf.dispatchFetch(resource,{headers:{authorization:'Bearer '+A.token}})).status,404)
  }finally{await locked.mf.dispose()}
}
console.log('Production and disabled bundles refuse fixture access.')
