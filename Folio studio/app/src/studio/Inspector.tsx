import {useState,type ReactNode} from 'react'
import type {useEditor} from './useEditor'
import './inspector.css'

export function Inspector({editor,children}:{editor:ReturnType<typeof useEditor>,children:ReactNode}){
 const [notes,setNotes]=useState(false)
 const [error,setError]=useState('')
 const {doc,selected,pageId}=editor.state
 const page=doc.pages[pageId]
 const target=selected??pageId
 const node=doc.nodes[target]
 const path=[page.name]
 if(node){
   if(node.kind==='section')path.push('Section '+(page.sections.indexOf(target)+1))
   else path.push(node.text?.trim().slice(0,38)||node.kind)
 }
 return <aside className="inspector">
   <nav aria-label="Inspector">
     <button aria-pressed={!notes} onClick={()=>setNotes(false)}>Design</button>
     <button aria-pressed={notes} onClick={()=>setNotes(true)}>References</button>
   </nav>
   {notes?<div className="properties references">
     <small>{path.join(' / ')}</small>
     <label><strong>Private note</strong>
       <textarea key={target} rows={7} maxLength={100000} placeholder="Ideas or links for this selection"
         value={doc.private[target]?.notes??''}
         onFocus={()=>{editor.beginNote();setError('')}}
         onChange={e=>{
           try{editor.typeNote(e.target.value);setError('')}
           catch{setError('This edit could not be saved. Try a shorter note.')}
         }}
         onBlur={()=>editor.finish()}
         onKeyDown={e=>{if(e.key==='Escape'&&!e.nativeEvent.isComposing){
           editor.finish(true)
           setError('')
           e.currentTarget.blur()
         }}}/>
     </label>
     {error&&<p role="alert">{error}</p>}
     <small>Saved with your design. Only you can see it in the editor.</small>
   </div>:children}
 </aside>
}
