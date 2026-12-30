import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {addWork,copyWork,editNode,editWork,hasLockedAncestor,linkWork,nodeLocation,workPlacements,removeWork,unusedProjects,type DesignNode,type Snapshot} from '../document'
import {readPhoto,type LocalImage} from './media'
import {LinkPicker} from './Links'
import {focusCanvasNode} from './PageActions'
import type {Outbox} from './outbox'
import type {useEditor} from './useEditor'
import './work.css'

type Editor=ReturnType<typeof useEditor>
function WorkDialog({title,close,children}:{title:string,close:()=>void,children:ReactNode}){
 const dialog=useRef<HTMLDialogElement>(null)
 useLayoutEffect(()=>{dialog.current?.showModal()},[])
 return <dialog className="work-dialog" ref={dialog} aria-label={title} onCancel={close}>
  <header><h2>{title}</h2><button onClick={close}>Cancel</button></header>
  {children}
 </dialog>
}
export function WorkLibrary({editor}:{editor:Editor}){
 const [open,setOpen]=useState(false)
 const [error,setError]=useState('')
 const s=editor.state
 function run(action:()=>Snapshot){
  try{editor.command(action());setOpen(false);setError('')}
  catch{setError('Check the design size and try again.')}
 }
 const unused=unusedProjects(s.doc)
 return <>
  <button onClick={()=>setOpen(true)}>Project</button>
  {open&&<WorkDialog title="Add project" close={()=>setOpen(false)}>
   <button className="primary" onClick={()=>run(()=>addWork(s))}>New project</button>
   {!!unused.length&&<><strong>Unused projects</strong><small>Place one as a draft or delete its unused content.</small>
    {unused.map(r=><div className="work-unused" key={r.id}>
     <button onClick={()=>run(()=>addWork(s,r.id))}>Use {r.title}</button>
     <button onClick={()=>{if(confirm('Delete unused project “'+r.title+'”? No placements are affected.'))run(()=>removeWork(s,r.id,true))}}>Delete</button>
    </div>)}</>}
   {error&&<small role="alert">{error}</small>}
  </WorkDialog>}
 </>
}
type Props={editor:Editor,node:DesignNode,outbox:Outbox}
export function WorkSettings({editor,node:n,outbox}:Props){
 const s=editor.state,{doc}=s
 const r=doc.records[n.recordId??'']
 const [mode,setMode]=useState<'edit'|'link'|'remove'|'delete'>()
 const [target,setTarget]=useState(s.pageId)
 const [source,setSource]=useState('')
 const [error,setError]=useState('')
 const [file,setFile]=useState<LocalImage|null>()
 const [busy,setBusy]=useState(false)
 if(!r)return <p>Project content unavailable.</p>
 const uses=workPlacements(doc,r.id)
 const candidates=Object.values(doc.nodes).filter(node=>node.kind==='project'&&node.recordId&&node.recordId!==r.id)
 const other=doc.nodes[source]??candidates[0]
 const linked=doc.records[other?.recordId??'']
 const location=(id:string)=>doc.pages[nodeLocation(doc,id)!.pageId]
 function close(){setMode(undefined);setFile(undefined);setError('')}
 function run(action:()=>Snapshot){
  try{const next=action();editor.command(next);close()}
  catch(e){setError(e instanceof Error&&e.name==='Error'?e.message:'Check the project fields and available space.')}
 }
 const impact=uses.map((view,i)=><li key={view.id}>{location(view.id).name} · {view.layerName||'Placement '+(i+1)}{doc.private[view.id]?' · includes private notes':''}</li>)
 const included=n.state==='included'&&r.state==='included'
 return <div className="work-settings">
  <strong>{r.title}</strong>
  <small>{included?'Included on this page':'Draft project'} · {uses.length>1?'Linked in '+uses.length+' places':'Independent'}</small>
  {uses.length>1&&<><small>Content edits affect every linked placement, including those on other pages.</small>
   {uses.filter(v=>v.id!==n.id).map((v,i)=><button key={v.id} onClick={()=>{
     editor.goTo(location(v.id).id);editor.select(v.id);focusCanvasNode(v.id)
   }}>Go to {location(v.id).name} · {i+1}</button>)}</>}
  <button className="primary" onClick={()=>setMode('edit')}>Edit content</button>
  <label>Copy to page<select value={target} onChange={e=>setTarget(e.target.value)}>
   {doc.site.pageIds.map(id=><option key={id} value={id}>{doc.pages[id].name}</option>)}
  </select></label>
  <button onClick={()=>run(()=>copyWork(s,target))}>Duplicate independently</button>
  <button disabled={!candidates.length} onClick={()=>setMode('link')}>Link content</button>
  {uses.length>1&&<button onClick={()=>run(()=>copyWork(s,s.pageId,true))}>Unlink</button>}
  <strong>Style this block</strong>
  <label>Project layout<select value={n.layout.mode==='columns'?'columns':'stack'} disabled={hasLockedAncestor(doc,n.id)}
    onChange={e=>run(()=>editNode(s,{layout:{...n.layout,mode:e.target.value==='columns'?'columns':'stack'}}))}>
    <option value="stack">Card</option><option value="columns">Index row</option>
  </select></label>
  <LinkPicker key={JSON.stringify(n.link)} doc={doc} value={n.link} label="Details destination" onChange={link=>run(()=>editNode(s,{link}))}/>
  <button onClick={()=>setMode('remove')}>Remove from this block</button>
  <button onClick={()=>setMode('delete')}>Delete project</button>
  {!mode&&error&&<small role="alert">{error}</small>}
  {mode==='edit'&&<WorkDialog title="Edit project" close={close}>
   <form onSubmit={e=>{
    e.preventDefault()
    const form=new FormData(e.currentTarget)
    const field=(name:string)=>String(form.get(name)??'').trim()
    if(!field('title')){setError('Enter a project title.');return}
    run(()=>{
     const next=editWork(s,{title:field('title'),body:field('body')},{
      caption:field('caption'),alt:field('alt'),hideBody:!form.has('showBody'),state:form.has('include')?'included':'draft'
     },file)
     if(file)outbox.media.remember(file)
     return next
    })
   }}>
    <strong>{uses.length>1?'Shared content · '+uses.length+' placements':'Project content'}</strong>
    {uses.length>1&&<ul>{impact}</ul>}
    <label>Project title<input name="title" defaultValue={r.title} maxLength={150} required/></label>
    <label>Summary<textarea name="body" rows={3} defaultValue={r.body} maxLength={100000}/></label>
    <label>Project image<input type="file" accept="image/png,image/webp,image/jpeg" disabled={busy} onChange={async e=>{
     const image=e.target.files?.[0]
     if(!image)return
     setBusy(true);setError('');setFile(undefined)
     try{setFile(await readPhoto(image))}catch(err){setError(err instanceof Error?err.message:'Choose another image.')}
     finally{setBusy(false)}
    }}/></label>
    {(file||r.assetId&&file!==null)&&<button type="button" onClick={()=>setFile(null)}>Remove source image</button>}
    <strong>Only this placement</strong>
    <label className="check"><input name="showBody" type="checkbox" defaultChecked={!n.hideBody}/> Show summary</label>
    <label>Image description<input name="alt" defaultValue={n.alt}/></label>
    <label>Display caption<input name="caption" defaultValue={n.caption}/></label>
    <label className="check"><input name="include" type="checkbox" defaultChecked={included}/> Include this project in website</label>
    {error&&<small role="alert">{error}</small>}
    <button className="primary" disabled={busy}>{busy?'Reading image…':'Apply project'}</button>
   </form>
  </WorkDialog>}
  {mode==='link'&&linked&&<WorkDialog title="Compare project content" close={close}>
   <label>Source placement<select value={other.id} onChange={e=>setSource(e.target.value)}>
    {candidates.map((c,i)=><option value={c.id} key={c.id}>{location(c.id).name} · {doc.records[c.recordId!].title} · {i+1}</option>)}
   </select></label>
   <div className="work-compare">{[r,linked].map((item,index)=><div key={item.id}>
    <small>{index?'Source':'Current'}</small><strong>{item.title}</strong>
    {item.assetId&&<img src={outbox.media.src(item.assetId)} alt="Project image"/>}
    <p>{item.body||'No summary'}</p><small>{item.state==='included'?'Included record':'Draft record'}</small>
   </div>)}</div>
   <p>Use the source title, summary and image here. Future content edits will update linked placements. The crop, caption, description and destination stay local.</p>
   {error&&<small role="alert">{error}</small>}
   <button className="primary" onClick={()=>run(()=>linkWork(s,other.id))}>Confirm link</button>
  </WorkDialog>}
  {(mode==='remove'||mode==='delete')&&<WorkDialog title={mode==='delete'?'Delete project everywhere?':'Remove this placement?'} close={close}>
   <p>{mode==='delete'?'Delete “'+r.title+'” and every listed placement, including attached notes.':'Remove this placement and its notes. Keep the project content for reuse.'}</p>
   {mode==='delete'&&<ul>{impact}</ul>}
   {error&&<small role="alert">{error}</small>}
   <button onClick={()=>run(()=>removeWork(s,r.id,mode==='delete'))}>{mode==='delete'?'Delete everywhere':'Remove placement'}</button>
  </WorkDialog>}
 </div>
}
