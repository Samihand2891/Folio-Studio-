import {useLayoutEffect,useRef,useState} from 'react'
import {Site,siteCSS,anchor,type Jump} from '../renderer'
import type {Design,Snapshot} from '../document'
import './preview.css'

type Media=(id:string)=>string
type Zoom='fit'|number
type SurfaceProps={
 doc:Design,target:Jump,navigate:(to:Jump)=>void,width:number,zoom:Zoom,
 media:Media,onScale?:(percent:number)=>void
}

// Width establishes the layout. Zoom modifies only its visual magnification.
export function PreviewSurface({doc,target,navigate,width,zoom,media,onScale}:SurfaceProps){
 const region=useRef<HTMLDivElement>(null)
 const [available,setAvailable]=useState(width)
 const scale=zoom==='fit'?Math.min(1,available/width):zoom/100
 useLayoutEffect(()=>{
   const node=region.current!
   const measure=()=>setAvailable(Math.max(1,node.clientWidth-32))
   measure()
   const observer=new ResizeObserver(measure)
   observer.observe(node)
   return ()=>observer.disconnect()
 },[])
 useLayoutEffect(()=>{onScale?.(Math.round(scale*100))},[scale,onScale])
 useLayoutEffect(()=>{
   const canvas=region.current!
   const main=canvas.querySelector('main')!
   const section=target.sectionId?canvas.querySelector<HTMLElement>('#'+CSS.escape(anchor(doc,target.sectionId))):undefined
   const focus=section?.querySelector<HTMLElement>('h1,h2,h3,h4,h5,h6')??section??main.querySelector<HTMLElement>('h1,h2,h3,h4,h5,h6')??main
   focus.tabIndex=-1
   focus.focus({preventScroll:true})
   canvas.scrollTop=section?section.getBoundingClientRect().top-canvas.getBoundingClientRect().top+canvas.scrollTop-16:0
   canvas.scrollLeft=0
 },[target,doc])
 return <div className="preview-region" ref={region}>
   <style>{siteCSS}</style>
   <div className="preview-sheet" style={{width,backgroundColor:doc.site.theme.background,zoom:scale,minHeight:Math.round(660/scale)}}>
     <Site doc={doc} pageId={target.pageId} navigate={navigate} media={media}/>
   </div>
 </div>
}

type Props={snapshot:Snapshot,close:()=>void,media:Media,pending:boolean}
const presets=[['Desktop',1440],['Tablet',768],['Phone',390]] as const
export function DraftView({snapshot,close,media,pending}:Props){
 const [target,setTarget]=useState<Jump>({pageId:snapshot.pageId})
 const [width,setWidth]=useState(()=>window.innerWidth<768?390:1440)
 const [zoom,setZoom]=useState<Zoom>('fit')
 const [percent,setPercent]=useState(100)
 const dialog=useRef<HTMLDialogElement>(null)
 const {doc}=snapshot
 const page=doc.pages[target.pageId]
 const size=width<768?'Phone':width<1024?'Tablet':'Desktop'
 const [historyKey]=useState(()=>crypto.randomUUID())
 const steps=useRef([target]),step=useRef(0)
 const excluded=Object.values(doc.nodes).filter(n=>n.state!=='included').length+
    Object.values(doc.pages).filter(p=>p.state!=='included').length
 useLayoutEffect(()=>{
   const modal=dialog.current!
   const previous=document.title
   const pop=(e:PopStateEvent)=>{
     const index=e.state?.folioPreview===historyKey?e.state.index:0
     step.current=index
     setTarget(steps.current[index]??steps.current[0])
   }
   modal.showModal()
   window.addEventListener('popstate',pop)
   return ()=>{
     window.removeEventListener('popstate',pop)
     if(history.state?.folioPreview===historyKey&&step.current)history.go(-step.current)
     modal.close()
     document.title=previous
   }
 },[historyKey])
 useLayoutEffect(()=>{document.title=page.name+' · Draft preview'},[page.name])
 function navigate(to:Jump){
   steps.current.splice(++step.current,Infinity,to)
   history.pushState({folioPreview:historyKey,index:step.current},'')
   setTarget(to)
 }
 function resize(value:number){
   if(Number.isInteger(value)&&value>=320&&value<=2560)setWidth(value)
 }
 return <dialog className="draft-visit" ref={dialog} onCancel={close} aria-label="Draft preview">
   <div className="preview-bar">
     <div><strong>Draft preview</strong><small>{page.name}{page.state!=='included'?' · Draft only':''}{pending?' · Unsynced':''}</small></div>
     <div role="group" aria-label="Preview size">
       {presets.map(([label,px])=><button key={px} aria-pressed={width===px} onClick={()=>resize(px)}>{label}</button>)}
     </div>
     <label title="Enter a width from 320 to 2560 pixels">
       <input key={width} aria-label="Viewport width" type="number" min={320} max={2560} defaultValue={width}
         onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
         onBlur={e=>{resize(e.currentTarget.valueAsNumber);e.currentTarget.value=String(width)}}/>
       px · {size}
     </label>
     <button className="exit" onClick={close}>Exit preview</button>
   </div>
   <PreviewSurface doc={doc} target={target} navigate={navigate} width={width} zoom={zoom} media={media} onScale={setPercent}/>
   <div className="preview-foot">
     {!!excluded&&<small>{excluded} draft or sample {excluded===1?'item':'items'} in this design</small>}
     <div role="group" aria-label="Preview magnification">
       <button aria-label="Zoom out" disabled={percent<=10} onClick={()=>setZoom(Math.max(10,percent-10))}>−</button>
       <button aria-label="Reset zoom to 100%" onClick={()=>setZoom(100)}>{percent}%</button>
       <button aria-label="Zoom in" disabled={percent>=200} onClick={()=>setZoom(Math.min(200,percent+10))}>+</button>
       <button aria-pressed={zoom==='fit'} onClick={()=>setZoom('fit')}>Fit</button>
     </div>
   </div>
 </dialog>
}
