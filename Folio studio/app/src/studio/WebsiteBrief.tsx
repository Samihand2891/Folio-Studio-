import {useEffect,useRef,useState} from 'react'
import type {Design} from '../document'
import {initialPlan,outline,routeErrors,type WebsitePlan} from './websiteBrief'
import './websiteBrief.css'
export function WebsiteBrief({doc,pageId,selected,saved,save,clear,close}:{doc:Design,pageId:string,selected?:string,saved?:WebsitePlan,save:(plan:WebsitePlan)=>void,clear:()=>void,close:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [plan,setPlan]=useState<WebsitePlan>(()=>structuredClone(saved??initialPlan(doc)))
 const [preview,setPreview]=useState(false)
 const [message,setMessage]=useState('')
 useEffect(()=>{const prior=document.activeElement as HTMLElement|null;dialog.current!.showModal();return ()=>prior?.focus()},[])
 const update=(change:Partial<WebsitePlan>)=>{setPlan(p=>({...p,...change}));setPreview(false);setMessage('')}
 const errors=routeErrors(plan.routes)
 const scopeName=plan.scope==='site'?'Whole site':doc.pages[plan.scope]?.name||doc.nodes[plan.scope]?.layerName||doc.nodes[plan.scope]?.kind||'Unavailable selection'
 const choices=[{id:'palette',name:'Site colors'},{id:'phone',name:'Deliberate phone arrangements'},...Object.values(doc.nodes).filter(n=>n.kind==='image'||n.kind==='group'||n.id===selected).map(n=>({id:n.id,name:(n.layerName||n.kind)+' · '+n.id.slice(0,8)}))]
 const locked=Object.values(doc.nodes).filter(n=>n.locked)
 return <dialog ref={dialog} className="website-brief" aria-labelledby="website-brief-title" onCancel={e=>{e.preventDefault();close()}}>
  <header><div><small>PRIVATE · WEBSITE PLANNING</small><h2 id="website-brief-title">Describe your website</h2></div><button onClick={close}>Cancel planning</button></header>
  <p>Use your outline to plan what visitors can do. This planning tool does not build or change your website.</p>
  <p className="brief-privacy">Kept only in this open editor’s memory when you choose Keep plan. Leaving or reloading the editor clears it. The brief is excluded from website files, thumbnails, diagnostics and backups. Nothing is sent to a provider.</p>
  <div className="brief-columns"><section aria-label="Feature brief">
   <label>Request scope<select value={plan.scope} onChange={e=>update({scope:e.target.value,routes:outline(doc,e.target.value)})}><option value="site">Whole site</option><option value={pageId}>Current page · {doc.pages[pageId].name}</option>{selected&&<option value={selected}>Selected {doc.nodes[selected]?.kind}</option>}</select></label>
   <label>What should visitors be able to do?<textarea maxLength={8000} rows={6} value={plan.brief} onChange={e=>update({brief:e.target.value})} placeholder="Describe the experience, desired style and features…"/></label>
   <label>Who is this for?<input maxLength={300} value={plan.audience} onChange={e=>update({audience:e.target.value})}/></label>
   <label>Primary visitor action<input maxLength={300} value={plan.action} onChange={e=>update({action:e.target.value})}/></label>
   <fieldset><legend>Protected choices</legend><p>Existing locks, facts, links, exclusions and content sharing must be preserved. Add choices to protect in a future build.</p>{choices.map(c=><label key={c.id}><input type="checkbox" checked={plan.protected.includes(c.id)} onChange={e=>update({protected:e.target.checked?[...plan.protected,c.id]:plan.protected.filter(id=>id!==c.id)})}/>{c.name}</label>)}{!!locked.length&&<p>{locked.length} locked items are always protected.</p>}</fieldset>
  </section><section aria-label="Proposed site map">
   <h3>Outline → proposed destinations</h3><p>Starting assumptions from the current outline. Correct whether each item becomes a page, section or repeated content. A board does not have to become a page.</p>
   {!plan.routes.length&&<p>No mapped content in this scope yet. Add a proposed destination below.</p>}
   {plan.routes.map((row,i)=><fieldset key={row.id}><legend>Destination {i+1}</legend><label>Destination name {i+1}<input maxLength={150} value={row.title} onChange={e=>update({routes:plan.routes.map((r,j)=>j===i?{...r,title:e.target.value}:r)})}/></label><label>Destination type {i+1}<select value={row.kind} onChange={e=>update({routes:plan.routes.map((r,j)=>j===i?{...r,kind:e.target.value as typeof r.kind}:r)})}><option value="route">Page with shareable address</option><option value="section">Section on a page</option><option value="repeat">Repeated content</option></select></label><label>Proposed path {i+1}<input maxLength={240} value={row.destination} onChange={e=>update({routes:plan.routes.map((r,j)=>j===i?{...r,destination:e.target.value}:r)})}/></label><button onClick={()=>update({routes:plan.routes.filter((_,j)=>j!==i)})}>Remove destination {i+1}</button></fieldset>)}
   <button disabled={plan.routes.length>=60} onClick={()=>update({routes:[...plan.routes,{id:crypto.randomUUID(),title:'New destination',kind:'route',destination:'/new-page/'}]})}>Add proposed destination</button>
  </section></div>
  {!!errors.length&&<p role="alert">{errors.join(' ')}</p>}
  <footer><button disabled={!plan.brief.trim()||!!errors.length} onClick={()=>setPreview(true)}>Preview planning map</button><button className="primary" disabled={!plan.brief.trim()||!!errors.length} onClick={()=>{save(plan);close()}}>Keep plan in this editor</button><button onClick={()=>{clear();setPlan(initialPlan(doc));setPreview(false);setMessage('Private plan cleared from this editor.')}}>Clear private plan</button></footer>
  {message&&<p role="status">{message}</p>}
  {preview&&<section className="brief-plan" aria-label="Planning-only preview"><h3>Planning-only preview · synthetic plan</h3><p>This is your edited outline map, not a generated or working website. No features are ready to try.</p><dl><dt>Scope</dt><dd>{scopeName}</dd><dt>Audience</dt><dd>{plan.audience||'Needs input'}</dd><dt>Primary action</dt><dd>{plan.action||'Needs input'}</dd><dt>Requested experience</dt><dd>{plan.brief}</dd></dl><ul>{plan.routes.map(row=><li key={row.id}>{row.title} → <code>{row.destination}</code> · {row.kind==='route'?'Page':row.kind==='section'?'Section':'Repeated content'} · Planned only</li>)}</ul><p>Protected: {plan.protected.length} choices plus existing locks. Interactions, detail links and return paths still need implementation and testing. Contact destinations need confirmation. Service-dependent features remain unresolved until separately supported and authorized.</p></section>}
 </dialog>
}
