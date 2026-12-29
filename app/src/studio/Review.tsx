import {measure,type Finding} from './measure'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {nodeLinks,type Design,type ReviewIssue} from '../document'
import type {Jump} from '../renderer'
import {PreviewSurface} from './Preview'
import {Failure,request,sameOwner,sessionInfo,write,type Project,type Session} from './api'
import type {Outbox} from './outbox'
import './review.css'

type Device='desktop'|'phone'
type Check='pass'|'fail'
type Candidate={
 reviewId:string,revisionId:string,digest:string,document:Design,issues:ReviewIssue[],
 routes:{id:string,file:string}[],desktop:Check|null,phone:Check|null,ready:boolean
}
type Job={
 id:string,status:'preparing'|'ready'|'failed'|'cancelled'|'expired',filename:string,download:string|null,
 progress:{completed:number,total:number},preparedAt:number|null,revisionId:string
}
type Props={
 project:Project,session:Session,outbox:Outbox,doc:Design,pageId:string,close:()=>void,
 fix?:(issue:ReviewIssue,device:Device)=>void
}
const message=(error:unknown)=>error instanceof Failure?error.message:'Could not reach Folio. Try again.'
export function Review({project,session,outbox,doc,pageId,close,fix}:Props){
 const dialog=useRef<HTMLDialogElement>(null)
 const [candidate,setCandidate]=useState<Candidate>()
 const [job,setJob]=useState<Job>()
 const [device,setDevice]=useState<Device>('desktop')
 const [target,setTarget]=useState<Jump>({pageId})
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 const [stale,setStale]=useState(false)
 const operation=useRef(false)
 const reviewedGeneration=useRef(-1)
 const reviewKey=useRef<{revisionId:string,mutationId:string}|undefined>(undefined)
 const exportKey=useRef<string|undefined>(undefined)
 const prefix='projects/'+project.projectId
 const current=!!candidate && !stale && !outbox.pending && reviewedGeneration.current===outbox.draft.generation
 const [scan,setScan]=useState<{digest:string,issues:Finding[]}>()
 const [scanError,setScanError]=useState(false)
 const [attempt,retry]=useState(0)
 useEffect(()=>{
   if(!candidate)return
   const controller=new AbortController()
   setScanError(false)
   setScan(undefined)
   measure(candidate.document,controller.signal).then(issues=>{
    if(!controller.signal.aborted)setScan({digest:candidate.digest,issues})
   }).catch(()=>{if(!controller.signal.aborted)setScanError(true)})
   return ()=>controller.abort()
 },[candidate?.digest,attempt])
 const checked=!!scan&&scan.digest===candidate?.digest
 const findings:Finding[]=[...candidate?.issues??[],...checked?scan!.issues:[]]
 const blocked=findings.some(i=>i.severity==='block')
 const eligible=!!current && candidate!.ready && checked && !blocked
 const resume=async()=>{
   const active=await sessionInfo()
   if(!sameOwner(session,active))throw new Failure(403,'Sign in with the account that owns this design.')
   return active
 }
 function run(action:()=>Promise<void>){
   if(operation.current)return
   operation.current=true
   setBusy(true)
   setError('')
   void action().catch(e=>{
     if(e instanceof Failure&&['review-stale','review-incomplete'].includes(e.code??''))setStale(true)
     setError(message(e))
   }).finally(()=>{operation.current=false;setBusy(false)})
 }
 function prepareReview(){
   run(async()=>{
     if(!await outbox.flush()||outbox.pending)throw new Failure(0,'Save the latest changes and reconnect before starting Review.')
     const active=await resume()
     const {baseRevisionId:revisionId,generation}=outbox.draft
     if(reviewKey.current?.revisionId!==revisionId||stale)reviewKey.current={revisionId,mutationId:crypto.randomUUID()}
     const frozen=await write<Candidate>(prefix+'/reviews',active,reviewKey.current)
     reviewedGeneration.current=generation
     setTarget({pageId:frozen.document.pages[pageId]?pageId:frozen.document.site.homeId})
     setCandidate(frozen)
     setStale(false)
     setJob(undefined)
     exportKey.current=undefined
   })
 }
 useLayoutEffect(()=>{
   const el=dialog.current!
   el.showModal()
   return ()=>el.close()
 },[])
 useEffect(()=>{prepareReview()},[])
 useEffect(()=>{
   if(!job||job.status!=='preparing'||!current)return
   let cancelled=false
   let timer:number|undefined
   async function poll(){
     try{
       const next=await request<Job>(prefix+'/exports/'+job!.id)
       if(cancelled)return
       setJob(next)
       if(next.status==='preparing')timer=window.setTimeout(poll,600)
     }catch(e){
       if(cancelled)return
       setError(message(e))
       if(!(e instanceof Failure)||e.status>=500)timer=window.setTimeout(poll,1600)
     }
   }
   timer=window.setTimeout(poll,400)
   return ()=>{cancelled=true;clearTimeout(timer)}
 },[job?.status,job?.id,prefix,current])
 const record=(status:Check)=>run(async()=>{
   if(!candidate||!current)return
   setCandidate(await write<Candidate>(prefix+'/reviews/'+candidate.reviewId+'/checks',await resume(),
     {digest:candidate.digest,device,status}))
 })
 const start=()=>run(async()=>{
   if(!candidate||!eligible)return
   if(job&&job.status!=='preparing')exportKey.current=undefined
   exportKey.current??=crypto.randomUUID()
   setJob(await write<Job>(prefix+'/exports',await resume(),
     {type:'website',reviewId:candidate.reviewId,revisionId:candidate.revisionId,mutationId:exportKey.current}))
 })
 const cancel=()=>run(async()=>{
   if(!job)return
   const path=prefix+'/exports/'+job.id
   try{setJob(await write<Job>(path,await resume(),undefined,'DELETE'))}
   catch(error){
     if(!(error instanceof Failure)||error.code!=='export-not-preparing')throw error
     setJob(await request<Job>(path))
   }
 })
 const pages=candidate?.document.pages
 const contacts=Object.values(candidate?.document.nodes??{}).flatMap(nodeLinks)
   .flatMap(link=>link.kind==='email'?[link.address]:[])
 return <dialog className="review-dialog" ref={dialog} aria-labelledby="review-title" onCancel={close}>
   <header className="review-bar">
     <div><h2 id="review-title">Review website</h2><small>{doc.site.title} · Website ZIP</small></div>
     <button onClick={close}>Back to editor</button>
   </header>
   <div className="review-body">
    <div className="review-content">
     <div className="review-devices" role="group" aria-label="Review device">
       <button aria-pressed={device==='desktop'} onClick={()=>setDevice('desktop')}>Desktop · 1440</button>
       <button aria-pressed={device==='phone'} onClick={()=>setDevice('phone')}>Phone · 390</button>
     </div>
     {candidate&&pages?.[target.pageId]?
       <PreviewSurface doc={candidate.document} target={target} navigate={setTarget} width={device==='desktop'?1440:390}
         zoom="fit" media={id=>'/api/assets/'+encodeURIComponent(id)}/>:
       <div className="review-placeholder" role="status">{busy?'Saving and preparing the visitor view…':'The visitor view is unavailable.'}</div>}
    </div>
    <aside className="review-checks">
     {error&&<p role="alert">{error}</p>}
     {(!candidate||!current)&&!busy&&<button onClick={prepareReview}>{candidate?'Review latest version':'Retry review'}</button>}
     {candidate&&<>
      <h3>Included pages</h3>
      <ul>{candidate.routes.map(({id,file})=><li key={id}>
       <button onClick={()=>setTarget({pageId:id})} aria-current={id===target.pageId?'page':undefined}>{pages![id].name}</button>
       <small>{file}</small>
      </li>)}</ul>
      <p>{Object.keys(doc.pages).length-candidate.routes.length} excluded pages · {Object.keys(doc.nodes).length-Object.keys(candidate.document.nodes).length} excluded items</p>
      <p>{contacts.length?contacts.join(', '):'No email links in this export'}</p>
      {scanError?<button onClick={()=>retry(n=>n+1)}>Retry layout checks</button>:<p role="status">{checked?'Checked all pages at 7 widths':'Checking layout…'}</p>}
      {findings.length>0&&<><h3>Issues</h3>
       <ul>{findings.map((issue,i)=><li key={i}>
        <strong>{issue.severity==='block'?'Blocks download':'Warning'}</strong>
        <small>{doc.pages[issue.pageId]?.name} · {issue.width?issue.width+' px':'All sizes'} · {issue.nodeId?(doc.nodes[issue.nodeId]?.layerName||doc.nodes[issue.nodeId]?.kind):'Page'}</small>
        <span>{issue.message}</span>
        {fix?<button onClick={()=>fix(issue,issue.width?(issue.width<768?'phone':'desktop'):device)}>Fix in editor</button>:pages?.[issue.pageId]&&
          <button onClick={()=>setTarget({pageId:issue.pageId})}>See {pages[issue.pageId].name}</button>}
       </li>)}</ul></>}
      <h3>Device checks</h3>
      <p>Desktop: {candidate.desktop??'pending'} · Phone: {candidate.phone??'pending'}</p>
      <div className="review-actions">
       <button disabled={busy||!current||!checked||blocked} onClick={()=>record('pass')}>Confirm {device}</button>
       <button disabled={busy||!current} onClick={()=>record('fail')}>Report problem</button>
      </div>
      <h3>Website ZIP</h3>
      {job?.status==='preparing'?<>
        <p role="status">Preparing {job.progress.completed} of {job.progress.total||'…'} files</p>
        <progress value={job.progress.total?job.progress.completed:undefined} max={job.progress.total||1}/>
        <button disabled={busy} onClick={cancel}>Cancel preparation</button>
      </>:job?.status==='ready'&&job.download&&eligible?<>
        <p>{job.filename} · Prepared {new Date(job.preparedAt!).toLocaleString()}</p>
        <a className="review-download" href={job.download} download={job.filename}>Download website ZIP</a>
      </>:<>
        {job&&<p role="status">Export {job.status}. Prepare a new copy when ready.</p>}
        <button className="primary" disabled={busy||!eligible} onClick={start}>Prepare website ZIP</button>
      </>}
      <p>Unzip the website and open <code>index.html</code>. To share it online, upload all extracted folders and files together to your static host.</p>
     </>}
    </aside>
   </div>
 </dialog>
}
