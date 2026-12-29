import type {CSSProperties} from 'react'
import type {DesignNode} from '../document'

export const flowCSS=`
.folio-flow{min-width:0;overflow-wrap:anywhere}
.folio-flow>*{min-width:0;max-width:100%;overflow-wrap:anywhere}
`

export function flowStyle(node:DesignNode):CSSProperties{
 const {layout}=node
 const columns=layout.mode==='columns'||layout.mode==='grid'
 const gap=layout.gap===undefined?'var(--folio-spacing, 18px)':layout.gap+'px'
 const min=layout.minWidth??(layout.mode==='grid'?280:240)
 const count=layout.columns??(layout.mode==='grid'?3:Math.min(8,Math.max(2,node.children.length)))
 return {
  ...{'--phone-gap':node.phone?.gap+'px'},display:'grid',
  gridTemplateColumns:columns
   ?`repeat(auto-fit,minmax(min(100%,max(${min}px,calc((100% - (${count - 1} * ${gap})) / ${count}))),1fr))`
   :'minmax(0,1fr)',
  gap,padding:layout.padding,alignItems:layout.alignItems??'start',
 }
}
