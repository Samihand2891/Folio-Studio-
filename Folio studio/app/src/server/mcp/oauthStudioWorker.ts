import {createLocalJWKSet} from 'jose'
import {z} from 'zod'
import {ApiError,failure,readJson} from '../http'
import {consentDetails,connections,decideConsent,decisionSchema,OAuthError,previewConsent,previewSchema,
  resource,revoke,studioOrigin,uniqueParams} from '../services/mcpOAuth'
import {applyStudioProposal,discardStudioProposal,studioProposal,studioProposals} from '../services/mcp/proposals'
import {ProposalError} from '../services/mcp/compose'
import {admit} from '../services/session'
import {deny} from './worker'
import {guarded,oauthJson,redirect,type OAuthBindings} from './oauthWorker'

const fixtureIssuer='https://folio-local-oauth.cloudflareaccess.com'
const fixtureAudience='folio-local-oauth-studio'
const prefix='/api/mcp/'
const sessionPath='/api/session'
const allowed=new Set([sessionPath,prefix+'consent',prefix+'consent/preview',prefix+'consent/decision',prefix+'connections'])

export async function admitOAuthStudio(request:Request,b:OAuthBindings,dev:boolean){
  if(!guarded(request,b,studioOrigin,dev)||b.STUDIO_ORIGIN!==studioOrigin||
    b.ACCESS_ISSUER!==fixtureIssuer||b.ACCESS_AUDIENCE!==fixtureAudience||!b.MCP_FIXTURE_PUBLIC_KEY)
    throw new ApiError(404,'missing','The OAuth sandbox is unavailable.')
  const from=request.headers.get('origin')
  if(from!==null&&from!==studioOrigin)throw new ApiError(403,'denied','Open the original studio to continue.')
  const keys=createLocalJWKSet({keys:[JSON.parse(b.MCP_FIXTURE_PUBLIC_KEY)]})
  return admit(request,b,dev,keys)
}

export async function serveOAuthStudio(request:Request,b:OAuthBindings,dev:boolean){
  const url=new URL(request.url),path=url.pathname
  const revokeId=path.startsWith(prefix+'connections/')?path.slice((prefix+'connections/').length):''
  const match=path.match(/^\/api\/mcp\/projects\/([^/]+)\/proposals(?:\/([^/]+)(?:\/(apply))?)?$/)
  const proposalRoute=match&&z.uuid().safeParse(match[1]).success&&(!match[2]||z.uuid().safeParse(match[2]).success)
  if(!allowed.has(path)&&!z.uuid().safeParse(revokeId).success&&!proposalRoute)return deny(404)
  if(path===prefix+'consent'&&request.method==='GET'){
    uniqueParams(url.searchParams)
    if(url.searchParams.size!==1||!url.searchParams.has('request'))return deny(400)
  }else if(url.search)return deny(404)
  const s=await admitOAuthStudio(request,b,dev)
  if(proposalRoute){
    const [,projectId,id,apply]=match
    if(request.method==='GET'&&!apply)
      return oauthJson(id?await studioProposal(b,s,projectId,id,resource):await studioProposals(b,s,projectId,resource))
    if(request.method==='POST'&&apply)
      return oauthJson(await applyStudioProposal(b,s,projectId,id,resource,await readJson(request,128*1024)))
    if(request.method==='DELETE'&&id&&!apply)return oauthJson(await discardStudioProposal(b,s,projectId,id,resource))
    return deny(405)
  }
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
    const location=await decideConsent(b,s,parsed.data)
    return b.MCP_OAUTH_BROWSER==='on'&&request.headers.get('accept')==='application/json'?oauthJson({location}):redirect(location)
  }
  if(request.method==='DELETE'&&revokeId){
    return deny(await revoke(b,s,revokeId)?204:404)
  }
  return deny(405)
}
export async function oauthStudioResponse(request:Request,b:OAuthBindings,dev:boolean){
    try{return await serveOAuthStudio(request,b,dev)}
    catch(error){
      if(error instanceof OAuthError)return b.MCP_OAUTH_BROWSER==='on'
        ?oauthJson({error:{code:error.code,message:'Review the requested permissions or start the connection again.'}},error.status)
        :oauthJson({error:error.code},error.status)
      const response=failure(error instanceof ProposalError
        ?new ApiError(error.code==='unavailable'?503:404,error.code,'This proposal is unavailable. Refresh the inbox.')
        :error)
      return oauthJson(await response.json(),response.status)
    }
}
export default {fetch:(request:Request,b:OAuthBindings)=>oauthStudioResponse(request,b,import.meta.env.DEV===true)}
