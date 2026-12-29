import {useRef,useState,type PointerEvent} from 'react'
import {activeGroup,addShape,editNode,flowChildren,free,hasLockedAncestor,layerAction,moveIntoGroup,nodeLocation,type DesignNode,type Snapshot} from '../document'
import type {useEditor} from './useEditor'
import {layerName} from './LayoutEditor'
type Editor=ReturnType<typeof useEditor>
type Rect=Pick<DesignNode['layout'],'x'|'y'|'width'|'height'>
function position(s:Snapshot,patch:Rect){
 const n=s.doc.nodes[s.selected!],ref=activeGroup(s)?.layout.width??720
 const layout={...n.layout,...patch}
 layout.width=Math.min(ref,Math.max(1,layout.width??180))
 layout.x=Math.min(ref-layout.width,Math.max(0,layout.x??0))
 layout.y=Math.min(5000,Math.max(0,layout.y??0))
 return editNode(s,{layout})
}

export function LayerDrag({editor}:{editor:Editor}){
 const drag=useRef<{x:number,y:number,scale:number,el:HTMLElement}> (null)
 const n=editor.state.doc.nodes[editor.state.selected!]
 function cancel(){
  if(drag.current)drag.current.el.style.translate=''
  drag.current=null
  window.removeEventListener('keydown',escape,true)
 }
 function escape(e:KeyboardEvent){
  if(e.key==='Escape'){e.stopImmediatePropagation();cancel()}
 }
 function move(e:PointerEvent,commit=false){
  const d=drag.current
  if(!d)return
  const dx=Math.round((e.clientX-d.x)*d.scale),dy=Math.round((e.clientY-d.y)*d.scale)
  const next=position(editor.state,{x:(n.layout.x??0)+dx,y:(n.layout.y??0)+dy})
  const rect=next.doc.nodes[n.id].layout
  const group=activeGroup(editor.state)!
  const scale=d.el.parentElement!.offsetWidth/(group.layout.width??720)
  d.el.style.translate=((rect.x??0)-(n.layout.x??0))*scale+'px '+((rect.y??0)-(n.layout.y??0))*scale+'px'
  if(commit){
   cancel()
   if(rect.x!==n.layout.x||rect.y!==n.layout.y)editor.command(next)
  }
 }
 return <button className="layer-drag" aria-label="Position layer" onPointerDown={e=>{
  if(e.button!==0)return
  e.stopPropagation()
  const el=e.currentTarget.closest<HTMLElement>('.folio-layer')!,art=el.parentElement!
  drag.current={el,x:e.clientX,y:e.clientY,scale:Number(art.dataset.reference)/art.getBoundingClientRect().width}
  window.addEventListener('keydown',escape,true)
  e.currentTarget.setPointerCapture(e.pointerId)
 }} onPointerMove={e=>move(e)} onPointerUp={e=>move(e,true)} onLostPointerCapture={cancel} onPointerCancel={cancel}
 onKeyDown={e=>{
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  const step=e.shiftKey?10:1
  editor.command(position(editor.state,{x:(n.layout.x??0)+(e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0),
   y:(n.layout.y??0)+(e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0)}))
 }}>✥</button>
}
export function Layers({editor,node:n}:{editor:Editor,node:DesignNode}){
 const s=editor.state,{doc}=s,group=activeGroup(s)
 const inherited=nodeLocation(doc,n.id)?.ancestors.some(a=>a.locked)
 const locked=!!inherited||n.locked
 const [error,setError]=useState('')
 const preview=useRef<HTMLDialogElement>(null)
 function run(next:()=>Snapshot){
  try{const result=next();if(result!==s)editor.command(result);setError('')}
  catch(e){setError(e instanceof Error&&e.name==='Error'?e.message:'Check the layer values and available space.')}
 }
 const action=(op:Parameters<typeof layerAction>[1])=>run(()=>layerAction(s,op))
 const targets=Object.values(doc.nodes).filter(g=>free(g)&&g!==group&&!hasLockedAncestor(doc,g.id)&&nodeLocation(doc,g.id)?.pageId===s.pageId)
 return <div className="layer-settings">
  <button disabled={inherited} onClick={()=>run(()=>editNode(s,{locked:!n.locked}))}>{inherited?'Parent locked':n.locked?'Unlock layer':'Lock layer'}</button>
  {!locked&&<>
   <label>Layer name<input key={n.layerName} maxLength={150} placeholder={layerName(n)} defaultValue={n.layerName} onBlur={e=>{
    const name=e.target.value.trim()||undefined
    if(name!==n.layerName)run(()=>editNode(s,{layerName:name}))
   }}/></label>
   {!!targets.length&&['text','heading','shape','link','image'].includes(n.kind)&&<label>Move into group<select value="" onChange={e=>run(()=>moveIntoGroup(s,e.target.value))}>
    <option value="">Choose group</option>{targets.map((g,i)=><option key={g.id} value={g.id}>{layerName(g)} {i+1}</option>)}
   </select></label>}
   {group&&<>
    <strong>Freeform · All sizes</strong>
    <div className="flow-numbers">{(['circle','rectangle','divider'] as const).map(shape=>
     <button key={shape} onClick={()=>run(()=>addShape(s,shape))}>Add {shape}</button>)}</div>
    {group===n?<><button onClick={()=>preview.current?.showModal()}>Preview ungroup</button>
     <dialog ref={preview} aria-label="Ungroup preview"><h2>Return to flow?</h2>
      <p>Desktop and phone will follow the parent layout in this order. Positions and overlaps will be removed.</p>
      <ol>{flowChildren(n).map(id=><li key={id}>{layerName(doc.nodes[id])}</li>)}</ol>
      <footer><button onClick={()=>preview.current?.close()}>Cancel</button><button onClick={()=>{preview.current?.close();action('ungroup')}}>Ungroup</button></footer>
     </dialog></>:<>
     <small>Position in pixels · Arrow keys on the handle nudge. Shift moves 10 px.</small>
     <div className="flow-numbers">
      {(['x','y','width','height'] as const).map(k=><label key={k}>{k.toUpperCase()}<input type="number" key={n.layout[k]} min={k==='x'||k==='y'?0:1} max={5000} defaultValue={n.layout[k]}
       onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={e=>{
        if(!e.target.value||!e.target.validity.valid){e.target.value=String(n.layout[k]??'');return}
        const v=e.target.valueAsNumber
        if(v!==n.layout[k])run(()=>position(s,{[k]:v}))
       }}/></label>)}
      {(['front','back','earlier','later','duplicate','remove'] as const).map((op,i)=><button key={op} onClick={()=>action(op)}>{['To front','To back','Read earlier','Read later','Duplicate layer','Remove layer'][i]}</button>)}
     </div>
     {n.kind==='shape'&&<label>Stroke color<input type="color" value={n.style?.color??'#998eb9'} onChange={e=>run(()=>editNode(s,{style:{...n.style,color:e.target.value}}))}/></label>}
    </>}
   </>}
  </>}
  {error&&<small role="alert">{error}</small>}
 </div>
}
