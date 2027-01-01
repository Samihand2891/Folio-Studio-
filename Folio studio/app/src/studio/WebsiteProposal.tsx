import {useEffect,useRef,useState} from 'react'
import {materializeCandidate,nodeLocation,pageAddress,projectVisitor,proposalReceiptSchema,sectionNodes,websitePlanSchema,
 type Design,type DesignNode,type PageJump,type ProposalReceipt,type WebsiteCandidate,type WebsitePlan} from '../document'
import {Failure,request,write,type Project} from './api'
import type {Outbox} from './outbox'
import type {useEditor} from './useEditor'
import {PreviewSurface} from './Preview'
import './websiteProposal.css'

type Props={outbox:Outbox,projectId:string,editor:ReturnType<typeof useEditor>,close:()=>void}&(
 {plan:WebsitePlan,revise?:()=>void,received?:never,back?:never,protectedIds?:never}|
 {plan?:never,revise?:never,received:string,back:()=>void,protectedIds:readonly string[]})
type Comparison=Pick<WebsiteCandidate,'baseRevisionId'|'changes'|'affected'|'outcomes'|'issues'|'document'|'complete'>
type Received=Omit<Comparison,'baseRevisionId'|'complete'>&{receipt:ProposalReceipt,sourceDigest:string,clientName:string}
type Proposal={candidate:Comparison,source:Design,generation:number,plan:string,checkpoint:string,
 received?:Pick<Received,'receipt'|'sourceDigest'|'clientName'>}
function canonical(value:unknown):string {
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']'
 if(value&&typeof value==='object')return '{'+Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>JSON.stringify(k)+':'+canonical(v)).join(',')+'}'
 return JSON.stringify(value)
}
const equal=(a:unknown,b:unknown)=>canonical(a)===canonical(b)
async function digest(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('')}

const layoutProperties=[
 ['mode','Arrangement'],['gap','Gap'],['columns','Maximum columns'],['minWidth','Minimum card width'],['alignItems','Alignment']
] as const
function layoutValue(node:DesignNode,key:typeof layoutProperties[number][0]){
 const value=node.layout[key]
 if(node.kind==='project'&&key==='mode')return value==='columns'?'Compact row':'Card'
 if(value===undefined)return 'Default'
 if(key==='gap'||key==='minWidth')return value+' px'
 const label=String(value)
 return label[0].toUpperCase()+label.slice(1)
}

function RefinementChanges({candidate,source}:{candidate:Comparison,source:Design}){
 return <>
  <h4>Affected objects and properties</h4>
  {candidate.affected.nodeIds.length?<ul className="refinement-changes">{candidate.affected.nodeIds.map(id=>{
   const before=source.nodes[id],after=candidate.document.nodes[id]
   const name=source.records[before.recordId??'']?.title||before.layerName||(before.kind==='section'?'Section':'Group')
   return <li key={id}><strong>{name}</strong> <code>{id}</code><ul>{layoutProperties
    .filter(([key])=>before.layout[key]!==after.layout[key])
    .map(([key,label])=><li key={key}>{label} · {layoutValue(before,key)} → {layoutValue(after,key)}</li>)}</ul></li>
  })}</ul>:<p>No layout changes to apply.</p>}
 </>
}

