import {z} from 'zod'
import {agentSnapshotGrantSchema,parse,projectAgentSnapshot,AgentSnapshotError} from '../../document'
import {ApiError,digest} from '../http'
import {head} from '../storage/projects'
import * as store from '../storage/mcpOAuth'
import {proposalScope} from '../storage/mcpProposals'
import {authorizeGrant} from './mcp'
import {checkActive,type Bindings,type Session} from './session'

export const issuer='https://127.0.0.1:8792'
export const studioOrigin='https://localhost:8792'
export const resource=issuer+'/mcp'
export const resourceMetadata=issuer+'/.well-known/oauth-protected-resource/mcp'
export const resourceScopes=['folio:read','folio:write'] as const
const allScopes=[...resourceScopes,'offline_access'] as const

// shortcut: only bundled public client metadata in this proof; hosted registration requires review.
const clients=[
  {id:'folio-local-client',name:'Folio local test client',redirect:'http://127.0.0.1:8793/callback'},
  {id:'folio-local-secondary',name:'Folio secondary test client',redirect:'https://localhost:8793/secondary'}
]
const clientFor=(id:string|null)=>clients.find(client=>client.id===id)
const opaque=/^[A-Za-z0-9_-]{43}$/
const verifierFormat=/^[A-Za-z0-9._~-]{43,128}$/
const base64url=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const secret=()=>base64url(crypto.getRandomValues(new Uint8Array(32)))
const pkce=async (verifier:string)=>base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))))

export const protectedResource={
  resource,authorization_servers:[issuer],scopes_supported:resourceScopes,bearer_methods_supported:['header']
}
export const authorizationServer={
  issuer,authorization_endpoint:issuer+'/authorize',token_endpoint:issuer+'/token',
  response_types_supported:['code'],grant_types_supported:['authorization_code','refresh_token'],
  token_endpoint_auth_methods_supported:['none'],code_challenge_methods_supported:['S256'],
  scopes_supported:allScopes,authorization_response_iss_parameter_supported:true
}
export function authorizationReply(p:Pick<store.AuthorizationRequest,'redirectUri'|'state'>,result:{code:string}|{error:string}){
  const location=new URL(p.redirectUri)
  location.searchParams.set('iss',issuer)
  if(p.state!==null)location.searchParams.set('state',p.state)
  if('code' in result)location.searchParams.set('code',result.code)
  else location.searchParams.set('error',result.error)
  return location.href
}

export class OAuthError extends Error {
  constructor(readonly code:string,readonly status=400){super(code)}
}
export function uniqueParams(p:URLSearchParams){
  if([...p.keys()].length!==new Set(p.keys()).size)throw new OAuthError('invalid_request')
}
function scopes(input:string){
  const values=input.split(' ')
  if(new Set(values).size!==values.length||!values.includes('folio:read')||
      values.some(s=>!allScopes.some(allowed=>allowed===s)))throw new OAuthError('invalid_scope')
  return allScopes.filter(s=>values.includes(s))
}

