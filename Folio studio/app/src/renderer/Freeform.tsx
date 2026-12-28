import {useLayoutEffect,useRef,type CSSProperties} from 'react'
import {watchComposition} from './fit'
import type {ReactNode} from 'react'
import {flowChildren,type Design,type DesignNode} from '../document'

export function Shape({node:n}:{node:DesignNode}){
 const line=n.shape==='divider'
 return <div aria-hidden="true" className="folio-shape" style={{
  width:'100%',maxWidth:n.layout.width??220,aspectRatio:(n.layout.width??220)+'/'+(n.layout.height??220),
  border:line?undefined:'2px solid',color:n.style?.color??'#998eb9',
  background:line?'currentColor':n.style?.background,borderRadius:n.shape==='circle'?'50%':0
 }}/>
}
export const layerCSS=`
.folio-site{container-name:visitor}
.folio-art:not([data-fit=layers])>.folio-layer{grid-area:auto!important;width:100%!important;margin:0!important}
.folio-art:not([data-fit=layers])>.folio-layer[data-kind=shape]{display:none}
.folio-art:not([data-fit=layers]){gap:var(--folio-spacing,18px)}

.folio-art{display:grid;grid-template-columns:minmax(0,1fr);isolation:isolate;align-items:start;min-width:0}
.folio-art>.folio-layer{grid-area:1/1;min-width:0;overflow-wrap:anywhere}
.folio-layer .folio-shape,.folio-layer figure{max-width:none!important;width:100%!important}

`
export const phoneRules=`
.folio-art[data-phone-mode=freeform]>.folio-layer{margin-left:var(--phone-x)!important;margin-top:var(--phone-y)!important;width:var(--phone-w)!important}
.folio-art[data-phone-mode=freeform] .folio-layer .folio-shape,.folio-art[data-phone-mode=freeform] .folio-layer img{aspect-ratio:var(--phone-ratio)!important}
.folio-text[data-phone-size]{font-size:var(--phone-type)!important}
img[data-phone-crop]{object-fit:var(--phone-crop)!important}
[data-phone-gap]{gap:var(--phone-gap)!important}
`
export const responsiveCSS='@container visitor (width < 768px){'+phoneRules+'}'
export function Freeform({doc,node,render}:{doc:Design,node:DesignNode,render:(id:string)=>ReactNode}){
 const root=useRef<HTMLDivElement>(null)
 useLayoutEffect(()=>watchComposition(root.current!))
 const ref=node.layout.width??720
 const percent=(v:number)=>v/ref*100+'%'
 return <div ref={root} className="folio-art" data-phone-mode={node.phone?.mode??"auto"} data-phone-gap={node.phone?.gap} style={{"--phone-gap":node.phone?.gap+"px"} as CSSProperties} data-reference={ref}>
  {flowChildren(node).map(id=>{
   const child=doc.nodes[id],{x=0,y=0,width=180}=child.layout
   if(child.layout.hidden)return null
   return <div className="folio-layer" key={id} data-kind={child.kind} style={{
    '--phone-x':percent(child.phone?.x??x),'--phone-y':percent(child.phone?.y??y),
    '--phone-w':percent(child.phone?.width??width),'--phone-ratio':(child.phone?.width??width)+'/'+(child.phone?.height??child.layout.height??52),
    marginLeft:percent(x),marginTop:percent(y),width:percent(width),zIndex:child.z??0
   } as CSSProperties}>{render(id)}</div>
  })}
 </div>
}
