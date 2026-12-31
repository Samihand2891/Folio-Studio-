import {createMcpHandler} from '@modelcontextprotocol/server'
import {ApiError,readJson} from '../http'
import {authorize,proposalsEnabled,resource,type LocalBindings} from '../services/mcp'
import {folioServerInfo,folioTools,invalidProposalArguments,toolError} from './tools'

const origin=new URL(resource).origin
const metadata=origin+'/.well-known/oauth-protected-resource/mcp'
export const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
export function deny(status:number,extra:Record<string,string>={}){
  return new Response(null,{status,headers:{...headers,...extra}})
}
const challenge=()=>deny(401,{'WWW-Authenticate':'Bearer resource_metadata="'+metadata+'", scope="folio:read"'})
const errorResult=(result:ReturnType<typeof toolError>)=>({
  ...result,resultType:'complete',_meta:{'io.modelcontextprotocol/serverInfo':folioServerInfo}
})

// This entry is bundled only by the isolated local harness. It is deliberately
// absent from the Astro route table and from the deployable studio Worker.
export async function serve(request:Request,b:LocalBindings,dev:boolean){
  const url=new URL(request.url)
  if(!dev||b.LOCAL_FIXTURES!=='on'||b.MCP_ENABLED!=='on'||b.STUDIO_ORIGIN||url.origin!==origin||
      request.headers.get('host')!==url.host||url.search||url.hash)return deny(404)
  const from=request.headers.get('origin')
  if(from!==null&&from!==origin)return deny(403)
  if(url.href===metadata&&request.method==='GET'){
    return Response.json({resource,scopes_supported:proposalsEnabled(b)?['folio:read','folio:write']:['folio:read'],
      bearer_methods_supported:['header']},{headers})
  }
  if(url.href!==resource)return deny(404)
  return serveTools(request,()=>authorize(b,request.headers.get('authorization')),challenge)
}

export async function serveTools(request:Request,accessFor:()=>ReturnType<typeof authorize>,challenge:()=>Response,
    writeChallenge?:()=>Response){
  if(!request.headers.has('authorization'))return challenge()
  if(request.method!=='POST')return deny(405,{Allow:'POST'})
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return deny(415)
  if(request.signal.aborted)return deny(499)
  let body:unknown
  try{body=await readJson(request,128*1024)}
  catch(error){
    if(error instanceof ApiError&&error.status===413)return deny(413)
    return Response.json({jsonrpc:'2.0',error:{code:-32700,message:'Parse error'}},{status:400,headers})
  }
  const access=await accessFor()
  if(access.status===401)return challenge()
  if(access.status===403)return deny(403)
  if(access.status===429)return deny(429,{'Retry-After':String(access.retryAfter)})
  const handler=createMcpHandler(()=>folioTools(access.reader,request.signal),{
    legacy:'reject',responseMode:'json',logger:{},maxSubscriptions:0
  })
  try{
    const reply=await handler.fetch(request,{parsedBody:body})
    if(!reply.body)return deny(reply.status)
    const data=await reply.json() as {id?:unknown,error?:{code:number,message:string,data?:unknown},result?:{isError?:boolean,structuredContent?:unknown}}
    // SDK validation failures may include the caller's original argument
    // names. Preserve protocol errors but never reflect raw tool input.
    if(data.error && [-32601,-32602,-32603,-32020].includes(data.error.code)){
      data.error={code:data.error.code,message:data.error.code===-32601?'Method not found':'Invalid request or unavailable tool.'}
    }else if(data.error?.code===-32022){
      const {supported,requested}=data.error.data as {supported:string[],requested?:string}
      data.error={code:-32022,message:'Unsupported protocol version',data:{supported,
        ...(requested?.length===10&&/^\d{4}-\d{2}-\d{2}$/.test(requested)?{requested}:{})}}
    }
    if(data.result?.isError&&!data.result.structuredContent){
      const proposalError=access.reader.proposals?invalidProposalArguments(body):undefined
      data.result=errorResult(proposalError??toolError('invalid_selection','Use a listed tool with its declared arguments.'))
    }
    if(data.result&&new TextEncoder().encode(JSON.stringify(data.result)).length>65536){
      data.result=errorResult(toolError('too_large','Select one shared page or narrow the grant.'))
    }
    if(request.signal.aborted)return deny(499)
    if(!await access.reader.stillAuthorized())return challenge()
    if(request.signal.aborted)return deny(499)
    const call=body as {method?:unknown,params?:{name?:unknown}}|null
    if(writeChallenge&&!access.reader.proposals&&reply.status===200&&call?.method==='tools/call'&&
      call.params?.name==='folio_submit_proposal')return writeChallenge()
    return Response.json(data,{status:reply.status,headers})
  }finally{await handler.close()}
}

export default {
  async fetch(request:Request,b:LocalBindings){
    try{return await serve(request,b,import.meta.env.DEV===true)}
    catch{return deny(503)}
  }
}