export async function beginAuthorization(db:D1Database,p:URLSearchParams){
  uniqueParams(p)
  const client=clientFor(p.get('client_id')),redirectUri=p.get('redirect_uri')
  if(!client||redirectUri!==client.redirect)throw new OAuthError('invalid_request')
  const state=p.get('state')
  if(state!==null&&(!state.length||state.length>256||!/^[-!#-~]+$/.test(state)))throw new OAuthError('invalid_request')
  try{
    if(p.get('response_type')!=='code')throw new OAuthError('unsupported_response_type')
    if(p.get('resource')!==resource)throw new OAuthError('invalid_target')
    const challenge=p.get('code_challenge')
    if(!challenge||!opaque.test(challenge)||p.get('code_challenge_method')!=='S256')throw new OAuthError('invalid_request')
    const scope=scopes(p.get('scope')??'folio:read').join(' ')
    const request=secret()
    if(!await store.startAuthorization(db,await digest(request),{clientId:client.id,redirectUri,challenge,resource,state,scope})){
      throw new OAuthError('temporarily_unavailable')
    }
    return studioOrigin+'/api/mcp/consent?request='+request
  }catch(error){
    if(!(error instanceof OAuthError))throw error
    return authorizationReply({redirectUri,state},{error:error.code})
  }
}

export async function token(db:D1Database,p:URLSearchParams){
  uniqueParams(p)
  const client=clientFor(p.get('client_id')),kind=p.get('grant_type')
  if(!client||p.has('client_secret')||p.has('client_assertion')||p.has('client_assertion_type')){
    throw new OAuthError('invalid_client')
  }
  if(p.get('resource')!==resource)throw new OAuthError('invalid_target')
  if(kind!=='authorization_code'&&kind!=='refresh_token')throw new OAuthError('unsupported_grant_type')
  // Keep the approved family scope fixed while accepting MCP's offline opt-in parameter.
  const requested=p.get('scope')
  const scope=requested===null||requested==='offline_access'?requested:scopes(requested).join(' ')
  const credential=p.get(kind==='authorization_code'?'code':'refresh_token')
  if(!credential||!opaque.test(credential))throw new OAuthError('invalid_grant')
  const access='folio_at_'+secret(),refresh=secret()
  const t={accessHash:await digest(access),refreshHash:await digest(refresh)}
  const hash=await digest(credential)
  let issued
  if(kind==='authorization_code'){
    const redirect=p.get('redirect_uri'),verifier=p.get('code_verifier')
    if(redirect!==client.redirect||!verifier||!verifierFormat.test(verifier))throw new OAuthError('invalid_grant')
    issued=await store.exchangeCode(db,resource,client.id,hash,redirect,await pkce(verifier),t,scope)
  }else{
    issued=await store.rotateRefresh(db,resource,client.id,hash,t,scope)
  }
  if(!issued)throw new OAuthError('invalid_grant')
  return {access_token:access,token_type:'Bearer',expires_in:Math.max(0,Math.ceil((issued.expiresAt-Date.now())/1000)),
    scope:issued.scope+(issued.offline?' offline_access':''),
    ...(issued.offline?{refresh_token:refresh}:{})}
}

const handle=z.string().regex(opaque)
export const previewSchema=z.strictObject({
  request:handle,projectId:z.uuid(),selection:agentSnapshotGrantSchema.extend({shareProjectTitle:z.boolean()}),
  scopes:z.array(z.enum(allScopes)).min(1).max(allScopes.length)
})
export const decisionSchema=z.discriminatedUnion('decision',[
  z.strictObject({request:handle,decision:z.literal('approve'),preview:handle}),
  z.strictObject({request:handle,decision:z.literal('deny'),preview:handle.optional()})
])
const unavailable=()=>new ApiError(404,'consent-unavailable','Start a fresh authorization request.')
const changed=()=>new ApiError(409,'consent-changed','Review the current selection or start again.')
const invalidSelection=()=>new ApiError(422,'invalid-selection','Select visible placements and fields in the saved design.')
async function pendingFor(b:Bindings,s:Session,request:string){
  if(!handle.safeParse(request).success||!s.proofDigest)throw unavailable()
  const hash=await digest(request)
  const row=await store.pending(b.DB,hash),client=clientFor(row?.clientId??null)
  if(!row||!client||client.redirect!==row.redirectUri||row.resource!==resource||
    (row.workspaceId!==null&&(row.workspaceId!==s.workspaceId||row.issuer!==s.issuer||
      row.actor!==s.actor||row.proofDigest!==s.proofDigest)))throw unavailable()
  return {row,hash,client}
}
const disclosure="Selected content is shared with your agent's provider under its terms."

export async function consentDetails(b:Bindings,s:Session,request:string){
  const {row,client}=await pendingFor(b,s,request)
  return {accountId:s.actor,workspaceId:s.workspaceId,clientName:client.name,
    redirectUri:client.redirect,requestedScopes:row.scope.split(' '),disclosure}
}

export async function previewConsent(b:Bindings,s:Session,input:z.infer<typeof previewSchema>){
  const {row,hash,client}=await pendingFor(b,s,input.request)
  const approved=scopes(input.scopes.join(' '))
  if(!approved.every(scope=>row.scope.split(' ').includes(scope)))throw new OAuthError('invalid_scope')
  const selection=input.selection
  const saved=await head(b,s,input.projectId)
  if(!saved)throw unavailable()
  if(saved.revisionId!==selection.revisionId)throw changed()
  const design=parse(saved.document)
  if(!selection.pages.length||selection.pages.some(p=>
    (p.placementFields??[]).some(o=>o.fields.some(field=>!p.fields.includes(field))))||
    new Set(selection.protectedIds).size!==selection.protectedIds.length||
    selection.protectedIds.some(id=>id!=='palette'&&id!=='phone'&&
      !Object.hasOwn(design.nodes,id)&&!Object.hasOwn(design.pages,id)))throw invalidSelection()
  let snapshot
  try{snapshot=projectAgentSnapshot(design,selection,{revisionId:saved.revisionId},saved.revisionId)}
  catch(error){
    if(error instanceof AgentSnapshotError){
      if(error.code==='too_large')throw new ApiError(413,'selection-too-large','Select less content.')
      throw invalidSelection()
    }
    throw error
  }
  if(snapshot.pages.some((p,i)=>p.nodes.length!==selection.pages[i].placementIds.length))throw invalidSelection()
  const preview=secret()
  if(!await store.saveConsent(b.DB,s,hash,await digest(preview),input.projectId,saved.revisionId,
    JSON.stringify(selection),approved.join(' ')))throw changed()
  await checkActive(b.DB,s)
  return {preview,clientName:client.name,redirectUri:client.redirect,accountId:s.actor,workspaceId:s.workspaceId,
    projectId:input.projectId,projectTitle:design.site.title,selection,scopes:approved,
    requestedScopes:row.scope.split(' '),snapshot,disclosure,
    capabilities:{read:true,submit:approved.includes('folio:write'),offline:approved.includes('offline_access')}}
}

export async function decideConsent(b:Bindings,s:Session,input:z.infer<typeof decisionSchema>){
  const {row,hash,client}=await pendingFor(b,s,input.request)
  if(input.decision==='deny'){
    const previewHash=input.preview?await digest(input.preview):null
    if(!await store.denyConsent(b.DB,s,hash,previewHash))throw changed()
    return authorizationReply(row,{error:'access_denied'})
  }
  const code=secret()
  if(!await store.approveConsent(b.DB,s,hash,await digest(input.preview),crypto.randomUUID(),await digest(code),client.name))throw changed()
  return authorizationReply(row,{code})
}

export async function connections(b:Bindings,s:Session){
  const rows=await store.listConnections(b.DB,s,resource)
  return {connections:rows.map(({selection,scope,offline,...row})=>({...row,
    selection:agentSnapshotGrantSchema.parse(JSON.parse(String(selection))),
    scopes:String(scope).split(' '),offline:offline===1
  }))}
}
export const revoke=(b:Bindings,s:Session,id:string)=>store.revokeConnection(b.DB,s,resource,id)

export async function authorizeOAuth(b:Bindings,authorization:string|null){
  const access=authorization?.match(/^Bearer (folio_at_[A-Za-z0-9_-]{43})$/i)?.[1]
  if(!access)return {status:401} as const
  const hash=await digest(access)
  const reload=()=>store.oauthGrant(b.DB,hash,resource)
  const grant=await reload()
  if(!grant)return {status:401} as const
  const submit=grant.scope===proposalScope
  if(!submit&&grant.scope!=='folio:read')return {status:403} as const
  const result=await authorizeGrant(b,grant,grant.connectionId,resource,submit,reload,grant.tokenExpiry)
  if(result.status===200)await store.markUsed(b.DB,grant.connectionId)
  return result
}
