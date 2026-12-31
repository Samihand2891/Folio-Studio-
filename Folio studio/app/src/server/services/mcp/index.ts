import {agentSnapshotGrantSchema,projectAgentSnapshot,parse,type AgentSnapshotSelection} from '../../../document'
import {digest} from '../../http'
import {head} from '../../storage/projects'
import {liveGrant,takeRead,type ReadGrant} from '../../storage/mcp'
import {proposalScope} from '../../storage/mcpProposals'
import {proposalsEnabled,resource,type LocalBindings} from './config'
import {proposalActions} from './proposals'
import type {Bindings} from '../session'

export {proposalsEnabled,resource,type LocalBindings} from './config'
export {ProposalError} from './compose'
export {pendingProposalLimit,proposalLifetimeMs,proposalRequestsPerMinute} from '../../storage/mcpProposals'
export type Reader=ReturnType<typeof reader>

export class ReadError extends Error {
  constructor(readonly code:'not_found'|'stale_revision'|'unavailable'|'cancelled'){super(code)}
}

export async function authorize(b:LocalBindings,authorization:string|null) {
  const token=authorization?.match(/^Bearer (folio_local_[a-f0-9]{64})$/i)?.[1]
  if(!token)return {status:401} as const
  const hash=await digest(token)
  const grant=await liveGrant(b.DB,hash,resource)
  if(!grant)return {status:401} as const
  const submit=proposalsEnabled(b)&&grant.actor==='A'&&grant.scope===proposalScope
  if(grant.scope!=='folio:read'&&!submit)return {status:403} as const
  return authorizeGrant(b,grant,hash,resource,submit,()=>liveGrant(b.DB,hash,resource))
}

export async function authorizeGrant(b:Bindings,grant:ReadGrant,hash:string,audience:string,submit:boolean,
    reload:()=>Promise<ReadGrant|null>,tokenExpiry=grant.expiresAt){
  const selection=agentSnapshotGrantSchema.safeParse(JSON.parse(grant.selection))
  if(!selection.success||!selection.data.pages.length||selection.data.revisionId!==grant.revisionId)return {status:403} as const
  const retryAfter=await takeRead(b.DB,grant.workspaceId,Date.now())
  if(retryAfter)return {status:429,retryAfter} as const
  async function stillAuthorized(){
    const current=await reload()
    return !!current && JSON.stringify(current)===JSON.stringify(grant)
  }
  return {status:200,reader:reader(b,grant,selection.data,submit,tokenExpiry,stillAuthorized,hash,audience)} as const
}

function reader(b:Bindings,g:ReadGrant,grant:ReturnType<typeof agentSnapshotGrantSchema.parse>,submit:boolean,
    tokenExpiry:number,stillAuthorized:()=>Promise<boolean>,hash:string,audience:string){
  return {
    identity:()=>({alias:g.alias,scopes:submit?['folio:read','folio:write'] as const:['folio:read'] as const,expiresAt:tokenExpiry,
      capabilities:{read:true,submit,apply:false,export:false,paidBuild:false} as const,
      sharedPages:grant.pages.map(p=>({pageId:p.pageId,placements:p.placementIds.length,fields:p.fields}))}),
    projects:()=>({projects:[{projectId:g.projectId,title:grant.shareProjectTitle?g.title:"Shared design",revisionId:g.revisionId,
      updatedAt:g.updatedAt,sharedPages:grant.pages.length}]}),
    async design(input:AgentSnapshotSelection & {projectId:string},signal:AbortSignal){
      if(input.projectId!==g.projectId)throw new ReadError('not_found')
      if(input.revisionId!==g.revisionId)throw new ReadError('stale_revision')
      if(signal.aborted)throw new ReadError('cancelled')
      const saved=await head(b,g,g.projectId)
      if(!saved||saved.revisionId!==g.revisionId)throw new ReadError('not_found')
      if(signal.aborted)throw new ReadError('cancelled')
      const {projectId,...selection}=input
      return projectAgentSnapshot(parse(saved.document),grant,selection,saved.revisionId)
    },
    stillAuthorized,
    proposals:submit?proposalActions(b,{g,hash,resource:audience,tokenExpiry},grant,stillAuthorized):undefined
  }
}
