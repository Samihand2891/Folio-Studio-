import {EntrySettings} from './Writing'
import {flowLeaves} from '../document'
import {useRef,useState} from 'react'
import {addPage,editPage,editNode,sectionTitle,suggestSlug,type Snapshot} from '../document'
import {pageAddress,reorderPage} from '../document'
import {PageActions,focusCanvasNode} from './PageActions'
import {LinkPicker} from './Links'
import type {useEditor} from './useEditor'
import './pages.css'

type Editor=ReturnType<typeof useEditor>
export function Pages({editor,close,media}:{editor:Editor,close:()=>void,media:(id:string)=>string}){
 const {doc,pageId}=editor.state
 const dialog=useRef<HTMLDialogElement>(null)
 const [name,setName]=useState('')
 const [error,setError]=useState('')
 return <>
   {doc.site.pageIds.map((id,i)=>{
     const p=doc.pages[id]
     return <div className="page-thumb-group" key={id}><button className="thumb" data-page-thumb={id} aria-label={'Open page '+p.name} aria-current={pageId===id?'page':undefined}
       onClick={()=>{editor.goTo(id);close()}}>
       <span className="mini" aria-hidden="true">{flowLeaves(doc,p.sections.filter(id=>doc.nodes[id].children.length)).map(k=>
         <span key={k}>{doc.nodes[k].kind==='image'&&doc.nodes[k].assetId?
           <img src={media(doc.nodes[k].assetId!)} alt="" style={{maxHeight:54,maxWidth:'100%'}}/>:
           doc.records[doc.nodes[k].recordId??'']?.title||doc.nodes[k].text||doc.nodes[k].kind}</span>)}</span>
       {String(i+1).padStart(2,'0')} · {p.name}{id===doc.site.homeId?' ⌂':''}{p.state!=='included'&&' · '+p.state}
     </button>
       {id===pageId&&p.sections.length>0&&<ul className="page-section-list" aria-label={p.name+' sections'}>
         {p.sections.map(sectionId=><li key={sectionId}><button aria-pressed={editor.state.selected===sectionId}
           onClick={()=>{editor.select(sectionId);close();focusCanvasNode(sectionId)}}>{sectionTitle(doc,sectionId)}</button></li>)}
       </ul>}
     </div>
   })}
   <button className="add-page" disabled={doc.site.pageIds.length>=30} onClick={()=>dialog.current?.showModal()}>＋ Add page</button>
   {doc.site.pageIds.length>=30&&<p>30 page limit reached</p>}
   <dialog ref={dialog} aria-labelledby="add-page">
     <form onSubmit={e=>{
       e.preventDefault()
       if(!name.trim())return
       try{
         editor.command(addPage(editor.state,name,crypto.randomUUID()))
         setName('');setError('');dialog.current?.close();close()
       }catch{setError('Unable to add a page. Check the design size.')}
     }}>
       <h2 id="add-page">Add page</h2>
       <label>Page name<input required autoFocus maxLength={150} value={name} onChange={e=>setName(e.target.value)}/></label>
       <small>Included in navigation. You can change this in Design.</small>
       {error&&<p role="alert">{error}</p>}
       <footer><button type="button" onClick={()=>dialog.current?.close()}>Cancel</button>
         <button className="primary" disabled={!name.trim()}>Create page</button></footer>
     </form>
   </dialog>
 </>
}
function Field({label,value,apply}:{label:string,value:string,apply:(v:string)=>void}){
 const [error,setError]=useState(false)
 return <label>{label}<input key={value} defaultValue={value} maxLength={150} onBlur={e=>{
   const v=e.currentTarget.value.trim()
   if(!v||v===value){e.currentTarget.value=value;setError(false);return}
   try{apply(v);setError(false)}catch{e.currentTarget.value=value;setError(true)}
 }} onKeyDown={e=>{
   if(e.nativeEvent.isComposing)return
   if(e.key==='Escape'){e.currentTarget.value=value;e.currentTarget.blur()}
   if(e.key==='Enter')e.currentTarget.blur()
 }}/>{error&&<small role="alert">Could not apply. Check the value and try again.</small>}</label>
}
export function PageSettings({editor}:{editor:Editor}){
 const s=editor.state,{doc:d,pageId,selected}=s
 const p=d.pages[pageId]
 const n=selected?d.nodes[selected]:undefined
 const run=(next:Snapshot)=>editor.command(next)
 if(n?.kind==='section')return <>
   <Field label="Section name" value={n.text??''} apply={text=>run(editNode(s,{text,anchor:n.anchor||suggestSlug(text,p.sections.map(k=>d.nodes[k].anchor??''),'section')}))}/>
   <small>{n.anchor?'#'+n.anchor:'Name this section to give it an address.'}</small>
   <PageActions editor={editor} id={pageId} sectionId={n.id}/>
 </>
 if(n?.kind==='link'){
   const link=n.link
   return <>
     <Field label="Button label" value={n.text??''} apply={text=>run(editNode(s,{text}))}/>
     <LinkPicker doc={d} value={link} onChange={value=>run(editNode(s,{link:value??{kind:'unresolved',label:'Choose a destination'}}))}/>
   </>
 }
 if(n)return null
 return <>
   <Field label="Page name" value={p.name} apply={name=>run(editPage(s,{name}))}/>
   <EntrySettings editor={editor}/>
   <small>Address</small><span>{pageAddress(d,pageId)}</span>
   <label className="check"><input type="checkbox" checked={d.site.navigation.includes(pageId)}
     onChange={e=>run(editPage(s,{},e.target.checked))}/> Show in navigation</label>
   {pageId!==d.site.homeId&&<label className="check"><input type="checkbox" checked={p.state==='included'}
     onChange={e=>run(editPage(s,{state:e.target.checked?'included':'draft'}))}/> Include in website</label>}
   {d.site.navigation.includes(pageId)&&<>
     <Field label="Navigation label" value={d.site.navigationLabels?.[pageId]??p.name} apply={name=>{
       const doc=structuredClone(d)
       doc.site.navigationLabels={...doc.site.navigationLabels,[pageId]:name}
       run(editPage({...s,doc},{}))
     }}/>
     <div className="order-controls">
       <button disabled={d.site.navigation.indexOf(pageId)<=0} onClick={()=>run(reorderPage(s,pageId,-1,true))}>Earlier in menu</button>
       <button disabled={d.site.navigation.indexOf(pageId)>=d.site.navigation.length-1} onClick={()=>run(reorderPage(s,pageId,1,true))}>Later in menu</button>
     </div>
     <small>Removing an item from the menu keeps its page available by link.</small>
   </>}
   <PageActions editor={editor} id={pageId}/>
   {p.state!=='included'&&<small>Draft only. You can visit it in Preview.</small>}
 </>
}