export function WebsiteProposal({outbox,projectId,editor,plan,close,revise,received,back,protectedIds}:Props){
 const dialog=useRef<HTMLDialogElement>(null)
 const controller=useRef<AbortController|undefined>(undefined)
 const alive=useRef(true),running=useRef(false)
 const latest=useRef({plan,protectedIds,selected:editor.state.selected})
 latest.current={plan,protectedIds,selected:editor.state.selected}
 const isRefinement=!!plan?.refinement
 const currentLabel=isRefinement?'Current layout':received?'Current design':'Original outline'
 const proposedLabel=isRefinement?'Proposed layout':'Proposed website'
 const checkpointName=isRefinement?'Before layout refinement':received?'Before received proposal':'Before website proposal'
 const [proposal,setProposal]=useState<Proposal>()
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 const [width,setWidth]=useState(1440)
 const [original,setOriginal]=useState(false)
 const [target,setTarget]=useState<PageJump>({pageId:editor.state.pageId})
 const [visited,setVisited]=useState<number[]>([])
 const [historyKey]=useState(()=>crypto.randomUUID())
 const steps=useRef<{target:PageJump,original:boolean}[]>([])
 const step=useRef(0)
 function navigate(next:PageJump){
  steps.current[step.current]={target,original}
  steps.current.splice(++step.current,Infinity,{target:next,original})
  history.pushState({folioProposal:historyKey,index:step.current},'')
  setTarget(next)
 }
 useEffect(()=>{
  function pop(event:PopStateEvent){
   const index=event.state?.folioProposal===historyKey?event.state.index:0
   const previous=steps.current[index]
   if(!previous)return
   step.current=index
   setOriginal(previous.original)
   setTarget(previous.target)
  }
  window.addEventListener('popstate',pop)
  return ()=>{
   window.removeEventListener('popstate',pop)
   if(history.state?.folioProposal===historyKey&&step.current)history.go(-step.current)
  }
 },[historyKey])
 const path='projects/'+projectId
 const receiptPath='mcp/'+path+'/proposals/'+received
 useEffect(()=>{
  const prior=document.activeElement as HTMLElement|null
  dialog.current!.showModal()
  void load()
  return ()=>{alive.current=false;controller.current?.abort();prior?.focus()}
 },[])
 async function run(action:()=>Promise<void>){
  if(running.current)return
  running.current=true;setBusy(true);setError('')
  try{await action()}catch(e){if(alive.current)setError(e instanceof Failure?e.message:'The request was interrupted. Retry when connected.')}
  finally{running.current=false;if(alive.current)setBusy(false)}
 }
 function current(p:Proposal){
  if(!alive.current||outbox.pending||outbox.draft.baseRevisionId!==p.candidate.baseRevisionId||
    outbox.draft.generation!==p.generation||!equal(outbox.draft.document,p.source))return false
  if(p.received)return canonical(latest.current.protectedIds??[])===p.plan
  const now=websitePlanSchema.safeParse(latest.current.plan)
  return now.success&&(!now.data.refinement||latest.current.selected===now.data.scope)&&canonical(now.data)===p.plan
 }
 function guard(p:Proposal){if(!current(p))throw new Failure(409,'The draft or protected plan changed. Discard this proposal and try again from the latest saved design.')}
 async function head(p:Proposal){
  guard(p)
  await outbox.verifyOwner()
  const saved=await request<Project>(path)
  guard(p)
  if(saved.revisionId!==p.candidate.baseRevisionId||!equal(saved.document,outbox.media.normalized(p.source)))throw new Failure(409,'A newer cloud version is available. Your draft and proposal are preserved. Reopen the design and build a fresh proposal.')
 }
 function show(p:Proposal){
  if(!alive.current)return
  setProposal(p);setTarget(start(p.candidate.document));setVisited([1440])
 }
 async function load(){
  if(!received)return build()
  await run(async()=>{
   if(outbox.pending)throw new Failure(409,'Save or recover your local edits before opening a received proposal.')
   const session=await outbox.verifyOwner()
   if(!alive.current)return
   if(!session.agentConnections)throw new Failure(403,'Received proposals are unavailable in this studio session.')
   const {document,generation,baseRevisionId}=outbox.draft
   const abort=new AbortController()
   controller.current=abort
   const data=await request<Received>(receiptPath,{signal:abort.signal})
   const receipt=proposalReceiptSchema.parse(data.receipt)
   const candidate={...data,baseRevisionId:receipt.baseRevisionId,complete:receipt.status==='ready'}
   const p={candidate,source:structuredClone(document),generation,plan:canonical(latest.current.protectedIds??[]),checkpoint:crypto.randomUUID(),
    received:{receipt,sourceDigest:data.sourceDigest,clientName:data.clientName}}
   guard(p)
   if(receipt.proposalId!==received||receipt.projectId!==projectId||receipt.baseRevisionId!==baseRevisionId||
      receipt.expiresAt<=Date.now())throw new Failure(409,'Open an available proposal for the saved design.')
   const editable=materializeCandidate(document,candidate.changes)
   if(!equal(projectVisitor(outbox.media.normalized(editable)).document,candidate.document))throw Error('Invalid proposal preview')
   await head(p)
   show(p)
  })
 }
 async function build(){
  await run(async()=>{
   if(!await outbox.flush())throw new Failure(409,'Save progress must finish before building. Keep your draft and retry sync first.')
   if(!alive.current)return
   const session=await outbox.verifyOwner()
   if(!alive.current)return
   const source=structuredClone(outbox.draft.document),generation=outbox.draft.generation,base=outbox.draft.baseRevisionId
   const normalized=websitePlanSchema.parse(latest.current.plan),captured=canonical(normalized),requestId=crypto.randomUUID()
   const planDigest=await digest(JSON.stringify(normalized))
   if(!alive.current)return
   const saved=await request<Project>(path)
   if(!alive.current)return
   if(saved.revisionId!==base||!equal(outbox.media.normalized(source),saved.document)||outbox.pending)throw new Failure(409,'The saved outline changed. Reopen the latest design before building.')
   const abort=new AbortController();controller.current=abort
   const candidate=await request<WebsiteCandidate>(path+'/candidates',{method:'POST',signal:abort.signal,headers:{'Content-Type':'application/json','X-Folio-CSRF':session.csrf},body:JSON.stringify({baseRevisionId:base,requestId,plan:normalized})})
   const p={candidate,source,generation,plan:captured,checkpoint:crypto.randomUUID()}
   guard(p)
   if(candidate.version!==1||candidate.engine!=='local-editorial-v1'||candidate.projectId!==projectId||candidate.baseRevisionId!==base||candidate.requestId!==requestId||candidate.planDigest!==planDigest)throw new Failure(422,'The response does not match this request. Discard it and build a fresh proposal.')
   const editable=materializeCandidate(source,candidate.changes)
   if(!equal(projectVisitor(outbox.media.normalized(editable)).document,candidate.document))throw Error('Invalid proposal preview')
   if(normalized.refinement){
    const scopeIds=new Set(sectionNodes(source,[normalized.scope]))
    const location=nodeLocation(source,normalized.scope)
    const ids=candidate.changes.map(change=>{
     if(change.kind!=='updateNode'||!scopeIds.has(change.id)||!candidate.document.nodes[change.id]||
       !change.changes.layout||Object.keys(change.changes).length!==1)throw Error('Invalid refinement scope')
     const before=source.nodes[change.id].layout
     for(const key of new Set([...Object.keys(before),...Object.keys(change.changes.layout)])){
      if(layoutProperties.some(([property])=>property===key))continue
      const property=key as keyof DesignNode['layout']
      if(!equal(before[property],change.changes.layout[property]))throw Error('Invalid refinement property')
     }
     return change.id
    })
    if(candidate.affected.theme||!equal(ids,candidate.affected.nodeIds)||
      !equal(candidate.affected.pageIds,ids.length?[location?.pageId]:[]))throw Error('Invalid refinement targets')
   }
   await head(p)
   show(p)
  })
 }
 async function apply(p:Proposal){
  await run(async()=>{
   if(p.received){
    guard(p)
    const session=await outbox.verifyOwner();guard(p)
    const document=materializeCandidate(p.source,p.candidate.changes)
    // Do not check a new remote head first. The same mutation must be able
    // to reopen its saved receipt if the Worker committed but the reply failed.
    const saved=await write<{projectId:string,revisionId:string,digest:string}>(receiptPath+'/apply',session,{
     baseRevisionId:p.candidate.baseRevisionId,sourceDigest:p.received.sourceDigest,mutationId:p.checkpoint,
     protectedIds:latest.current.protectedIds??[]
    })
    if(saved.projectId!==projectId||saved.revisionId===p.candidate.baseRevisionId||
       saved.digest!==await digest(JSON.stringify(outbox.media.normalized(document))))throw Error('Invalid apply receipt')
    guard(p)
    const pageId=document.pages[editor.state.pageId]?editor.state.pageId:document.site.homeId
    await outbox.adoptRestore(p.candidate.baseRevisionId,saved.revisionId,document,pageId)
    editor.showRestored()
    close()
    return
   }
   await head(p)
   if(!p.candidate.changes.length)throw new Failure(422,'This proposal has no changes to apply.')
   const document=materializeCandidate(p.source,p.candidate.changes)
   const session=await outbox.verifyOwner();guard(p)
   const checkpoint=await write<{revisionId:string}>(path+'/checkpoints',session,{revisionId:p.candidate.baseRevisionId,name:checkpointName,mutationId:p.checkpoint})
   if(checkpoint.revisionId!==p.candidate.baseRevisionId)throw Error('Invalid checkpoint')
   await head(p)
   // No await between this final local/protection check and the one undo step.
   guard(p)
   editor.command({doc:document,pageId:document.pages[editor.state.pageId]?editor.state.pageId:document.site.homeId,
    selected:isRefinement?plan?.scope:undefined})
   close()
   void outbox.flush()
  })
 }
 async function discard(){
  if(!received){close();return}
  await run(async()=>{
   const session=await outbox.verifyOwner()
   await write<{discarded:true}>(receiptPath,session,null,'DELETE')
   back?.()
  })
 }
 const candidate=proposal?.candidate
 const shown=proposal?(original?projectVisitor(proposal.source).document:candidate!.document):undefined
 const stale=!!proposal&&!current(proposal)
 function start(doc:Design):PageJump{
  const location=plan?.refinement?nodeLocation(doc,plan.scope):undefined
  return location?{pageId:location.pageId,sectionId:location.ancestors[0]?.id??plan?.scope}:{pageId:doc.site.homeId}
 }
 function compare(doc:Design,fromOriginal:boolean){
  setOriginal(fromOriginal)
  setTarget(start(doc))
  if(!fromOriginal)setVisited(v=>[...new Set([...v,width])])
 }
 function resize(px:number){
  setWidth(px)
  if(isRefinement&&px!==width)setTarget(current=>({...current}))
  if(!original)setVisited(v=>[...new Set([...v,px])])
 }
 const changedLinks=candidate?.changes.flatMap(change=>{
  const node=change.kind==='addNode'?change.node:change.kind==='updateNode'?candidate.document.nodes[change.id]:undefined
  const link=change.kind==='updateNode'?change.changes.link:change.kind==='addNode'?change.node.link:undefined
  if(!node||!link||link.kind!=='page')return []
  const name=candidate.document.records[node.recordId??'']?.title||node.text||node.kind
  return [name+' → '+pageAddress(candidate.document,link.pageId)+(link.sectionId?'#'+(candidate.document.nodes[link.sectionId]?.anchor||link.sectionId):'')]
 })??[]
 return <dialog ref={dialog} className="website-proposal" aria-label={received?'Review received proposal':isRefinement?'Try project list layout':'Try website proposal'} onCancel={e=>{e.preventDefault();if(!running.current||!proposal)(back??close)()}}>
  <header><div><small>{received?'PRIVATE · RECEIVED FROM A CONNECTED CLIENT':'PRIVATE · LOCAL RULE-BASED BUILDER'}</small>
   <h2>{received?'Review received proposal':isRefinement?'Try project list layout':'Try your website'}</h2></div>
   <div>{back&&<button disabled={busy&&!!proposal} onClick={back}>Back to inbox</button>}
   {(!received||proposal)&&<button disabled={busy&&!!proposal} onClick={()=>void discard()}>Discard proposal</button>}</div>
  </header>
  <p>{isRefinement?'Compare the selected project list on desktop and phone. Apply with a checkpoint to adopt the layout.':'The canvas is your outline. Try the generated website here, then Apply with a checkpoint to edit it. Review and website ZIP come after saving.'}</p>
  {busy&&<p role="status">{received?'Working with the saved proposal…':proposal?'Checking source and creating a recoverable checkpoint…':isRefinement?'Preparing a private layout proposal…':'Building a private proposal from the saved outline…'}</p>}
  {error&&<p role="alert">{error}</p>}
  {stale&&<p role="alert">The local draft or protected plan changed. This proposal cannot be applied.</p>}
  {!proposal&&!busy&&<button onClick={()=>void load()}>{received?'Retry opening':'Retry build'}</button>}
  {candidate&&shown&&<>
   <div className="proposal-controls"><div role="group" aria-label="Compare versions"><button aria-pressed={original} onClick={()=>compare(proposal.source,true)}>{currentLabel}</button><button aria-pressed={!original} onClick={()=>compare(candidate.document,false)}>{proposedLabel}</button></div><div role="group" aria-label="Proposal size">{[1440,390].map(px=><button key={px} aria-pressed={width===px} onClick={()=>resize(px)}>{px===1440?'Desktop':'Phone'}</button>)}</div><label>Inspect proposal page<select value={shown.pages[target.pageId]?target.pageId:shown.site.homeId} onChange={e=>setTarget({pageId:e.target.value})}>{shown.site.pageIds.map(id=><option key={id} value={id}>{shown.pages[id].name}</option>)}</select></label></div>
   <div className="proposal-comparison"><section aria-label={(original?currentLabel:proposedLabel)+' preview'}><h3>{original?currentLabel:proposedLabel} · {width} px</h3><PreviewSurface doc={shown} target={shown.pages[target.pageId]?target:{pageId:shown.site.homeId}} navigate={navigate} width={width} zoom="fit" media={id=>outbox.media.src(id)}/></section><aside>
    <h3>{candidate.complete?(isRefinement?'Layout proposal':'Ready to try'):'Incomplete proposal'}</h3>
    {isRefinement?(!!candidate.affected.pageIds.length&&<p>{candidate.affected.pageIds.map(id=>candidate.document.pages[id]?.name).join(', ')}</p>):<>
     {proposal.received?<p>From {proposal.received.clientName}. Folio composed the result with local rules. Expires {new Date(proposal.received.receipt.expiresAt).toLocaleString()}.</p>
      :<p>Local deterministic rules · no AI or external provider. Ready outcomes still need your inspection.</p>}
     <p>{candidate.affected.pageIds.length} affected pages · {candidate.changes.filter(c=>c.kind==='addPage').length} new pages. Existing private notes, excluded content, records and media stay in your editable design.</p>
    </>}
    <h4>Feature outcomes</h4>{(['ready','needs-input','unavailable'] as const).map(status=>{
     const outcomes=candidate.outcomes.filter(o=>o.status===status)
     return !!outcomes.length&&<section key={status}><h4>{status==='ready'?'Ready to try':status==='needs-input'?'Needs input':'Unavailable'}</h4><ul>{outcomes.map((o,i)=>{
      const node=o.targetId?candidate.document.nodes[o.targetId]:undefined
      const name=node?candidate.document.records[node.recordId??'']?.title:undefined
      return <li key={i}>{name&&<strong>{name} · </strong>}{o.message}</li>
     })}</ul></section>
    })}
    {!!candidate.issues.length&&<><h4>Validation findings</h4><ul>{candidate.issues.map((issue,i)=><li key={i}>{issue.severity} · {issue.message}</li>)}</ul></>}
    {isRefinement?<RefinementChanges candidate={candidate} source={proposal.source}/>:<>
     <h4>Changed pages and links</h4><ul>{candidate.affected.pageIds.map(id=><li key={id}>{candidate.document.pages[id]?.name||proposal.source.pages[id]?.name||'Page'} · {candidate.document.pages[id]?pageAddress(candidate.document,id):'Unchanged address'}</li>)}{changedLinks.map((link,i)=><li key={'link'+i}>{link}</li>)}</ul><p>New project detail placements share their original project record. Editing linked content after Apply updates both places. Layout stays local to each placement.</p>
    </>}
   </aside></div>
   <footer><p>Apply pins “{checkpointName}” first and creates one Undo step. {isRefinement?'Review the saved design before preparing a ZIP.':'No website is published. Proposal outcomes do not replace Review. Supported static output follows the ordinary Review checks.'}</p>{revise&&<button onClick={revise} disabled={busy}>Revise brief</button>}<button className="primary" disabled={busy||original||stale||!candidate.changes.length||!visited.includes(1440)||!visited.includes(390)||candidate.issues.some(i=>i.severity==='block')} onClick={()=>void apply(proposal)}>Apply with checkpoint</button>{!visited.includes(390)&&<small>Inspect the proposed Phone layout before applying.</small>}</footer>
  </>}
 </dialog>
}
