import {useLayoutEffect,useRef,useState} from 'react'
import {nodeLinks,type Design,type PageJump} from '../document'
import {Failure,request,write} from './api'
import type {Outbox} from './outbox'
import {PreviewSurface} from './Preview'
import type {useEditor} from './useEditor'
import './history.css'

type Props={outbox:Outbox,projectId:string,editor:ReturnType<typeof useEditor>}
type Revision={revisionId:string,createdAt:number,bytes:number,snapshotState:string,origin:string}
type Log={
 revisions:Revision[],checkpoints:{revisionId:string,name:string,automatic:number}[],
 storage:{bytes:number,limit:number},retention:{ordinary:number,days:number}
}
type Request={baseRevisionId:string,targetRevisionId:string,mutationId:string,pageId?:string,slug?:string}
type Plan={
 document:Design,previewDigest:string,changes:string[],
 comparison:{pages:string[],records:string[],assets:string[],site:boolean}
}
type Confirm=Plan&{input:Request}
const bytes=(count:number)=>count<1024?count+' B':count<1048576?(count/1024).toFixed(1)+' KiB':(count/1048576).toFixed(1)+' MiB'
const when=(value:number)=>new Date(value).toLocaleString()
function links(d:Design){
 return JSON.stringify([d.site.navigation,d.site.navigationLabels,d.site.homeId,
   d.site.pageIds.map(id=>{const p=d.pages[id];return [id,p.parentId,p.slug,p.entryDate]}),
   Object.values(d.nodes).flatMap(n=>nodeLinks(n).map(link=>[n.id,link,n.anchor]))])
}

export function VersionHistory(props:Props){
 const [open,setOpen]=useState(false)
 return <>
   <button onClick={()=>{props.editor.finish();setOpen(true)}}>History</button>
   {open&&<Versions {...props} close={()=>setOpen(false)}/>}
 </>
}

