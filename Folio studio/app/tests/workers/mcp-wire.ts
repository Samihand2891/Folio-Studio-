import assert from 'node:assert/strict'
import {chmod, mkdtemp, rm, symlink, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {connectFolio, readFixtureFile, reportClientError, runClient} from '../../tools/mcp-client'

// Exercise the real SDK and CLI. The only replaced boundary is the HTTP peer.
// Record first, assert afterwards so connection error handling cannot hide a bad request.
const version='2026-07-28', token='folio_local_'+'f'.repeat(64)
const directory=await mkdtemp(join(tmpdir(),'folio-wire-'))
try{
  const file=join(directory,'fixture')
  await assert.rejects(readFixtureFile(file),/unavailable/)
  await writeFile(file,token+'\n',{mode:0o600})
  assert.ok(await readFixtureFile(file)===token)
  await symlink(file,file+'.link')
  await assert.rejects(readFixtureFile(file+'.link'),/unavailable/)
  await chmod(file,0o644)
  await assert.rejects(readFixtureFile(file),/unavailable/)
  await chmod(file,0o600)
  await writeFile(file,' '.repeat(4097))
  await assert.rejects(readFixtureFile(file),/unavailable/)
}finally{await rm(directory,{recursive:true,force:true})}

const tool={name:'folio_whoami',inputSchema:{type:'object'},outputSchema:{
  type:'object',properties:{alias:{type:'string'}},required:['alias'],additionalProperties:false
}}
const original={fetch:globalThis.fetch,log:console.log,error:console.error,exit:process.exitCode}
const discover={supportedVersions:[version],serverInfo:{name:'fixture',version:'1.0.0'},capabilities:{tools:{}}}
const valid={content:[{type:'text',text:'Reader'}],structuredContent:{alias:'Reader'}}
const methods=['server/discover','tools/list','tools/call']
const discoveryFailures=['denied','redirect','unsupported','older','noTools']
const cases=['json','sse','paged',...discoveryFailures,'reflectedToken','tokenArgument','rateLimit','badRpc','ambiguous','mismatch','missing','duplicate','noSchema',
  'wrongShape','textOnly','toolError','nestedError','invalidToken','abort','timeout','fetchTimeout'] as const
for(const mode of cases){
  const seen:{req:Request,rpc:any}[]=[]
  let stdout='',stderr='',aborted=false
  const pending=Promise.withResolvers<void>()
  try{
    console.log=value=>{stdout+=value}
    console.error=value=>{stderr+=value}
    globalThis.fetch=async(input,init)=>{
      const req=new Request(input,init)
      const rpc=await req.json() as any
      seen.push({req,rpc})
      const envelope={jsonrpc:'2.0',id:rpc.id}
      if(mode==='denied')return new Response('secret-marker',{status:401})
      if(mode==='redirect')return Response.redirect('https://example.invalid/secret-marker')
      if(mode==='unsupported')return Response.json({...envelope,error:{code:-32022,message:'secret-marker',
        data:{supported:['2025-11-25'],requested:version}}},{status:400})
      let result:unknown
      if(rpc.method==='server/discover'){
        result=mode==='older'?{...discover,supportedVersions:['2025-11-25']}:
          mode==='noTools'?{...discover,capabilities:{}}:discover
      }
      else if(rpc.method==='tools/list'){
        const tools=mode==='missing'?[]:mode==='duplicate'?[tool,tool]:mode==='noSchema'?[{...tool,outputSchema:undefined}]:[tool]
        result={ttlMs:0,cacheScope:'private',...(mode==='paged'&&!rpc.params.cursor?{tools:[],nextCursor:'second'}:{tools})}
      }else if(mode==='rateLimit'){
        return new Response('secret-marker',{status:429,headers:{'Retry-After':'40'}})
      }else if(mode==='mismatch'){
        return Response.json({...envelope,error:{code:-32020,message:'secret-marker'}},{status:400})
      }else if(mode==='abort'||mode==='timeout'||mode==='fetchTimeout'){
        pending.resolve()
        await new Promise<void>(resolve=>req.signal.addEventListener('abort',()=>resolve(),{once:true}))
        aborted=true
        throw req.signal.reason
      }else{
        result=mode==='reflectedToken'?{...valid,structuredContent:{alias:token}}:
          mode==='nestedError'?{isError:true,content:[],structuredContent:{error:{code:'rate_limited',message:'secret-marker'}}}:
          mode==='wrongShape'?{...valid,structuredContent:{alias:123}}:
          mode==='textOnly'?{content:[{type:'text',text:JSON.stringify(valid.structuredContent)}]}:
          mode==='toolError'?{isError:true,content:[{type:'text',text:'secret-marker'}],structuredContent:{code:'secret_marker'}}:valid
      }
      const response={...envelope,result:{resultType:'complete',_meta:{'io.modelcontextprotocol/serverInfo':discover.serverInfo},...result as object}}
      if(rpc.method==='tools/call'&&mode==='badRpc')return Response.json({...response,jsonrpc:'1.0'})
      if(rpc.method==='tools/call'&&mode==='ambiguous')return Response.json({...response,error:{code:-32602,message:'secret-marker'}})
      return mode==='sse'?new Response('event: message\ndata: '+JSON.stringify(response)+'\n\n',{headers:{'content-type':'text/event-stream'}}):
        Response.json(response)
    }
    if(mode==='abort'||mode==='timeout'||mode==='fetchTimeout'){
      const client=await connectFolio(token)
      try{
        const [definition]=(await client.listTools()).tools
        const cancel=new AbortController()
        const start=performance.now()
        const call=client.callTool({name:tool.name,arguments:{}},{toolDefinition:definition,signal:cancel.signal,timeout:mode==='timeout'?40:mode==='fetchTimeout'?15000:1000})
        const rejected=assert.rejects(call)
        await pending.promise
        if(mode==='abort')cancel.abort()
        await rejected
        assert.ok(aborted,mode)
        if(mode==='fetchTimeout')assert.ok(performance.now()-start>=9800&&performance.now()-start<14500)
      }finally{await client.close()}
    }else{
      const args=mode==='tokenArgument'?['design',crypto.randomUUID(),crypto.randomUUID(),token]:
        [mode==='noTools'?'tools':'whoami']
      await runClient(args,async()=>mode==='invalidToken'?'secret-marker':token).catch(reportClientError)
      if(['json','sse','paged'].includes(mode)){
        assert.equal(stderr,'',mode)
        assert.deepEqual(JSON.parse(stdout),valid.structuredContent)
      }else{
        assert.equal(stdout,'',mode)
        assert.equal(process.exitCode,1,mode)
        assert.ok(stderr,mode)
        if(mode==='tokenArgument')assert.match(stderr,/cannot be a tool argument/)
        if(mode==='rateLimit')assert.match(stderr,/limit reached/)
        if(mode==='noTools')assert.match(stderr,/advertise MCP tools/)
        if(mode==='older')assert.match(stderr,/2026-07-28/)
        if(mode==='nestedError')assert.match(stderr,/rate_limited.*Wait before retrying/)
        assert.doesNotMatch(stderr,/secret[-_]marker|folio_local_|example.invalid/)
      }
    }
    const expected=mode==='invalidToken'?[]:discoveryFailures.includes(mode)?methods.slice(0,1):
      ['missing','duplicate','noSchema','tokenArgument'].includes(mode)?methods.slice(0,2):
      mode==='paged'?[methods[0],methods[1],methods[1],methods[2]]:methods
    assert.deepEqual(seen.map(({rpc})=>rpc.method),expected,mode)
    if(mode==='paged')assert.equal(seen[2].rpc.params.cursor,'second')
    for(const {req,rpc} of seen){
      assert.equal(req.url,'http://127.0.0.1:8791/mcp')
      assert.equal(req.method,'POST')
      assert.equal(req.redirect,'error')
      assert.equal(req.credentials,'omit')
      const header=(key:string)=>req.headers.get(key)
      assert.equal(header('cookie'),null)
      assert.equal(header('mcp-session-id'),null)
      assert.ok(header('authorization')==='Bearer '+token)
      assert.ok(!JSON.stringify(rpc).includes(token))
      req.headers.forEach((value,key)=>{if(key!=='authorization')assert.ok(!value.includes(token))})
      assert.equal(header('content-type'),'application/json')
      assert.match(header('accept')!,/application\/json/)
      assert.match(header('accept')!,/text\/event-stream/)
      assert.equal(rpc.jsonrpc,'2.0')
      assert.ok(['string','number'].includes(typeof rpc.id))
      assert.equal(header('mcp-method'),rpc.method)
      assert.equal(header('mcp-name'),rpc.method==='tools/call'?tool.name:null)
      if(rpc.method==='tools/call')assert.equal(rpc.params.name,tool.name)
      const meta=rpc.params._meta
      assert.equal(header('mcp-protocol-version'),version)
      assert.equal(meta['io.modelcontextprotocol/protocolVersion'],version)
      assert.deepEqual(meta['io.modelcontextprotocol/clientInfo'],{name:'folio-local-client',version:'1.0.0'})
      assert.deepEqual(meta['io.modelcontextprotocol/clientCapabilities'],{})
    }
  }finally{
    globalThis.fetch=original.fetch
    console.log=original.log
    console.error=original.error
    process.exitCode=original.exit
  }
}
console.log('MCP SDK wire checks passed:', cases.join(', '))
