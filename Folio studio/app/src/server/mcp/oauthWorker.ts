import {ApiError,readBody} from '../http'
import type {Bindings} from '../services/session'
import {authorizationServer,authorizeOAuth,beginAuthorization,issuer,OAuthError,protectedResource,
  resource,resourceMetadata,token} from '../services/mcpOAuth'
import {deny,headers,serveTools} from './worker'

export type OAuthBindings=Bindings & {MCP_OAUTH_LOCAL?:string;MCP_FIXTURE_PUBLIC_KEY?:string;MCP_OAUTH_BROWSER?:string}
export const privateHeaders={...headers,'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'"}
export function oauthJson(data:unknown,status=200){
  return Response.json(data,{status,headers:{...privateHeaders,Pragma:'no-cache'}})
}
export const redirect=(location:string)=>new Response(null,{status:303,headers:{...privateHeaders,Location:location}})
export function guarded(request:Request,b:OAuthBindings,origin:string,dev:boolean){
  const url=new URL(request.url)
  return dev&&b.LOCAL_FIXTURES==='on'&&b.MCP_OAUTH_LOCAL==='on'&&url.origin===origin&&
    request.headers.get('host')===url.host&&!url.hash
}
function challenge(request:Request,write=false){
  const error=write?'error="insufficient_scope", ':request.headers.has('authorization')?'error="invalid_token", ':''
  const scope=write?'folio:read folio:write':'folio:read'
  return deny(write?403:401,{'WWW-Authenticate':`Bearer ${error}resource_metadata="${resourceMetadata}", scope="${scope}"`})
}

export async function serveOAuth(request:Request,b:OAuthBindings,dev:boolean){
  if(!guarded(request,b,issuer,dev)||b.STUDIO_ORIGIN)return deny(404)
  const from=request.headers.get('origin')
  if(from!==null&&from!==issuer)return deny(403)
  const url=new URL(request.url)
  if(url.href===resource)return serveTools(request,()=>authorizeOAuth(b,request.headers.get('authorization')),
    ()=>challenge(request),()=>challenge(request,true))
  if(request.method==='GET'&&url.href===resourceMetadata)return oauthJson(protectedResource)
  if(request.method==='GET'&&url.href===issuer+'/.well-known/oauth-authorization-server')return oauthJson(authorizationServer)
  if(request.method==='GET'&&url.pathname==='/authorize'){
    if(url.search.length>4096)return oauthJson({error:'invalid_request'},400)
    return redirect(await beginAuthorization(b.DB,url.searchParams,b.MCP_OAUTH_BROWSER==='on'))
  }
  if(request.method==='POST'&&url.href===issuer+'/token'){
    if(request.headers.has('authorization'))return oauthJson({error:'invalid_client'},400)
    if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/x-www-form-urlencoded'){
      return oauthJson({error:'invalid_request'},400)
    }
    const bytes=await readBody(request,4096)
    let form
    try{form=new URLSearchParams(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
    catch{throw new OAuthError('invalid_request')}
    return oauthJson(await token(b.DB,form))
  }
  return deny(404)
}

export default {
  async fetch(request:Request,b:OAuthBindings){
    try{return await serveOAuth(request,b,import.meta.env.DEV===true)}
    catch(error){
      if(error instanceof OAuthError)return oauthJson({error:error.code},error.status)
      if(error instanceof ApiError)return oauthJson({error:'invalid_request'},error.status===413?413:400)
      return oauthJson({error:'temporarily_unavailable'},503)
    }
  }
}
