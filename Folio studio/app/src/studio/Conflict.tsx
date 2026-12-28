import {useEffect,useRef,useState} from 'react'
import {compareDesigns,type Design} from '../document'
import {Failure,request,type Project,type Summary} from './api'
import type {Draft,Outbox} from './outbox'
import {downloadRecovery,emergencyCopy,privateItems} from './emergency'
import './conflict.css'

type Props={outbox:Outbox,project:Project,home:()=>void}
type Comparison={base?:Design,cloud:Project,full:boolean}
type Choice='both'|'mine'|'cloud'
function Details({title,version,base}:{title:string,version:Design,base:Design}){
 const diff=compareDesigns(base,version)
 const pages=diff.pages.map(id=>version.pages[id]?.name??base.pages[id].name+' (removed)')
 return <section>
  <h3>{title}</h3>
  <strong>{pages.join(', ')||'No page changes'}</strong>
  {diff.site&&<p>Site settings changed</p>}
  {diff.records.length>0&&<p>Content records changed · {diff.records.length}</p>}
  {diff.assets.length>0&&<p>Media changes · {diff.assets.length}</p>}
  {diff.pages.map(id=>{
    const page=version.pages[id]
    if(!page)return null
    function text(k:string):string[]{
     const n=version.nodes[k]
     const label=n.text??(n.recordId?version.records[n.recordId].title:n.alt||n.caption)
     return [...(label?[label]:[]),...n.children.flatMap(text)]
    }
    const excerpt=page.sections.flatMap(text).join(' · ')
    return <p key={id}>{excerpt.slice(0,150)}{excerpt.length>150?'…':''}</p>
  })}
 </section>
}

export function Conflict({outbox,project,home}:Props){
 const [draft,setDraft]=useState<Draft>()
 const trigger=useRef<HTMLButtonElement>(null)
 return <div className="conflict-alert" role="alert">
   <span>Another version was saved. Your edits stay separate.</span>
   <button ref={trigger} onClick={()=>setDraft(outbox.draft)}>Compare versions</button>
   {draft&&<ComparisonDialog draft={draft} outbox={outbox} project={project} home={home} close={()=>{setDraft(undefined);requestAnimationFrame(()=>trigger.current?.focus())}}/>}
 </div>
}

function ComparisonDialog({draft,outbox,project,home,close}:Props&{draft:Draft,close:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [state,setState]=useState<Comparison>()
 const [pending,setPending]=useState(false),[error,setError]=useState('')
 const [checked,setChecked]=useState(false),[included,setIncluded]=useState(false)
 const [backup,setBackup]=useState(''),[complete,setComplete]=useState(false)
 const privateCount=privateItems(draft.document)
 async function load(message=''){
  setError(message)
  setPending(true)
  setState(undefined)
  try{
   const session=await outbox.verifyOwner()
   const path='projects/'+project.projectId
   const [cloud,list,base]=await Promise.all([
    request<Project>(path),request<{projects:Summary[]}>('projects'),
    request<{document:Design}>(path+'/revisions/'+draft.baseRevisionId).catch(()=>undefined)
   ])
   await outbox.verifyOwner()
   setState({cloud,full:list.projects.length>=session.limits.projects,base:base?.document})
  }catch{setError('Reconnect with the original account to compare the latest versions.')}
  finally{setPending(false)}
 }
 useEffect(()=>{
  const el=dialog.current!
  el.showModal()
  void load()
  return ()=>el.close()
 },[])
 async function saveCopy(){
  setPending(true)
  try{
   const result=await emergencyCopy(draft.document,outbox.media,included)
   if(!dialog.current?.open)return
   downloadRecovery(result.blob,result.complete)
   setComplete(result.complete)
   setChecked(false)
   setBackup(result.complete?'Check that your private file downloaded before continuing.':
    'Incomplete backup. Missing or omitted items — '+[...result.missing,...result.omitted].join(', ')+'. Keep this device copy.')
  }catch{setBackup('The file could not be created. Your edits are still here.')}
  finally{setPending(false)}
 }
 async function apply(choice:Choice){
  if(!state||state.full||pending||(choice==='cloud'&&!checked))return
  setPending(true)
  try{
   await outbox.resolveConflict(choice,draft,state.cloud)
   home()
  }catch(e){
   if(e instanceof Failure&&e.status===409){
    setChecked(false)
    await load('Another edit arrived. Compare the updated cloud version before continuing.')
   }else{
    if(e instanceof Failure&&e.status===429)setState({...state,full:true})
    setError(e instanceof Failure?e.message:'Could not finish. Keep this tab open and retry the same choice.')
   }
  }finally{setPending(false)}
 }
 return <dialog ref={dialog} className="conflict" aria-labelledby="conflict-heading" onCancel={event=>{
  event.preventDefault()
  if(!pending)close()
 }}>
  <header><h2 id="conflict-heading">Compare versions</h2><button disabled={pending} onClick={close}>Close</button></header>
  {error&&<p role="alert">{error}</p>}
  {pending&&<p role="status">Working…</p>}
  {!state&&!pending&&<button onClick={()=>void load()}>Retry comparison</button>}
  {state&&<>
   <p>{state.base?'Changes since your last shared save':'Differences between these versions. The earlier save is unavailable.'}</p>
   <div className="versions">
    <Details title="This device" version={draft.document} base={state.base??state.cloud.document}/>
    <Details title="Cloud" version={state.cloud.document} base={state.base??draft.document}/>
   </div>
   {state.full?<p role="alert">Workspace limit reached. Your edits are still here. Download a private backup and free space before choosing a version.</p>:
    <p><strong>Keep both</strong> creates a separate design. <strong>Use my version</strong> replaces the cloud copy after saving a checkpoint.</p>}
   <div className="conflict-actions">
    <button className="primary" disabled={pending||state.full} onClick={()=>void apply('both')}>Keep both</button>
    <button disabled={pending||state.full} onClick={()=>void apply('mine')}>Use my version</button>
   </div>
  </>}
  <section className="recovery-file">
   <h3>Private backup</h3>
   <p>Save this device’s edits before switching to the cloud copy. Keep the file off public websites.</p>
   {privateCount>0&&<label><input type="checkbox" disabled={pending} checked={included}
    onChange={e=>{setIncluded(e.target.checked);setComplete(false);setChecked(false);setBackup('')}}/>
    Include private notes and references ({privateCount})</label>}
   {backup&&<p role="status">{backup}</p>}
   {complete&&<label><input type="checkbox" disabled={pending} checked={checked} onChange={e=>setChecked(e.target.checked)}/>
     I saved my backup and want to replace this device copy.</label>}
   <div className="conflict-actions">
    <button disabled={pending} onClick={()=>void saveCopy()}>Download private backup</button>
    <button disabled={!state||state.full||pending||!checked} onClick={()=>void apply('cloud')}>Use cloud</button>
   </div>
  </section>
 </dialog>
}
