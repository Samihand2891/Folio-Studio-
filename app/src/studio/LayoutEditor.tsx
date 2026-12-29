import {useEffect,useRef,useState,type PointerEvent} from 'react'
import {flowChildren,hasLockedAncestor,movePlacement,placementProblem,placementSibling,placements,setFlow,type Design,type DesignNode,type Placement} from '../document'
import type {useEditor} from './useEditor'
import {FrameControls} from './FrameControls'
import './layout.css'

type Editor=ReturnType<typeof useEditor>
type MoveChoice={source:string,target?:string}
type Guide={target:string,sibling:string,position?:Placement,reason?:string,stacks?:boolean}
type Drag={id:string,x:number,y:number,moved:boolean}
export function layerName(node:DesignNode){
 return node.layerName||node.shape||(node.layout.mode==='freeform'?'Freeform group':'')||node.text?.trim().slice(0,52)||node.alt?.trim().slice(0,52)||
   (node.kind==='group'?(node.layout.mode==='columns'?'Row':node.layout.mode==='grid'?'Grid':'Group'):node.kind)
}

export function usePlacement(editor:Editor) {
 const dragging=useRef<Drag|undefined>(undefined)
 const [guide,setGuide]=useState<Guide>()
 const [choice,setChoice]=useState<MoveChoice>()
 const [notice,setNotice]=useState('')
 const scaleRef=useRef<HTMLDivElement>(null)
 const [width,setWidth]=useState(0)
 const [zoom,setZoom]=useState(100)
 useEffect(()=>{
  const area=scaleRef.current
  if(!area)return
  const update=()=>{
   const style=getComputedStyle(area)
   setWidth(area.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight))
  }
  update()
  const observer=new ResizeObserver(update)
  observer.observe(area)
  return ()=>observer.disconnect()
 },[])
 function start(event:PointerEvent<HTMLButtonElement>,id:string){
  if(event.button!==0||hasLockedAncestor(editor.state.doc,id))return
  event.preventDefault()
  if(editor.state.selected!==id)editor.select(id)
  dragging.current={id,x:event.clientX,y:event.clientY,moved:false}
  event.currentTarget.setPointerCapture(event.pointerId)
  setNotice('')
 }
 function zone(event:PointerEvent<HTMLButtonElement>):Guide|undefined{
  const drag=dragging.current
  if(!drag)return
  const area=scaleRef.current
  const hit=document.elementFromPoint(event.clientX,event.clientY)?.closest<HTMLElement>('[data-folio-node]')
  const target=hit?.dataset.folioNode
  if(!target||!hit||!area?.contains(hit))return
  const rect=hit.getBoundingClientRect()
  const x=(event.clientX-rect.left)/rect.width, y=(event.clientY-rect.top)/rect.height
  const position=y<.23?'before':y>.77?'after':x<.26?'left':x>.74?'right':undefined
  const {doc}=editor.state
  const reason=placementProblem(doc,drag.id,target,position)
  const sibling=position&&!reason?placementSibling(doc,target,position):target
  const parent=hit.parentElement?.closest<HTMLElement>('.folio-flow')
  const minimum=doc.nodes[parent?.dataset.folioNode??'']?.layout.minWidth??240
  const gap=parent?parseFloat(getComputedStyle(parent).gap)||18:18
  const stacks=(position==='left'||position==='right')&&
    ((parent?.getBoundingClientRect().width??rect.width)/(zoom/100)<minimum*2+gap)
  return {target,sibling,position,reason,stacks}
 }
 function move(event:PointerEvent<HTMLButtonElement>){
  const drag=dragging.current
  if(!drag)return
  if(!drag.moved&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<5)return
  drag.moved=true
  setGuide(zone(event))
 }
 function commit(id:string,target:string,position:Placement){
  try{
   const state=editor.state
   const next=movePlacement(state,id,target,position)
   if(JSON.stringify(next.doc)!==JSON.stringify(state.doc))editor.command(next)
   setChoice(undefined)
   setNotice('Moved '+layerName(state.doc.nodes[id])+'.')
   requestAnimationFrame(()=>scaleRef.current?.querySelector<HTMLElement>(
     '[data-folio-node="'+CSS.escape(id)+'"]')?.focus({preventScroll:true}))
  }catch(e){setNotice(e instanceof Error?e.message:'Could not move this object.')}
 }
 function end(event:PointerEvent<HTMLButtonElement>){
  const drag=dragging.current
  if(!drag)return
  const destination=drag.moved?zone(event):undefined
  dragging.current=undefined
  setGuide(undefined)
  if(!drag.moved){setChoice({source:drag.id});return}
  if(!destination){setNotice('Move cancelled. Drop on another object.');return}
  if(destination.reason){setNotice(destination.reason);return}
  if(destination.position)commit(drag.id,destination.target,destination.position)
  else setChoice({source:drag.id,target:destination.target})
 }
 function cancel(){
  dragging.current=undefined
  setGuide(undefined)
  setNotice('Move cancelled.')
 }
 useEffect(()=>{
  function escape(event:KeyboardEvent){
   if(event.key!=='Escape'||!dragging.current)return
   event.preventDefault()
   event.stopImmediatePropagation()
   cancel()
  }
  window.addEventListener('keydown',escape,true)
  return ()=>window.removeEventListener('keydown',escape,true)
 },[])
 return {guide,choice,notice,scaleRef,width,zoom,setZoom,
  open:(source:string)=>{setNotice('');setChoice({source})}, close:()=>{setChoice(undefined);setNotice('')},
  start,move,end,cancel,commit}
}
export type PlacementUI=ReturnType<typeof usePlacement>

