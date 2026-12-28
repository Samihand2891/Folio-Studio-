import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {
 addressChanges,addressSuggestion,anchor,changeHome,duplicatePage,moveSection,pageAddress,removalImpact,removeTarget,
 reorderPage,reorderSection,sectionTitle,setPageAddress,suggestSlug,type Snapshot,type DesignLink,type RemovalTarget
} from '../document'
import {LinkPicker} from './Links'
import type {useEditor} from './useEditor'

export function focusCanvasNode(nodeId:string){
 requestAnimationFrame(()=>{
   const target=document.querySelector<HTMLElement>('[data-folio-node="'+CSS.escape(nodeId)+'"]')
   if(!target)return
   target.scrollIntoView({block:'nearest'})
   target.focus({preventScroll:true})
 })
}

export function focusPage(pageId:string){
 requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-page-thumb="'+CSS.escape(pageId)+'"]')?.focus())
}

function Dialog({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useLayoutEffect(()=>{const element=ref.current!;element.showModal();return ()=>element.close()},[])
 return <dialog ref={ref} className="page-dialog" aria-label={title} onCancel={close}>
   <h2>{title}</h2>{children}
 </dialog>
}

function issue(error:unknown){
 const field=error&&typeof error==='object'&&'issues' in error?(error.issues as {message:string}[])?.[0]?.message:undefined
 return field||(error instanceof Error?error.message:'The change could not be applied.')
}

function RouteChanges({before,after}:{before:Snapshot;after:Snapshot}){
 const paths=addressChanges(before.doc,after.doc)
 if(!paths.length)return <p>Website addresses stay the same.</p>
 return <ul className="route-changes">{paths.map(path=><li key={path.id}>
   <strong>{path.name}</strong><code>{path.from} → {path.to}</code>
 </li>)}</ul>
}

type Operation='address'|'home'|'delete-page'|'move-section'|'delete-section'
export function PageActions({editor,id,sectionId}:{editor:ReturnType<typeof useEditor>;id:string;sectionId?:string}){
 const s=editor.state
 const d=s.doc
 const p=d.pages[id]
 const selected={...s,pageId:id,selected:sectionId}
 const [operation,open]=useState<Operation>()
 const [error,setError]=useState('')
 const seq=sectionId?p.sections:d.site.pageIds
 const index=seq.indexOf(sectionId??id)
 function close(){open(undefined)}
 function action(label:Operation){setError('');open(label)}
 function run(next:()=>Snapshot){
   try{
     const result=next()
     if(result===selected)return
     editor.command(result)
     if(result.selected)focusCanvasNode(result.selected)
     else focusPage(result.pageId)
     setError('')
     close()
   }catch(e){setError(issue(e))}
 }
 return <div className="page-actions">
   <div className="order-controls">
     <button disabled={index<=0} onClick={()=>run(()=>sectionId?reorderSection(selected,sectionId,-1):reorderPage(selected,id,-1))}>Move earlier</button>
     <button disabled={index>=seq.length-1} onClick={()=>run(()=>sectionId?reorderSection(selected,sectionId,1):reorderPage(selected,id,1))}>Move later</button>
   </div>
   {sectionId?<div className="order-controls">
     <button disabled={d.site.pageIds.length<2} onClick={()=>action('move-section')}>Move to page</button>
     <button onClick={()=>action('delete-section')}>Delete section</button>
   </div>:<>
     <button onClick={()=>action('address')}>Change address</button>
     <button disabled={d.site.pageIds.length>=30} onClick={()=>run(()=>duplicatePage(selected,id))}>Duplicate page</button>
     {id!==d.site.homeId&&<button disabled={!!p.parentId} onClick={()=>action('home')}>Set as Home</button>}
     {id===d.site.homeId&&<small>Choose another top-level Home before deleting this page.</small>}
     <button disabled={id===d.site.homeId} onClick={()=>action('delete-page')}>Delete page</button>
   </>}
   {error&&!operation&&<small role="alert">{error}</small>}
   {operation==='address'&&<AddressDialog before={selected} close={close} error={error} run={run}/>}
   {operation==='home'&&<HomeDialog before={selected} close={close} error={error} run={run}/>}
   {sectionId&&operation==='move-section'&&
     <MoveDialog before={selected} sectionId={sectionId} close={close} error={error} run={run}/>}
   {(operation==='delete-page'||operation==='delete-section')&&
     <RemovalDialog before={selected} target={sectionId?{kind:'section',id:sectionId}:{kind:'page',id}} close={close} error={error} run={run}/>}
 </div>
}

type DialogProps={before:Snapshot;close:()=>void;error:string;run:(next:()=>Snapshot)=>void}
function Footer({close,children}:{close:()=>void;children:ReactNode}){
 return <footer><button type="button" autoFocus onClick={close}>Cancel</button>{children}</footer>
}

function AddressDialog({before,close,error,run}:DialogProps){
 const d=before.doc,p=d.pages[before.pageId]
 const [slug,setSlug]=useState(p.slug)
 const [parent,setParent]=useState(p.parentId??'')
 let next:Snapshot|undefined, problem=''
 try{next=setPageAddress(before,p.id,slug,parent||undefined)}catch(e){problem=issue(e)}
 const suggested=addressSuggestion(d,p.id,slug,parent||undefined)
 const isDescendant=(id:string)=>{
   for(let cursor:string|undefined=id;cursor;cursor=d.pages[cursor].parentId)if(cursor===p.id)return true
   return false
 }
 return <Dialog title={'Change address · '+p.name} close={close}>
   <label>Page address<input value={slug} maxLength={64} onChange={e=>setSlug(e.currentTarget.value)}/></label>
   {p.id!==d.site.homeId&&<label>Parent page<select value={parent} onChange={e=>setParent(e.currentTarget.value)}>
     <option value="">Top level</option>
     {d.site.pageIds.filter(id=>!isDescendant(id)).map(id=>
       <option key={id} value={id}>{d.pages[id].name} ({pageAddress(d,id)})</option>)}
   </select></label>}
   {problem&&<p role="alert">{problem}</p>}
   {problem&&suggested!==slug&&<button onClick={()=>setSlug(suggested)}>Use {suggested}</button>}
   {next&&<RouteChanges before={before} after={next}/>}
   <small>Links inside this design follow the page. Previously downloaded copies keep their addresses.</small>
   {error&&<p role="alert">{error}</p>}
   <Footer close={close}><button className="primary" disabled={!next||(slug===p.slug&&parent===(p.parentId??''))}
     onClick={()=>next&&run(()=>next)}>Apply address</button></Footer>
 </Dialog>
}

function HomeDialog({before,close,error,run}:DialogProps){
 let next:Snapshot|undefined,problem=''
 try{next=changeHome(before,before.pageId)}catch(e){problem=issue(e)}
 return <Dialog title={'Set Home · '+before.doc.pages[before.pageId].name} close={close}>
   {next&&<RouteChanges before={before} after={next}/>}
   <p>The new Home is included in the website. Internal links keep their target.</p>
   {(problem||error)&&<p role="alert">{problem||error}</p>}
   <Footer close={close}><button className="primary" disabled={!next} onClick={()=>next&&run(()=>next)}>Set Home</button></Footer>
 </Dialog>
}

function MoveDialog({before,sectionId,close,error,run}:DialogProps&{sectionId:string}){
 const d=before.doc
 const [target,setTarget]=useState(d.site.pageIds.find(id=>id!==before.pageId)??'')
 const [newAnchor,setAnchor]=useState('')
 let next:Snapshot|undefined, problem=''
 try{next=moveSection(before,sectionId,target,newAnchor||undefined)}catch(e){problem=issue(e)}
 const label=sectionTitle(d,sectionId)
 const taken=d.pages[target]?.sections.map(id=>anchor(d,id))??[]
 return <Dialog title={'Move section · '+label} close={close}>
   <label>Destination page<select value={target} onChange={e=>{setTarget(e.currentTarget.value);setAnchor('')}}>
     {d.site.pageIds.filter(id=>id!==before.pageId).map(id=><option key={id} value={id}>{d.pages[id].name}</option>)}
   </select></label>
   {(problem.includes('address')||newAnchor)&&<label>Section address<input value={newAnchor} maxLength={64} onChange={e=>setAnchor(e.currentTarget.value)}/></label>}
   {problem.includes('address')&&<button onClick={()=>setAnchor(suggestSlug(label,taken,'section'))}>Use available section address</button>}
   {next&&<p><code>{pageAddress(d,before.pageId)}#{anchor(d,sectionId)} → {pageAddress(next.doc,target)}#{anchor(next.doc,sectionId)}</code></p>}
   <small>The section moves to the end of the destination page. Its links and private notes move with it.</small>
   {(problem||error)&&<p role="alert">{problem||error}</p>}
   <Footer close={close}><button className="primary" disabled={!next} onClick={()=>next&&run(()=>next)}>Move section</button></Footer>
 </Dialog>
}

function RemovalDialog({before,target,close,error,run}:DialogProps&{target:RemovalTarget}){
 const d=before.doc
 const title=target.kind==='page'?d.pages[target.id].name:sectionTitle(d,target.id)
 const [replacement,setReplacement]=useState<DesignLink>()
 let impact:ReturnType<typeof removalImpact>|undefined, problem=''
 try{impact=removalImpact(d,target)}catch(e){problem=issue(e)}
 const button=target.kind==='page'?'Delete page':'Delete section'
 return <Dialog title={button+' · '+title} close={close}>
   {impact&&<>
     {impact.pages.size>1&&<p>Also removes nested pages {Array.from(impact.pages).filter(id=>id!==target.id).map(id=>d.pages[id].name).join(', ')}.</p>}
     {impact.pages.size>1&&<p>To keep a nested page, cancel here. Open that page and use Change address to choose another parent.</p>}
     {impact.links.length?<>
       <p>These links need another destination or will be removed.</p>
       <ul>{impact.links.map(link=><li key={link.nodeId}>{d.pages[link.pageId].name} · {link.label}</li>)}</ul>
       <LinkPicker doc={d} value={replacement} onChange={setReplacement}
         label="Replacement destination" excludePages={impact.pages} excludeSections={impact.sections}/>
       <small>Removing links keeps the text. Buttons without a destination stay on the canvas for repair.</small>
     </>:<p>No other links point here.</p>}
     <p>You can undo this change in the editor.</p>
   </>}
   {(problem||error)&&<p role="alert">{problem||error}</p>}
   <Footer close={close}>
     {!!impact?.links.length&&<button type="button" onClick={()=>run(()=>removeTarget(before,target))}>Remove links and delete</button>}
     {replacement&&impact?.links.length?
       <button className="primary" type="button" onClick={()=>run(()=>removeTarget(before,target,replacement))}>Retarget and delete</button>:
       !impact?.links.length&&<button className="primary" type="button" disabled={!impact}
         onClick={()=>run(()=>removeTarget(before,target))}>{button}</button>}
   </Footer>
 </Dialog>
}
