import {useEffect,useRef,useState} from 'react'
import {privateItems} from './emergency'
import {embedded,owner,readBackup,verify,type Envelope} from './backup'
import {Failure,request,write,type Session} from './api'
import {Site,siteCSS} from '../renderer'
import './recovery.css'
type Inspection={id:string,title:string,pages:number,records:number,privateItems:number,bytes:number,missing:string[],expiresAt:number}
export function ImportBackup({session,close,opened}:{session:Session,close:()=>void,opened:(id:string)=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [backup,setBackup]=useState<Envelope>(),[files,setFiles]=useState<Record<string,File>>({})
 const [consent,setConsent]=useState(false),[partial,setPartial]=useState(false),[confirm,setConfirm]=useState(false)
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[progress,setProgress]=useState('')
 const [inspection,setInspection]=useState<Inspection>(),[created,setCreated]=useState<string>()
 const stageKey=useRef(crypto.randomUUID()),confirmKey=useRef(crypto.randomUUID())
 const privateCount=backup?privateItems(backup.document):0
 useEffect(()=>{dialog.current!.showModal()},[])
 const fail=(e:unknown)=>setError(e instanceof Failure?e.message:e instanceof Error?e.message:'Could not import this backup. Keep your original files and retry.')
 async function choose(file?:File){
  if(!file)return
  setBusy(true);setError('')
  try{setBackup(await readBackup(file));setFiles({});setConsent(false);setPartial(false);setConfirm(false);stageKey.current=crypto.randomUUID();confirmKey.current=crypto.randomUUID()}
  catch(e){setBackup(undefined);fail(e)}finally{setBusy(false)}
 }
 async function cancel(){
  setBusy(true);setError('')
  try{
   if(inspection&&!created)await write('imports/'+inspection.id,await owner(session),undefined,'DELETE')
   close()
  }catch(e){fail(e)}finally{setBusy(false)}
 }
 async function inspect(){
  if(!backup)return
  setBusy(true);setError('')
  try{
   const active=await owner(session)
   let next=inspection??await write<Inspection>('imports',active,{version:2,kind:'folio-backup',document:backup.document,includePrivate:consent,mutationId:stageKey.current})
   setInspection(next)
   for(const key of next.missing){
    const asset=backup.document.assets[key]
    const blob=files[key]??(backup.files[key]?embedded(backup.files[key],asset):undefined)
    if(!blob)continue
    setProgress('Verifying '+key)
    await verify(blob,asset)
    const current=await owner(session)
    next=await request<Inspection>('imports/'+next.id+'/files/'+key,{method:'PUT',headers:{'Content-Type':'application/octet-stream','X-Folio-CSRF':current.csrf},body:blob})
    setInspection(next)
   }
   setProgress('Inspection complete')
  }catch(e){fail(e)}finally{setBusy(false)}
 }
 async function restore(){
  if(!inspection)return
  setBusy(true);setError('')
  try{
   const result=await write<{projectId:string}>('imports/'+inspection.id+'/confirm',await owner(session),{mutationId:confirmKey.current})
   setCreated(result.projectId)
   setProgress('New private design created')
  }catch(e){fail(e)}finally{setBusy(false)}
 }
 return <dialog ref={dialog} className="recovery-dialog" aria-labelledby="import-title" onCancel={e=>{e.preventDefault();if(!busy)void cancel()}}>
  <header><h2 id="import-title">Restore private backup</h2><button disabled={busy} onClick={()=>void cancel()}>{created?'Close restore':'Cancel restore'}</button></header>
  <p>Restore a version 2 backup into a new private design in this workspace. Existing designs stay intact. Nothing is published.</p>
  {!inspection&&<label>Folio backup or manifest<input disabled={busy} type="file" accept=".json,.folio.json,application/json" onChange={e=>void choose(e.target.files?.[0])}/></label>}
  {error&&<p role="alert">{error}</p>}
  {inspection&&!created&&<p>If confirmation lost its response, retry Confirm restore to recover the same design receipt. You can leave without cancelling; staged files expire after 24 hours. Keep your original backup.</p>}
  <button disabled={busy} onClick={close}>Leave restore without cancelling</button>
  {backup&&<>
   <p>{backup.document.site.title} · {backup.document.site.pageIds.length} pages · {Object.keys(backup.document.assets).length} media · {privateCount} private items</p>
   <style>{siteCSS}</style>
   <div className="recovery-preview" aria-label="Backup content preview" inert><Site doc={backup.document} pageId={backup.document.site.homeId}/></div>
   <p>Preview uses media placeholders. Original files are verified before confirmation.</p>
   {privateCount>0&&<label><input type="checkbox" checked={consent} disabled={busy||!!inspection} onChange={e=>setConsent(e.target.checked)}/>I consent to restoring private notes and references into this workspace</label>}
   {!backup.complete&&<><p>This source reports an incomplete copy: {backup.missing.length} missing files and {backup.omitted.length} omissions. Omitted material cannot be recovered from this file.</p>
    <label><input type="checkbox" checked={partial} disabled={busy||!!inspection} onChange={e=>setPartial(e.target.checked)}/>I understand this copy may omit material and will keep my original recovery</label></>}
   <label>Separate media files<input multiple type="file" disabled={busy||!!created} accept="image/png,image/jpeg,image/webp" onChange={e=>{
    const selected={...files}
    for(const file of Array.from(e.target.files??[])){
     const key=/^(asset-[1-9][0-9]*)\.(png|jpe?g|webp)$/.exec(file.name)?.[1]
     if(key&&backup.document.assets[key])selected[key]=file
    }
    setFiles(selected)
   }}/></label>
   {Object.keys(files).length>0&&<p>{Object.keys(files).length} separate media selected</p>}
   <p role="status">{busy?progress||'Working…':progress}</p>
   {!created&&<button disabled={busy||(privateCount>0&&!consent)||(!backup.complete&&!partial)} onClick={()=>void inspect()}>{inspection?'Retry media inspection':'Inspect backup'}</button>}
   {inspection&&!created&&<>
    <p>{inspection.pages} pages · {inspection.records} records · {inspection.privateItems} private items · {inspection.missing.length} files still required</p>
    {!!inspection.missing.length&&<p>Required: {inspection.missing.join(', ')}. Select those original files, then retry inspection.</p>}
    <label><input type="checkbox" disabled={busy||!!inspection.missing.length} checked={confirm} onChange={e=>setConfirm(e.target.checked)}/>Create a separate private design from this inspected backup</label>
    <button className="primary" disabled={busy||!confirm||!!inspection.missing.length} onClick={()=>void restore()}>Confirm restore</button>
   </>}
   {created&&<><p role="status">Restored as a new private design.</p><button onClick={()=>opened(created)}>Open restored design</button></>}
  </>}
 </dialog>
}