export function MoveHandle({node,layout,disabled}:{node:DesignNode,layout:PlacementUI,disabled:boolean}){
 if(disabled)return null
 return <button type="button" className="move-handle" aria-label={'Move '+layerName(node)}
  title="Drag to move. Enter opens Move to."
  onClick={event=>{event.stopPropagation();if(event.detail===0)layout.open(node.id)}}
  onDoubleClick={event=>event.stopPropagation()}
  onPointerDown={event=>{event.stopPropagation();layout.start(event,node.id)}}
  onPointerMove={layout.move} onPointerUp={layout.end} onPointerCancel={layout.cancel}
 >⠿</button>
}

function objects(doc:Design,pageId:string){
 function list(ids:string[],depth:number):{id:string,label:string}[]{
  return ids.flatMap(id=>{
   const n=doc.nodes[id]
   return [{id,label:'　'.repeat(depth)+layerName(n)},...list(flowChildren(n),depth+1)]
  })
 }
 return doc.pages[pageId].sections.flatMap(id=>list(flowChildren(doc.nodes[id]),0))
}

export function MoveDialog({editor,layout}:{editor:Editor,layout:PlacementUI}){
 const dialog=useRef<HTMLDialogElement>(null)
 const {doc}=editor.state
 const choice=layout.choice!
 const [page,setPage]=useState(editor.state.pageId)
 const [target,setTarget]=useState(choice.target??'')
 const [position,setPosition]=useState<Placement>('before')
 useEffect(()=>{dialog.current?.showModal()},[])
 const options=objects(doc,page)
 const dest=options.some(option=>option.id===target)?target:options.find(option=>option.id!==choice.source)?.id??''
 const reason=dest?placementProblem(doc,choice.source,dest,position):'Add an object to the destination page first.'
 return <dialog className="move-dialog" aria-labelledby="move-title" ref={dialog}
   onCancel={event=>{event.preventDefault();layout.close()}}>
  <form onSubmit={event=>{event.preventDefault();if(!reason)layout.commit(choice.source,dest,position)}}>
   <h2 id="move-title">Move to</h2>
   <label>Page<select value={page} onChange={event=>{setPage(event.target.value);setTarget('')}}>
    {doc.site.pageIds.map(id=><option value={id} key={id}>{doc.pages[id].name}</option>)}
   </select></label>
   <label>Target<select autoFocus value={dest} onChange={event=>setTarget(event.target.value)}>
    {!options.length&&<option value="">No objects on this page</option>}
    {options.filter(option=>option.id!==choice.source).map(option=><option value={option.id} key={option.id}>{option.label}</option>)}
   </select></label>
   <label>Position<select value={position} onChange={event=>setPosition(event.target.value as Placement)}>
    {placements.map(item=><option value={item.value} key={item.value}>{item.label}</option>)}
   </select></label>
   <small>Moves the object at all sizes. Side-by-side items stack when space is limited.</small>
   {(reason||layout.notice)&&<small role="status">{reason||layout.notice}</small>}
   <footer><button type="button" onClick={layout.close}>Cancel</button>
    <button className="primary" disabled={!!reason}>Move object</button></footer>
  </form>
 </dialog>
}
export function FlowControls({editor,node,layout}:{editor:Editor,node:DesignNode,layout:PlacementUI}){
 const {doc}=editor.state
 const locked=hasLockedAncestor(doc,node.id)
 const container=node.kind==='section'||node.kind==='group'
 const patch=(value:Parameters<typeof setFlow>[2])=>editor.command(setFlow(editor.state,node.id,value))
 const field=(key:'gap'|'padding'|'minWidth'|'columns',label:string,min=0,max=500,placeholder='0')=><label>{label}<input key={node.id+'-'+node.layout[key]}
  type="number" min={min} max={max} defaultValue={node.layout[key]??''}
  placeholder={key==='gap'?String(doc.site.theme.spacing??18):placeholder}
  onBlur={event=>{
   if(!event.currentTarget.validity.valid)return
   const value=event.currentTarget.value?event.currentTarget.valueAsNumber:undefined
   if(value!==node.layout[key])patch({[key]:value})
  }}
  onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur()}}/></label>
 return <div className="flow-properties">
  {container&&node.layout.mode!=='freeform'&&<fieldset disabled={locked}>
   <legend>Layout · All sizes</legend>
   <label>Flow<select value={node.layout.mode??'stack'}
    onChange={event=>patch({mode:event.target.value as DesignNode['layout']['mode']})}>
    <option value="stack">Stack</option><option value="columns">Row</option>
    <option value="grid">Grid</option>
   </select></label>
   <div className="flow-numbers">{field('gap','Gap (px)')}{field('padding','Padding (px)')}</div>
   {node.layout.mode==='grid'&&<>
    {field('columns','Maximum columns',1,8,'3')}
    {field('minWidth','Minimum card width (px)',96,960,'280')}
    <small>Cards wrap when the available space is narrower.</small>
   </>}
   <label>Vertical alignment<select value={node.layout.alignItems??'start'}
    onChange={event=>patch({alignItems:event.target.value as DesignNode['layout']['alignItems']})}>
    <option value="start">Top</option><option value="center">Center</option>
    <option value="end">Bottom</option><option value="stretch">Stretch</option>
   </select></label>
  </fieldset>}
  {!locked&&(node.kind==='image'||node.kind==='project'&&doc.records[node.recordId??'']?.assetId)&&<FrameControls editor={editor} node={node} key={JSON.stringify([node.id,node.layout,node.mask,node.crop])}/>}
  {node.kind!=='section'&&<button type="button" disabled={locked} onClick={()=>layout.open(node.id)}>Move to</button>}
  {locked&&<small>This object is locked.</small>}
 </div>
}
export function guideMessage(guide:Guide){
 if(guide.reason)return guide.reason
 if(!guide.position)return 'Choose where to place the object'
 const label=placements.find(item=>item.value===guide.position)?.label
 return guide.stacks?label+' · stacks at this width':label
}
