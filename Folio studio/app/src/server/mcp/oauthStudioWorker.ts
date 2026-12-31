import {createLocalJWKSet} from 'jose'
import {z} from 'zod'
import {ApiError,failure,readJson} from '../http'
import {consentDetails,connections,decideConsent,decisionSchema,OAuthError,previewConsent,previewSchema,
  revoke,studioOrigin,uniqueParams} from '../services/mcpOAuth'
import {admit} from '../services/session'
import {deny} from './worker'
import {guarded,oauthJson,redirect,type OAuthBindings} from './oauthWorker'

const fixtureIssuer='https://folio-local-oauth.cloudflareaccess.com'
const fixtureAudience='folio-local-oauth-studio'
const prefix='/api/mcp/'
const sessionPath='/api/session'
const allowed=new Set([sessionPath,prefix+'consent',prefix+'consent/preview',prefix+'consent/decision',prefix+'connections'])

export async function serveOAuthStudio(request:Request,b:OAuthBindings,dev:boolean){
  if(!guarded(request,b,studioOrigin,dev)||b.STUDIO_ORIGIN!==studioOrigin||
    b.ACCESS_ISSUER!==fixtureIssuer||b.ACCESS_AUDIENCE!==fixtureAudience||!b.MCP_FIXTURE_PUBLIC_KEY)return deny(404)
  const url=new URL(request.url),path=url.pathname
  const revokeId=path.startsWith(prefix+'connections/')?path.slice((prefix+'connections/').length):''
  if(!allowed.has(path)&&!z.uuid().safeParse(revokeId).success)return deny(404)
  const from=request.headers.get('origin')
  if(from!==null&&from!==studioOrigin)return deny(403)
  if(path===prefix+'consent'&&request.method==='GET'){
    uniqueParams(url.searchParams)
    if(url.searchParams.size!==1||!url.searchParams.has('request'))return deny(400)
  }else if(url.search)return deny(404)
  const keys=createLocalJWKSet({keys:[JSON.parse(b.MCP_FIXTURE_PUBLIC_KEY)]})
  const s=await admit(request,b,dev,keys)
  if(request.method==='GET'){
    if(path===sessionPath)return oauthJson({accountId:s.actor,workspaceId:s.workspaceId,csrf:s.csrf})
    if(path===prefix+'consent')return oauthJson(await consentDetails(b,s,url.searchParams.get('request')!))
    if(path===prefix+'connections')return oauthJson(await connections(b,s))
  }
  if(request.method==='POST'&&path===prefix+'consent/preview'){
    const parsed=previewSchema.safeParse(await readJson(request,128*1024))
    if(!parsed.success)throw new ApiError(422,'invalid-selection','Select a saved design and supported scopes.')
    return oauthJson(await previewConsent(b,s,parsed.data))
  }
  if(request.method==='POST'&&path===prefix+'consent/decision'){
    const parsed=decisionSchema.safeParse(await readJson(request,4096))
    if(!parsed.success)throw new ApiError(422,'invalid-decision','Approve or deny the current consent request.')
    return redirect(await decideConsent(b,s,parsed.data))
  }
  if(request.method==='DELETE'&&revokeId){
    return deny(await revoke(b,s,revokeId)?204:404)
  }
  return deny(405)
}
export default {
  async fetch(request:Request,b:OAuthBindings){
    try{return await serveOAuthStudio(request,b,import.meta.env.DEV===true)}
    catch(error){
      if(error instanceof OAuthError)return oauthJson({error:error.code},error.status)
      const response=failure(error)
      return oauthJson(await response.json(),response.status)
    }
  }
}
