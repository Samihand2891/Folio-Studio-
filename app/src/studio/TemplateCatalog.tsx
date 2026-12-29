import {useLayoutEffect,useMemo,useRef,useState} from 'react'
import {starterTemplates,type Design,type PageJump,type StarterTemplate} from '../document'
import {Site,siteCSS} from '../renderer'
import {PreviewSurface} from './Preview'
import './catalog.css'

// These are ordinary starter documents rendered at their authored desktop width.
// Inert keeps the miniature a single preview button, without visitor focus stops.
function TemplateMiniature({template}:{template:StarterTemplate}){
 const host=useRef<HTMLSpanElement>(null)
 const [scale,setScale]=useState(.3)
 const doc=useMemo(()=>{try{return template.create(template.name)}catch{return null}},[template])
 useLayoutEffect(()=>{
   const el=host.current!
   const measure=()=>setScale(el.clientWidth/1200)
   measure()
   const observer=new ResizeObserver(measure)
   observer.observe(el)
   return ()=>observer.disconnect()
 },[])
 return <span className="catalog-miniature" ref={host} aria-hidden="true" inert>
   {doc?<span className="catalog-miniature-sheet" style={{transform:`scale(${scale})`,background:doc.site.theme.background}}>
     <Site doc={doc} pageId={doc.site.homeId}/>
   </span>:<span className="catalog-miniature-fallback">{template.name}</span>}
 </span>
}

function CatalogPreview({template,disabled,close,create}:{template:StarterTemplate;disabled:boolean;close:()=>void;create:(doc:Design)=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [doc]=useState(()=>template.create(template.name))
 const [target,setTarget]=useState<PageJump>({pageId:doc.site.homeId})
 const [width,setWidth]=useState(1440)
 const [title,setTitle]=useState('')
 const [error,setError]=useState('')
 useLayoutEffect(()=>{const el=dialog.current!;el.showModal();return()=>el.close()},[])
 return <dialog className="catalog-preview" ref={dialog} aria-label={`${template.name} template preview`} onCancel={close}>
   <header className="catalog-preview-header">
     <div><small>Template preview</small><h2>{template.name}</h2></div>
     <div className="catalog-devices" role="group" aria-label="Template preview size">
       <button aria-pressed={width===1440} onClick={()=>setWidth(1440)}>Desktop</button>
       <button aria-pressed={width===390} onClick={()=>setWidth(390)}>Phone</button>
     </div>
     <button onClick={close}>Cancel</button>
   </header>
   <div className="catalog-preview-details">
     <p>{template.description} Everything is editable. Sample content stays out of website downloads until you include it.</p>
     <nav aria-label="Template pages">{doc.site.pageIds.map(id=><button key={id} aria-pressed={target.pageId===id} onClick={()=>setTarget({pageId:id})}>{doc.pages[id].name}</button>)}</nav>
   </div>
   <PreviewSurface doc={doc} target={target} navigate={setTarget} width={width} zoom="fit" media={()=>''}/>
   <form className="catalog-create" onSubmit={e=>{
     e.preventDefault()
     if(!title.trim()||disabled)return
     try{create(template.create(title.trim()))}catch{setError('This template could not be prepared. Try again or choose another template.')}
   }}>
     <div><strong>Make it yours</strong><small>Creates a separate private design. Your existing work stays as it is.</small></div>
     <label>Design name<input maxLength={150} required value={title} placeholder="My portfolio" onChange={e=>setTitle(e.target.value)} disabled={disabled}/></label>
     <button className="primary" disabled={disabled||!title.trim()}>Use this template</button>
     {disabled&&<small className="catalog-create-message">Design limit reached. Open a saved design to continue.</small>}
     {error&&<p className="catalog-create-message" role="alert">{error}</p>}
   </form>
 </dialog>
}

export function TemplateCatalog({disabled,create}:{disabled:boolean;create:(doc:Design)=>void}){
 const [query,setQuery]=useState('')
 const [category,setCategory]=useState('All')
 const [selected,setSelected]=useState<StarterTemplate|null>(null)
 const [error,setError]=useState('')
 const trigger=useRef<HTMLButtonElement|null>(null)
 const categories=['All',...new Set(starterTemplates.map(template=>template.category))]
 const search=query.trim().toLocaleLowerCase()
 const results=starterTemplates.filter(template=>(category==='All'||template.category===category)&&
   `${template.name} ${template.category} ${template.description}`.toLocaleLowerCase().includes(search))
 function close(){setSelected(null);requestAnimationFrame(()=>trigger.current?.focus())}
 return <section className="template-catalog" aria-labelledby="template-catalog-title">
   <style>{siteCSS}</style>
   <div className="catalog-heading"><div><small className="catalog-eyebrow">A starting point for your next idea</small><h2 id="template-catalog-title">Find your starting point</h2><p>Choose a design, explore it, then make every part your own.</p></div>
     <label className="catalog-search"><span>Search templates</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try portfolio or writing"/></label>
   </div>
   <div className="catalog-filter-row"><div className="catalog-filters" role="group" aria-label="Template category">{categories.map(item=><button key={item} aria-pressed={category===item} onClick={()=>setCategory(item)}>{item}</button>)}</div>
     <small role="status">{results.length} {results.length===1?'template':'templates'}</small>
   </div>
   {error&&<p role="alert">{error}</p>}
   <div className="catalog-grid">{results.map(template=><article className="catalog-card" key={template.id} data-template-id={template.id}>
     <TemplateMiniature template={template}/>
     <span className="catalog-card-title"><strong>{template.name}</strong><span aria-hidden="true">↗</span></span>
     <small className="catalog-category">{template.category}</small>
     <span className="catalog-description">{template.description}</span>
     <button className="catalog-explore" aria-label={`Explore ${template.name}`} onClick={e=>{
     try{template.create(template.name);trigger.current=e.currentTarget;setError('');setSelected(template)}catch{setError('This template is unavailable. Choose another template or start blank.')}
   }}>Explore template <span aria-hidden="true">→</span></button>
   </article>)}</div>
   {!results.length&&<div className="catalog-empty"><h3>No matching templates</h3><p>Try a different name or category.</p><button onClick={()=>{setQuery('');setCategory('All')}}>Clear filters</button></div>}
   {selected&&<CatalogPreview key={selected.id} template={selected} disabled={disabled} close={close} create={create}/>}
 </section>
}
