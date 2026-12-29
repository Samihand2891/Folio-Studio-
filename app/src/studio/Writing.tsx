import {useLayoutEffect,useRef,useState} from 'react'
import {addEntry,editNode,editPage,writingStarter,type Design,type PageJump} from '../document'
import {PreviewSurface} from './Preview'
import type {useEditor} from './useEditor'
import './writing.css'

type Editor=ReturnType<typeof useEditor>
export function WritingCard({disabled,create}:{disabled:boolean;create:(document:Design)=>void}){
 const [show,setShow]=useState(false)
 return <>
   <button className="design writing" disabled={disabled} aria-label="Preview Writing" onClick={()=>setShow(true)}>
     <span className="cover" aria-hidden="true"><span className="paper">Writing<i/><i/><i/></span></span>
     <strong>Writing</strong><small>Introduction and dated entries</small>
   </button>
   {show&&<StarterPreview close={()=>setShow(false)} create={create}/>}
 </>
}

function StarterPreview({close,create}:{close:()=>void;create:(document:Design)=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 const [doc]=useState(()=>writingStarter('Writing'))
 const [target,setTarget]=useState<PageJump>({pageId:doc.site.homeId})
 const [width,setWidth]=useState(1440)
 const [title,setTitle]=useState('')
 useLayoutEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
 return <dialog className="starter-preview" ref={ref} aria-label="Writing preview" onCancel={close}>
   <header>
     <h2>Writing</h2>
     <button onClick={()=>setWidth(1440)} aria-pressed={width===1440}>Desktop</button>
     <button onClick={()=>setWidth(390)} aria-pressed={width===390}>Phone</button>
     <button onClick={close}>Cancel</button>
   </header>
   <p>Home, Writing and a sample article. Edit the introduction, contact link, dates and articles. Samples stay out of downloads until you include them.</p>
   <PreviewSurface doc={doc} target={target} navigate={setTarget} width={width} zoom="fit" media={()=>''}/>
   <form onSubmit={e=>{e.preventDefault();if(title.trim())create(writingStarter(title.trim()))}}>
     <label>Design name<input required maxLength={150} value={title} onChange={e=>setTitle(e.target.value)}/></label>
     <button className="primary" disabled={!title.trim()}>Use this starter</button>
   </form>
 </dialog>
}

export function SampleNotice({editor}:{editor:Editor}){
 const s=editor.state
 const n=s.selected?s.doc.nodes[s.selected]:undefined
 const p=s.doc.pages[s.pageId]
 if(n?.state==='sample')return <div className="sample-note">
   <strong>Sample · excluded</strong>
   <p>Edit this item, then include it when ready.</p>
   <button onClick={()=>editor.command(editNode(s,{state:'included'}))}>Include this item</button>
 </div>
 if(p.state==='sample')return <div className="sample-note">
   <strong>Sample page · excluded</strong>
   <p>Replace the sample text or keep it by including the page.</p>
   <button onClick={()=>editor.command(editPage(s,{state:'included'}))}>Include this page</button>
 </div>
 return null
}

export function EntrySettings({editor}:{editor:Editor}){
 const s=editor.state
 const p=s.doc.pages[s.pageId]
 const dialog=useRef<HTMLDialogElement>(null)
 const [error,setError]=useState('')
 return <>
   {p.entryDate&&<label>Entry date<input type="date" min="0001-01-01" max="9999-12-31" required value={p.entryDate} onChange={e=>{
     const entryDate=e.currentTarget.value
     if(entryDate&&e.currentTarget.validity.valid)editor.command(editPage(s,{entryDate}))
   }}/></label>}
   <button disabled={s.doc.site.pageIds.length>=30} onClick={()=>dialog.current?.showModal()}>Add dated entry</button>
   <dialog className="page-dialog" ref={dialog} aria-label="Add dated entry">
     <form onSubmit={event=>{
       event.preventDefault()
       const data=new FormData(event.currentTarget)
       try{
         const next=addEntry(s,String(data.get('title')),String(data.get('date')),String(data.get('body')),data.has('include')?'included':'draft')
         dialog.current?.close()
         editor.command(next)
       }catch{setError('Check the title, date and article text. If the design is full, try a shorter entry.')}
     }}>
       <h2>Add dated entry</h2>
       <small>Listed under {p.name}. The page name is its title. Reorder entries in Pages.</small>
       <label>Entry title<input name="title" required maxLength={150}/></label>
       <label>Entry date<input name="date" type="date" min="0001-01-01" max="9999-12-31" required/></label>
       <label>Article text<textarea rows={6} name="body" required maxLength={100000}/></label>
       <label className="check"><input type="checkbox" name="include"/> Include entry in website</label>
       {error&&<small role="alert">{error}</small>}
       <footer><button type="button" onClick={()=>dialog.current?.close()}>Cancel</button>
         <button className="primary">Create entry</button></footer>
     </form>
   </dialog>
 </>
}
