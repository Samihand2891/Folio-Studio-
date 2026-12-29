import {useEffect,useRef,useState} from 'react'
import type {Design} from '../document'
import {emergencyCopy,privateItems} from './emergency'
import {download,extension,original,owner,portable,type Envelope} from './backup'
import type {Outbox} from './outbox'
import {write,type Session} from './api'
import {embedded,readBackup,verify} from './backup'
import './recovery.css'
export function Backup({doc,outbox,session,projectId,close}:{doc:Design,outbox:Outbox,session:Session,projectId:string,close:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [include,setInclude]=useState(false),[segmented,setSegmented]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const [result,setResult]=useState<{blob:Blob,complete:boolean,missing:string[],omitted:string[]}>()
 const plan=portable(doc,include)
 const [done,setDone]=useState<string[]>([]),[missing,setMissing]=useState<string[]>([]),[kept,setKept]=useState(false)
 useEffect(()=>{dialog.current!.showModal()},[])
 const change=()=>{setResult(undefined);setDone([]);setMissing([]);setKept(false);setError('')}
 async function prepare(){
  setBusy(true);setError('');setResult(undefined)
  try{setResult(await emergencyCopy(doc,outbox.media,include))}catch{setError('Could not prepare this backup. Your draft is still open.')}
  finally{setBusy(false)}
 }
 async function saved(){
  setBusy(true);setError('');setResult(undefined)
  try{
   const active=await owner(session)
   const envelope=await write<Envelope>('projects/'+projectId+'/backup',active,{revisionId:outbox.draft.baseRevisionId,includePrivate:include,segmented:false})
   const blob=new Blob([JSON.stringify(envelope)],{type:'application/json'})
   const checked=await readBackup(new File([blob],'backup.folio.json'))
   for(const [key,value] of Object.entries(checked.files))await verify(embedded(value,checked.document.assets[key]),checked.document.assets[key])
   setResult({blob,complete:checked.complete&&!checked.missing.length&&!checked.omitted.length,missing:checked.missing,omitted:checked.omitted})
  }catch(e){setError(e instanceof Error?e.message:'Saved backup unavailable. Try the device copy or separate files.')}
  finally{setBusy(false)}
 }
 async function part(id:string,key:string){
  setBusy(true);setError('')
  try{
   // Local originals remain usable offline; remote reads are authenticated and verified.
   if(!outbox.media.blob(id))await owner(session)
   const blob=await original(id,outbox.media,doc.assets[id])
   download(blob,key+'.'+extension(doc.assets[id]));setKept(false);setDone(old=>[...new Set([...old,key])]);setMissing(old=>old.filter(k=>k!==key))
  }catch{setMissing(old=>[...new Set([...old,key])]);setError('Original unavailable: '+key+'. Keep this device copy and retry after reconnecting.')}
  finally{setBusy(false)}
 }
 const complete=done.length===plan.ids.size&&(!plan.ids.size||kept)&&!missing.length&&!plan.omitted.length
 const manifest:Envelope={version:2,kind:'folio-backup',document:plan.document,files:{},segmented:true,complete,missing:[...plan.ids.values()].filter(key=>!done.includes(key)),omitted:plan.omitted}
 return <dialog ref={dialog} className="recovery-dialog" aria-labelledby="backup-title" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
  <header><h2 id="backup-title">Export private backup</h2><button disabled={busy} onClick={close}>Close backup</button></header>
  <p>This editable recovery copy is private. Keep it off public website hosts. Website ZIP is available separately in Review.</p>
  <p>{doc.site.title} · Current device draft · {outbox.pending?'Unsynced changes included':'Saved content'}</p>
  <label><input type="checkbox" disabled={busy} checked={include} onChange={e=>{setInclude(e.target.checked);change()}}/>Include private notes and references ({privateItems(doc)})</label>
  <label><input type="checkbox" disabled={busy} checked={segmented} onChange={e=>{setSegmented(e.target.checked);change()}}/>Separate manifest and media files</label>
  <p>Choose separate files for large designs. Each original is verified and downloaded individually. Keep every file together.</p>
  {error&&<p role="alert">{error}</p>}
  {segmented?<>
   <ul>{[...plan.ids].map(([id,key])=><li key={key}><span>{key} · {Math.ceil(doc.assets[id].bytes/1024)} KiB · {done.includes(key)?'Download requested':missing.includes(key)?'Missing':'Required'}</span><button disabled={busy} onClick={()=>void part(id,key)}>Download {key}</button></li>)}</ul>
   <p role="status">{complete?'Complete recovery set prepared':'Incomplete recovery set'} · {done.length} of {plan.ids.size} media download requests · {plan.omitted.length} private omissions</p>
   <p>Download requests do not prove the browser saved your files. Open each file and check that it is intact before relying on this set.</p>
   {!!plan.ids.size&&<label><input type="checkbox" checked={kept} disabled={busy||done.length!==plan.ids.size||!!missing.length} onChange={e=>setKept(e.target.checked)}/>I checked that every requested media file was saved and opens correctly</label>}
   <button disabled={busy} onClick={()=>download(new Blob([JSON.stringify(manifest)],{type:'application/json'}),complete?'private-manifest.folio.json':'incomplete-manifest.folio.json')}>Download manifest</button>
  </>:<>
   <button disabled={busy} onClick={()=>void prepare()}>{busy?'Preparing backup…':'Prepare device backup'}</button>
   <button disabled={busy||outbox.pending||!navigator.onLine} onClick={()=>void saved()}>Prepare cloud backup</button>
   {result&&<><p role="status">{result.complete?'Complete backup':'Incomplete backup'} · {result.missing.length} missing files · {result.omitted.length} omissions</p>
    {!!result.missing.length&&<p>Missing: {result.missing.join(', ')}. Try separate files or reconnect.</p>}
    {!!result.omitted.length&&<p>Omitted: {result.omitted.join(', ')}.</p>}
    <button onClick={()=>download(result.blob,result.complete?'private-recovery.folio.json':'incomplete-recovery.folio.json')}>Download {result.complete?'private':'incomplete'} backup</button></>}
  </>}
  <p>A partial copy cannot replace your device recovery. Nothing here discards edits or publishes a website.</p>
 </dialog>
}
