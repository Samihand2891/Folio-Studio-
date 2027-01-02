import {request as httpsRequest} from 'node:https'
import {checkServerIdentity} from 'node:tls'
import {build} from 'esbuild'
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import {exportJWK,generateKeyPair,SignJWT} from 'jose'
import {execFile} from 'node:child_process'
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {promisify} from 'node:util'
import {prepare,seedDesign} from './mcp-local'
import {prepareOAuth} from '../src/server/storage/mcpOAuth'
import {prepareProposals} from '../src/server/storage/mcpProposals'
import {issuer,studioOrigin} from '../src/server/services/mcpOAuth'
import type {Bindings} from '../src/server/services/session'

export async function certificate(){
  const folder=await mkdtemp(join(tmpdir(),'folio-oauth-'))
  try{
    await promisify(execFile)('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1',
      '-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1','-keyout','key.pem','-out','cert.pem'],{cwd:folder})
    const [httpsKey,httpsCert]=await Promise.all(['key.pem','cert.pem'].map(name=>readFile(join(folder,name),'utf8')))
    return {httpsKey,httpsCert}
  }finally{await rm(folder,{recursive:true,force:true})}
}

export async function oauthSandbox(dev=true,enabled=true,studioBuild?:string){
  const authority='https://folio-local-oauth.cloudflareaccess.com'
  const audience='folio-local-oauth-studio'
  const keys=await generateKeyPair('RS256')
  const publicKey={...await exportJWK(keys.publicKey),kid:'folio-fixture',alg:'RS256'}
  const entries:{entry:string;name:string;origin:string;extra:Record<string,string>}[]=[
    {entry:'oauthWorker.ts',name:'resource',origin:issuer,extra:{}},
    {entry:'oauthStudioWorker.ts',name:'studio',origin:studioOrigin,extra:{
      STUDIO_ORIGIN:studioOrigin,ACCESS_ISSUER:authority,ACCESS_AUDIENCE:audience,
      MCP_FIXTURE_PUBLIC_KEY:JSON.stringify(publicKey)}}
  ]
  let outbound=0
  const workers=await Promise.all(entries.map(async ({entry,name,origin,extra})=>{
    const common={name,routes:[origin+'/*'],modules:true as const,
      compatibilityDate:'2026-06-01',compatibilityFlags:['nodejs_compat','enable_request_signal'],
      d1Databases:{DB:'folio-oauth-fixture'},r2Buckets:{BUCKET:'folio-oauth-fixture'},
      bindings:{LOCAL_FIXTURES:'on',MCP_OAUTH_LOCAL:enabled?'on':'off',MCP_OAUTH_BROWSER:studioBuild?'on':'off',...extra},
      outboundService:async()=>{outbound++;return new Response(null,{status:403})}}
    if(name==='studio'&&studioBuild){
      const modulesRoot=join(studioBuild,'server')
      const chunks=(await readdir(modulesRoot,{recursive:true})).filter(path=>path!=='entry.mjs'&&path.endsWith('.mjs'))
      const modules=['entry.mjs',...chunks].map(path=>({type:'ESModule' as const,path:join(modulesRoot,path)}))
      return {...common,modulesRoot,modules,assets:{directory:join(studioBuild,'client'),binding:'ASSETS'},
        images:{binding:'IMAGES'},kvNamespaces:{SESSION:'folio-studio-fixture'}}
    }
    const bundle=await build({entryPoints:['src/server/mcp/'+entry],bundle:true,write:false,format:'esm',
      platform:'browser',conditions:['workerd','worker'],target:'es2022',define:{'import.meta.env.DEV':String(dev)},external:['node:*']})
    return {...common,script:bundle.outputFiles[0].text}
  }))
  const tls=await certificate()
  const mf=new Miniflare(convertV4MiniflareOptions({cf:false,logRequests:false,
    host:'127.0.0.1',port:Number(new URL(issuer).port),https:true,...tls,workers}))
  try{
    await mf.ready
    const b={DB:await mf.getD1Database('DB','resource'),BUCKET:await mf.getR2Bucket('BUCKET','resource')} as unknown as Bindings
    await prepare(b.DB,false)
    await prepareProposals(b.DB)
    await prepareOAuth(b.DB)
    const A=await seedDesign(b,'A',false,true,authority),B=await seedDesign(b,'B',false,false,authority)
    const assertion=(actor:'A'|'B',expired=false)=>new SignJWT({
      email:actor.toLowerCase()+'@example.invalid',type:'app'
    }).setProtectedHeader({alg:'RS256',kid:publicKey.kid}).setIssuer(authority).setAudience(audience)
      .setSubject(actor).setIssuedAt().setExpirationTime(expired?'1 second ago':'10 minutes').sign(keys.privateKey)
    return {mf,b,designs:{A,B},assertion,outbound:()=>outbound,certificate:tls.httpsCert}
  }catch(error){await mf.dispose();throw error}
}

export const usingCertificate=(ca:string)=>async (url:string,init:RequestInit={})=>{
  const address=new URL(url)
  if(![issuer,studioOrigin].includes(address.origin)||address.username||address.password||address.hash)
    throw new Error('Invalid local OAuth origin.')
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
