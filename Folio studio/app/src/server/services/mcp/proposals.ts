import {z} from 'zod'
import {AgentSnapshotError,id as documentId,materializeCandidate,parse,projectVisitor,proposalReceiptSchema,sectionNodes,submitProposalSchema,
  type AgentSnapshotGrant,type ProposalReceipt,type SubmitProposal,type WebsiteChange,type FeatureOutcome,type ReviewIssue} from '../../../document'
import {ApiError,digest} from '../../http'
import {ownsManifest} from '../../storage/assets'
import {head} from '../../storage/projects'
import {cleanupProposals,discardProposal,insertProposal,ownerProposal,ownerProposals,readProposal,takeWrite,proposalLifetimeMs,
  type GrantBinding,type StoredProposal} from '../../storage/mcpProposals'
import {checkActive,type Session} from '../session'
import {commit,currentHead,saveReceipt} from '../../storage/revisions'
import {verifyAssets} from '../assets'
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
  const {body,source,row}=await readOwnerProposal(b,s,id,resource)
  const document=projectVisitor(materializeCandidate(parse(source.document),body.changes)).document
  if(!await ownerProposal(b.DB,s,id,resource))throw new ProposalError('not_found')
  return {...body,document,sourceDigest:row.sourceDigest}
}

async function readOwnerProposal(b:LocalBindings,s:Session,id:string,origin:string,projectId?:string){
  const row=await ownerProposal(b.DB,s,id,origin)
  if(!row||(projectId&&row.projectId!==projectId))throw new ProposalError('not_found')
  const body=await proposalBody(row)
  const source=await head(b,s,row.projectId)
  if(!source||source.revisionId!==row.revisionId||source.digest!==row.sourceDigest||
    body.receipt.projectId!==row.projectId||body.receipt.baseRevisionId!==row.revisionId)throw new ProposalError('not_found')
  return {body,source,row}
}

export async function discardOwnerProposal(b:LocalBindings,s:Session,id:string){
  ownerAccess(b,s)
  if(!await discardProposal(b.DB,s,id,resource))throw new ProposalError('not_found')
}

const applyInput=z.strictObject({
  mutationId:z.uuid(),baseRevisionId:z.uuid(),sourceDigest:z.string().regex(/^[a-f0-9]{64}$/),
  protectedIds:z.array(documentId).max(2002)
})
const gone=()=>new ApiError(404,'proposal-unavailable','This proposal is no longer available for this design. Refresh the inbox.')
const changed=()=>new ApiError(409,'proposal-changed','The saved design or proposal changed. Reopen the current design before applying.')

// The HTTPS studio Worker supplies the verified session and its fixed resource.
export async function studioProposals(b:LocalBindings,s:Session,projectId:string,origin:string){
  if(!await currentHead(b.DB,s,projectId))throw gone()
  return {proposals:await ownerProposals(b.DB,s,projectId,origin)}
}
export async function studioProposal(b:LocalBindings,s:Session,projectId:string,id:string,origin:string){
  const {body,source,row}=await readOwnerProposal(b,s,id,origin,projectId)
  const document=projectVisitor(materializeCandidate(parse(source.document),body.changes)).document
  if(!await ownerProposal(b.DB,s,id,origin))throw gone()
  return {...body,document,sourceDigest:row.sourceDigest,clientName:row.clientName}
}
export async function discardStudioProposal(b:LocalBindings,s:Session,projectId:string,id:string,origin:string){
  // Preserve the existing idempotent discard behavior for lost replies. Scope
  // even an already discarded proposal to this exact workspace and project.
  if(!await discardProposal(b.DB,s,id,origin,projectId))throw gone()
  return {discarded:true}
}

export async function applyStudioProposal(b:LocalBindings,s:Session,projectId:string,id:string,origin:string,data:unknown){
  const parsed=applyInput.safeParse(data)
  if(!parsed.success)throw new ApiError(422,'invalid-apply','Open the current proposal before applying.')
  const {mutationId,baseRevisionId,sourceDigest,protectedIds}=parsed.data
  const requestDigest=await digest(JSON.stringify({type:'mcp-proposal',id,projectId,...parsed.data}))
  const receipt=async()=>{
    const row=await saveReceipt(b.DB,s,projectId,mutationId)
    if(!row)return null
    if(row.requestDigest!==requestDigest)throw new ApiError(409,'replay','Retry the original proposal without changing it.')
    return {projectId,revisionId:row.revisionId,digest:row.digest}
  }
  const prior=await receipt()
  if(prior)return prior
  let loaded
  try{loaded=await readOwnerProposal(b,s,id,origin,projectId)}
  catch(error){const saved=await receipt();if(saved)return saved;throw error}
  const {body,source,row}=loaded
  if(!row.bodyDigest||row.revisionId!==baseRevisionId||row.sourceDigest!==sourceDigest)throw changed()
  if(!body.changes.length||body.issues.some(issue=>issue.severity==='block'))
    throw new ApiError(422,'blocked-proposal','Resolve the proposal findings before applying.')
  const original=parse(source.document)
  const protectedSet=new Set([...body.protectedIds,...protectedIds])
  const frozen=new Set(sectionNodes(original,[...protectedSet].flatMap(id=>original.pages[id]?.sections??(original.nodes[id]?[id]:[]))))
  const document=materializeCandidate(original,body.changes)
  function protectedPage(id:string){
    for(let pageId:string|undefined=id;pageId;pageId=document.pages[pageId]?.parentId){
      if(protectedSet.has(pageId))return true
    }
    return false
  }
  const changesProtected=body.changes.some(change=>change.kind==='setTheme'||
    (change.kind==='addPage'&&protectedPage(change.page.id))||
    (change.kind==='updateNode'&&(frozen.has(change.id)||
      ((change.changes.children||change.changes.layout)&&sectionNodes(original,[change.id]).some(id=>frozen.has(id))))))
  if(protectedSet.has('phone')||body.affected.pageIds.some(protectedPage)||changesProtected)
    throw new ApiError(409,'protected-proposal','The proposal affects a protected part of this design.')
  await verifyAssets(b,s,document.assets)
  await commit(b,s,{projectId,baseRevisionId,mutationId,requestDigest,title:document.site.title,
    body:JSON.stringify(document),manifest:JSON.stringify(document.assets),proposal:{id,bodyDigest:row.bodyDigest,resource:origin}})
  await checkActive(b.DB,s)
  const saved=await receipt()
  if(saved)return saved
  if(!await ownerProposal(b.DB,s,id,origin))throw changed()
  throw new ApiError(429,'limit','Retry Apply or check workspace capacity. The saved design is unchanged.')
}
