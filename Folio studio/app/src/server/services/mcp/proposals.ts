import {AgentSnapshotError,materializeCandidate,parse,projectVisitor,proposalReceiptSchema,submitProposalSchema,
  type AgentSnapshotGrant,type ProposalReceipt,type SubmitProposal,type WebsiteChange,type FeatureOutcome,type ReviewIssue} from '../../../document'
import {ApiError,digest} from '../../http'
import {ownsManifest} from '../../storage/assets'
import {head} from '../../storage/projects'
import {cleanupProposals,discardProposal,insertProposal,ownerProposal,readProposal,takeWrite,proposalLifetimeMs,
  type GrantBinding,type StoredProposal} from '../../storage/mcpProposals'
import type {Session} from '../session'
import {composeProposal,ProposalError,receiptFor} from './compose'
import {proposalsEnabled,resource,type LocalBindings} from './config'

type PrivateBody={
  receipt:ProposalReceipt
  changes:WebsiteChange[]
  protectedIds:string[]
  affected:{theme:boolean,pageIds:string[],nodeIds:string[]}
  outcomes:FeatureOutcome[]
  issues:ReviewIssue[]
}

const checkSignal=(signal:AbortSignal)=>{
  if(signal.aborted)throw new ProposalError('cancelled')
}

async function proposalBody(row:StoredProposal){
  if(row.expiresAt<=Date.now())throw new ProposalError('proposal_expired')
  if(!row.body||!row.bodyDigest)throw new ProposalError('not_found')
  if(await digest(row.body)!==row.bodyDigest)throw new ProposalError('unavailable')
  const body=JSON.parse(row.body) as PrivateBody
  const receipt=proposalReceiptSchema.parse(body.receipt)
  if(receipt.proposalId!==row.id||receipt.expiresAt!==row.expiresAt)throw new ProposalError('unavailable')
  return {...body,receipt}
}

export function proposalActions(b:LocalBindings,binding:GrantBinding,grant:AgentSnapshotGrant,
  stillAuthorized:()=>Promise<boolean>){
  const {g}=binding
  async function reopen(by:'id'|'mutation_id',id:string,signal:AbortSignal,requestDigest?:string){
    checkSignal(signal)
    const stored=await readProposal(b.DB,binding,by,id)
    if(!stored)return null
    if(requestDigest&&stored.requestDigest!==requestDigest)throw new ProposalError('replay','mutationId')
    const {receipt}=await proposalBody(stored)
    if(receipt.projectId!==g.projectId||receipt.baseRevisionId!==g.revisionId)throw new ProposalError('unavailable')
    // A Discard can race digest verification without touching the grant.
    if(!(await readProposal(b.DB,binding,by,id))?.body)throw new ProposalError('not_found')
    if(receipt.expiresAt<=Date.now())throw new ProposalError('proposal_expired')
    checkSignal(signal)
    return receipt
  }
  return {
    async submit(input:SubmitProposal,signal:AbortSignal){
      checkSignal(signal)
      if(input.projectId!==g.projectId)throw new ProposalError('not_found','projectId')
      if(input.baseRevisionId!==g.revisionId)throw new ProposalError('stale_revision','baseRevisionId',undefined,g.revisionId)
      // Parsing in this fixed schema order produces the same digest for
      // reordered JSON keys. Array order remains part of the request.
      const parsed=submitProposalSchema.parse(input)
      const requestDigest=await digest(JSON.stringify(parsed))
      const replay=await reopen('mutation_id',parsed.mutationId,signal,requestDigest)
      if(replay)return replay
      const retryAfter=await takeWrite(b.DB,g.workspaceId,Date.now())
      if(retryAfter)throw new ProposalError('rate_limited',undefined,retryAfter)
      await cleanupProposals(b.DB)
      const saved=await head(b,g,g.projectId)
      checkSignal(signal)
      if(!saved||!await stillAuthorized())throw new ProposalError('not_found')
      if(saved.revisionId!==g.revisionId||saved.digest!==g.sourceDigest)throw new ProposalError('stale_revision','baseRevisionId')
      let proposal:ReturnType<typeof composeProposal>
      try{proposal=composeProposal(parse(saved.document),grant,parsed)}
      catch(error){
        if(error instanceof AgentSnapshotError){
          throw new ProposalError(error.code==='invalid_selection'?'invalid_proposal':error.code,'selection')
        }
        if(error instanceof ApiError&&error.code.startsWith('candidate-')){
          throw new ProposalError(error.code==='candidate-limit'?'limit_exceeded':'invalid_proposal','selection')
        }
        throw error
      }
      const {candidate,protect}=proposal
      if(Object.keys(candidate.document.assets).length&&!await ownsManifest(b.DB,g,candidate.document.assets)){
        throw new ProposalError('invalid_proposal','selection')
      }
      const now=Date.now(),id=crypto.randomUUID(),expiresAt=now+proposalLifetimeMs
      const receipt=receiptFor(proposal,parsed,id,expiresAt)
      const body=JSON.stringify({
        receipt,protectedIds:[...protect],changes:candidate.changes,affected:candidate.affected,
        outcomes:candidate.outcomes,issues:candidate.issues
      } satisfies PrivateBody)
      const bytes=new TextEncoder().encode(body).byteLength
      if(bytes>256*1024)throw new ProposalError('too_large','selection')
      const bodyDigest=await digest(body)
      checkSignal(signal)
      await insertProposal(b.DB,binding,{id,mutationId:parsed.mutationId,requestDigest,expiresAt,body,bodyDigest,
        sourceDigest:saved.digest},bytes)
      // The conditional insert can lose to revocation, a save, a duplicate
      // request or a quota race. Resolve the winning row before reporting it.
      const accepted=await reopen('mutation_id',parsed.mutationId,signal,requestDigest)
      if(accepted)return accepted
      if(!await stillAuthorized())throw new ProposalError('not_found')
      throw new ProposalError('limit_exceeded','selection')
    },
    async get(proposalId:string,signal:AbortSignal){
      const receipt=await reopen('id',proposalId,signal)
      if(!receipt)throw new ProposalError('not_found','proposalId')
      return receipt
    }
  }
}

function ownerAccess(b:LocalBindings,s:Session){
  if(!proposalsEnabled(b)||!s.local||s.issuer!=='local')throw new ProposalError('not_found')
}

// Internal actions for a verified creator Session. The isolated Worker does
// not publish these as tool calls or give its bearer tokens studio authority.
export async function openOwnerProposal(b:LocalBindings,s:Session,id:string){
  ownerAccess(b,s)
  const row=await ownerProposal(b.DB,s,id,resource)
  if(!row)throw new ProposalError('not_found')
  const body=await proposalBody(row)
  const source=await head(b,s,row.projectId)
  if(!source||source.revisionId!==row.revisionId||source.digest!==row.sourceDigest||
    body.receipt.projectId!==row.projectId||body.receipt.baseRevisionId!==row.revisionId)throw new ProposalError('not_found')
  const document=projectVisitor(materializeCandidate(parse(source.document),body.changes)).document
  if(!await ownerProposal(b.DB,s,id,resource))throw new ProposalError('not_found')
  return {...body,document,sourceDigest:row.sourceDigest}
}

export async function discardOwnerProposal(b:LocalBindings,s:Session,id:string){
  ownerAccess(b,s)
  if(!await discardProposal(b.DB,s,id,resource))throw new ProposalError('not_found')
}