function Versions({outbox,projectId,editor,close}:Props&{close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 const path='projects/'+projectId
 const base=outbox.draft.baseRevisionId
 const [log,setLog]=useState<Log>()
 const [revision,setRevision]=useState('')
 const [source,setSource]=useState<Design>()
 const [name,setName]=useState('')
 const [checkpointKey,setCheckpointKey]=useState<string>(()=>crypto.randomUUID())
 const [scope,setScope]=useState('')
 const [address,setAddress]=useState('')
 const [plan,setPlan]=useState<Confirm>()
 const [target,setTarget]=useState<PageJump>({pageId:editor.state.pageId})
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [submitted,setSubmitted]=useState(false)
 const current=editor.state.doc
 const needsSave=outbox.pending
 const stale=!!log&&log.revisions[0].revisionId!==base
 const blocked=busy||stale||needsSave
 const active=useRef(false)
 async function run(action:()=>Promise<void>){
   if(active.current)return
   active.current=true
   setBusy(true);setError('');setNotice('')
   try{await action()}
   catch(e){
     setError(e instanceof Failure?e.message:'The request was interrupted. Check your connection and retry.')
   }finally{setBusy(false);active.current=false}
 }
 async function load(){
   await outbox.verifyOwner()
   const result=await request<Log>(path+'/revisions')
   await outbox.verifyOwner()
   setLog(result)
 }
 useLayoutEffect(()=>{
   const el=ref.current!
   el.showModal()
   void run(load)
   return ()=>el.close()
 },[])
 function pin(){
   void run(async()=>{
     const session=await outbox.verifyOwner()
     await write(path+'/checkpoints',session,{name:name.trim(),revisionId:base,mutationId:checkpointKey})
     await load()
     setNotice('Checkpoint saved · '+name.trim())
     setName('');setCheckpointKey(crypto.randomUUID())
   })
 }
 function choose(id:string){
   setPlan(undefined);setSource(undefined);setRevision(id);setAddress('');setScope('')
   if(!id)return
   void run(async()=>{
     await outbox.verifyOwner()
     const past=await request<{document:Design}>(path+'/revisions/'+id)
     await outbox.verifyOwner()
     setSource(past.document)
     setScope(past.document.pages[editor.state.pageId]?editor.state.pageId:past.document.site.homeId)
   })
 }
 function preview(){
   void run(async()=>{
     const session=await outbox.verifyOwner()
     const input:Request={baseRevisionId:base,targetRevisionId:revision,mutationId:crypto.randomUUID(),
       pageId:scope||undefined,slug:scope&&address.trim()||undefined}
     const result=await write<Plan>(path+'/restore',session,{...input,preview:true})
     await outbox.verifyOwner()
     setTarget({pageId:scope||result.document.site.homeId})
     setPlan({...result,input})
   })
 }
 function confirm(result:Confirm){
   void run(async()=>{
     const session=await outbox.verifyOwner()
     setSubmitted(true)
     const {input,previewDigest}=result
     let receipt
     try{
       receipt=await write<{projectId:string,revisionId:string,digest:string}>(path+'/restore',session,{...input,preview:false,previewDigest})
     }catch(e){
       if(e instanceof Failure&&[404,409,422,429].includes(e.status)){
         setSubmitted(false);setPlan(undefined)
         await load()
       }
       throw e
     }
     const saved=await request<{document:Design,digest:string,revisionId:string}>(path+'/revisions/'+receipt.revisionId)
     if(receipt.projectId!==projectId||receipt.revisionId!==saved.revisionId||receipt.digest!==saved.digest)
       throw Error('Unverified receipt')
     await outbox.adoptRestore(input.baseRevisionId,saved.revisionId,saved.document,input.pageId||saved.document.site.homeId)
     editor.showRestored()
     close()
   })
 }
 return <dialog ref={ref} aria-label="Version history" className="history-dialog" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
   <header><h2>Version history</h2><button disabled={busy} onClick={close}>Close</button></header>
   {busy&&<p role="status">Checking saved versions…</p>}
   {error&&<p role="alert">{error}</p>}
   {notice&&<p role="status">{notice}</p>}
   {needsSave&&<p>Save progress before previewing an earlier version. Local edits stay on this device.</p>}
   {stale&&<p role="alert">A newer version is available. Reopen the design and compare again.</p>}
   {!log&&!busy&&<button onClick={()=>void run(load)}>Retry history</button>}
   {log&&!plan&&<>
     <small>Workspace storage · {bytes(log.storage.bytes)} of {bytes(log.storage.limit)}. Keep {log.retention.ordinary} ordinary saves and the last save of each active day for {log.retention.days} days. Checkpoints and their images stay protected.</small>
     <form onSubmit={e=>{e.preventDefault();if(!blocked&&name.trim())pin()}}>
       <label>Name the current checkpoint<input maxLength={120} required value={name} disabled={blocked}
         onChange={e=>{setName(e.target.value);setCheckpointKey(crypto.randomUUID())}}/></label>
       <button disabled={blocked||!name.trim()}>Save checkpoint</button>
     </form>
     <label>Saved version<select disabled={blocked} value={revision} onChange={e=>choose(e.target.value)}>
       <option value="">Choose an earlier save</option>
       {log.revisions.map(row=>{
         const names=log.checkpoints.filter(cp=>cp.revisionId===row.revisionId).map(cp=>cp.name)
         const available=row.snapshotState==='retained'
         return <option key={row.revisionId} value={row.revisionId} disabled={!available||row.revisionId===base}>
           {row.revisionId===base?'Current · ':''}{names.length?names.join(', ')+' · ':''}{when(row.createdAt)} · {bytes(row.bytes)}{available?'':' · Unavailable'}
         </option>
       })}
     </select></label>
     {revision&&!source&&!busy&&<button onClick={()=>choose(revision)}>Retry version</button>}
     {source&&<>
       <label>Restore scope<select disabled={blocked} value={scope} onChange={e=>{setScope(e.target.value);setAddress('')}}>
         {source.site.pageIds.map(id=><option key={id} value={id}>{source.pages[id].name} only{!current.pages[id]?' · deleted':''}</option>)}
         <option value="">Entire design</option>
       </select></label>
       {scope&&<label>Replacement address if needed<input disabled={blocked} maxLength={64} placeholder={source.pages[scope].slug}
         value={address} onChange={e=>setAddress(e.target.value)}/></label>}
       <button className="primary" disabled={blocked} onClick={preview}>Preview restore</button>
     </>}
   </>}
   {plan&&<>
     <p><strong>Restore {plan.input.pageId?plan.document.pages[plan.input.pageId].name+' only':'entire design'}</strong> · {plan.comparison.pages.map(id=>plan.document.pages[id]?.name??current.pages[id]?.name).join(', ')||'No page changes'}</p>
     <div className="history-comparison">
       <PreviewSurface doc={plan.document} target={target} navigate={setTarget} width={900} zoom="fit" media={id=>outbox.media.src(id)}/>
       <aside>
         <label>Inspect page<select value={target.pageId} onChange={e=>setTarget({pageId:e.target.value})}>
           {plan.document.site.pageIds.map(id=><option key={id} value={id}>{plan.document.pages[id].name}</option>)}
         </select></label>
         <p>{plan.comparison.records.length} record changes · {plan.comparison.assets.length} media changes</p>
         {plan.comparison.site&&<p>Site settings change.</p>}
         {links(current)!==links(plan.document)&&<p>Links or addresses change. Check destinations in the preview.</p>}
         {plan.changes.map((change,i)=><p key={i}>{change}</p>)}
       </aside>
     </div>
     <small>Restoring creates a new save. The current version and its media stay pinned as “Before restore”. Undo is available. Downloaded sites stay unchanged.</small>
     {submitted&&error&&<p>Confirmation may have reached the server. Retry here to check the same request or reopen the saved design.</p>}
     <footer>
       <button disabled={busy||submitted} onClick={()=>{setPlan(undefined);setError('')}}>Cancel preview</button>
       <button className="primary" disabled={blocked} onClick={()=>confirm(plan)}>{submitted?'Retry confirmation':'Confirm restore'}</button>
     </footer>
   </>}
 </dialog>
}
