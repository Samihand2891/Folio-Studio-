import {
  initialPlan,projectAgentSnapshot,proposalReceiptSchema,sectionNodes,
  type AgentSnapshotGrant,type Design,type SubmitProposal
} from '../../../document'
import {Composition} from '../website/composition'
import {arrangePortfolio} from '../website/layout'
import {addDetails} from '../website/details'

export class ProposalError extends Error {
  constructor(readonly code:'invalid_proposal'|'not_found'|'protected_target'|'stale_revision'|'proposal_expired'|
    'replay'|'limit_exceeded'|'cancelled'|'unavailable'|'too_large'|'forbidden_scope'|'rate_limited',
    readonly field?:string,readonly retryAfter?:number,readonly currentRevisionId?:string){super(code)}
}

// Intentionally little authority. One editable list, no existing detail
// destinations, arbitrary routes, theme, copy, records or phone edits.
export function composeProposal(source:Design,grant:AgentSnapshotGrant,input:SubmitProposal){
  const {selection,baseRevisionId,lead,details}=input
  if(selection==='site')throw new ProposalError('invalid_proposal','selection')
  const snapshot=projectAgentSnapshot(source,grant,{pageId:selection,revisionId:baseRevisionId},baseRevisionId)
  const selectionGrant=grant.pages.find(p=>p.pageId===selection)!
  const shared=new Map(snapshot.pages[0].nodes.map(n=>[n.id,n]))
  if(input.preserve.some(id=>!shared.has(id)))throw new ProposalError('not_found','preserve')
  if(lead&&shared.get(lead)?.kind!=='project')throw new ProposalError('not_found','lead')
  const protect=new Set([...grant.protectedIds,...input.preserve])
  if(protect.has(selection)||protect.has('phone'))throw new ProposalError('protected_target','selection')
  for(let page=source.pages[selection];page.parentId;page=source.pages[page.parentId]){
    if(protect.has(page.parentId))throw new ProposalError('protected_target','selection')
  }
  const plan=initialPlan(source,selection)
  plan.protected=[...protect].filter(id=>id==='palette'||source.nodes[id])
  plan.routes=plan.routes.filter(row=>shared.get(row.id)?.kind==='project')
  // Empty prose. Supply typed choices directly to the same W02 methods.
  const c=new Composition(source,plan)
  const projects=c.placements
  if(!projects.length||projects.length!==plan.routes.length||projects.some(p=>p.parentId!==projects[0].parentId)){
    throw new ProposalError('invalid_proposal','selection')
  }
  const parent=projects[0].parentId
  const parents=new Map(Object.values(source.nodes).flatMap(n=>n.children.map(id=>[id,n.id] as const)))
  // Reflow changes the position of children inside ancestor layouts, even
  // when the ancestor itself has no operation. A phone override there also
  // indicates authored layout that the proposal cannot reinterpret.
  for(let id:string|undefined=parent;id;id=parents.get(id)){
    const n=shared.get(id)
    if(!n||!n.layout)throw new ProposalError('forbidden_scope','selection')
    if(n.locked||n.protected||n.phone||c.frozen.has(id))throw new ProposalError('protected_target','selection')
  }
  const list=sectionNodes(source,[parent])
  if(list.length>128)throw new ProposalError('too_large','selection')
  for(const id of list){
    const n=shared.get(id)
    if(!n||!n.layout)throw new ProposalError('forbidden_scope','selection')
    if(n.locked||n.protected||protect.has(id)||c.frozen.has(id)||n.phone){
      throw new ProposalError('protected_target',id===lead?'lead':'selection')
    }
    if(n.kind!=='project')continue
    if(!n.title||!source.nodes[id].recordId)throw new ProposalError('forbidden_scope','selection')
    const record=source.records[source.nodes[id].recordId!]
    if(record.assetId&&!n.media)throw new ProposalError('forbidden_scope','selection')
    if(details==='linked-pages'){
      const fields=selectionGrant.placementFields?.find(row=>row.nodeId===id)?.fields??selectionGrant.fields
      if(!selectionGrant.fields.includes('destinations')||!fields.includes('destinations')||
        (source.nodes[id].style&&!n.style)||(!source.nodes[id].hideBody&&n.body===undefined)){
        throw new ProposalError('forbidden_scope','details')
      }
      if(n.link)throw new ProposalError('invalid_proposal','details')
    }
  }
  if(!c.canReflow(parent)){
    throw new ProposalError('protected_target','selection')
  }
  c.intent.portfolio=true
  c.intent.keepIntro=true
  c.intent.compact=input.layout==='compact'
  c.intent.wantsDetails=details==='linked-pages'
  c.intent.lead=projects.find(p=>p.id===lead)
  if(lead&&!c.intent.lead)throw new ProposalError('invalid_proposal','lead')
  arrangePortfolio(c)
  if(!c.outcomes.some(o=>o.feature==='layout'&&o.status==='ready')){
    throw new ProposalError('invalid_proposal','selection')
  }
  if(c.intent.wantsDetails)addDetails(c)
  for(const service of input.services??[]){
    c.outcomes.push({feature:'service',status:'unavailable',message:'A separate connection is required for '+service+'.'})
  }
  const candidate=c.finish()
  // Fail closed if the shared composer ever grows new powers.
  if(candidate.affected.theme||candidate.affected.pageIds.some(id=>source.pages[id]&&id!==selection)||
    candidate.changes.some(op=>op.kind==='updateNode'&&(!list.includes(op.id)||
      Object.keys(op.changes).some(field=>field!=='children'&&field!=='layout'&&(field!=='link'||details!=='linked-pages'))))){
    throw new ProposalError('forbidden_scope','selection')
  }
  return {candidate,list,shared,protect}
}

export function receiptFor(proposal:ReturnType<typeof composeProposal>,input:SubmitProposal,proposalId:string,expiresAt:number){
  const {candidate:c,list,shared}=proposal
  const findings=c.issues.filter(i=>i.pageId===input.selection&&(!i.nodeId||shared.has(i.nodeId)))
    .map(i=>({code:i.code,severity:i.severity==='warning'?'warn':'block'}))
  if(!c.complete&&!findings.some(i=>i.severity==='block')&&c.issues.some(i=>i.severity==='block')){
    findings.push({code:'review-needed',severity:'block'})
  }
  const result=proposalReceiptSchema.safeParse({
    proposalId,expiresAt,contractVersion:1,method:'local-editorial-v1',
    projectId:input.projectId,baseRevisionId:input.baseRevisionId,status:c.complete?'ready':'needs-input',
    affected:{pageIds:[input.selection],nodeIds:list,newPages:c.changes.filter(op=>op.kind==='addPage').length},
    outcomes:c.outcomes.map(({feature,status,targetId})=>({feature,status,...(targetId&&shared.has(targetId)?{targetId}:{})})),
    findings
  })
  if(!result.success||new TextEncoder().encode(JSON.stringify(result.data)).length>60*1024){
    throw new ProposalError('too_large','selection')
  }
  return result.data
}
