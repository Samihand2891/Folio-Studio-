import {activeGroup,editNode,free,isTextNode,parse,type DesignNode} from '../document'
import type {useEditor} from './useEditor'
type Override=NonNullable<DesignNode['phone']>
export function Phone({editor,node:n}:{editor:ReturnType<typeof useEditor>,node:DesignNode}){
 const s=editor.state,g=activeGroup(s),phone=n.phone??{}
 const patch=(value:Override)=>editor.command(editNode(s,{phone:{...phone,...value}}))
 function mode(value:string){
  const doc=structuredClone(s.doc)
  const group=doc.nodes[n.id]
  group.phone={...group.phone,mode:value==='auto'?undefined:value as Override['mode']}
  const art=document.querySelector<HTMLElement>('.page [data-folio-node="'+n.id+'"]>.folio-art')
  if(value==='freeform'&&art){
   const box=art.getBoundingClientRect(),scale=(n.layout.width??720)/box.width
   for(const el of art.querySelectorAll<HTMLElement>(':scope > .folio-layer')){
    const id=el.querySelector<HTMLElement>('[data-folio-node]')?.dataset.folioNode
    if(!id||!el.offsetWidth)continue
    const item=doc.nodes[id],r=el.getBoundingClientRect()
    item.phone={x:Math.max(0,Math.round((r.left-box.left)*scale)),y:Math.min(5000,Math.max(0,Math.round((r.top-box.top)*scale))),
     width:Math.max(1,Math.round(r.width*scale)),height:Math.max(1,Math.min(5000,Math.round(r.height*scale))),...item.phone}
   }
  }
  editor.command({...s,doc:parse(doc)})
 }
 const number=(key:'x'|'y'|'width'|'height'|'fontSize'|'gap',label:string,base?:number)=>
  <label key={key}>{label}{phone[key]!==undefined?' •':''}
   <input type="number" aria-label={'Phone '+label} key={phone[key]??'base'} min={key==='fontSize'?8:key==='width'||key==='height'?1:0}
    max={key==='gap'?500:key==='fontSize'?300:key==='x'||key==='width'?720:5000}
    placeholder={String(base??'Auto')} defaultValue={phone[key]} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
    onBlur={e=>{
     const el=e.target
     if(!el.validity.valid){el.value=String(phone[key]??'');return}
     const v=el.value===''?undefined:el.valueAsNumber
     if(v===phone[key])return
     const next:Override={[key]:v}
     if(key==='width'||key==='x'){
      const width=key==='width'?v??n.layout.width:phone.width??n.layout.width
      const x=key==='x'?v??n.layout.x:phone.x??n.layout.x
      if((x??0)+(width??180)>720)next.x=Math.max(0,720-(width??180))
     }
     patch(next)
    }}/>
  </label>
 return <div className="layer-settings">
  <strong>Phone only · 390 px</strong>
  {free(n)&&<label>Phone composition<select value={phone.mode??'auto'} onChange={e=>mode(e.target.value)}>
   <option value="auto">Auto</option><option value="stack">Stack</option><option value="freeform">Arrange</option>
  </select></label>}
  {(n.kind==='section'||n.kind==='group')&&number('gap','Gap',n.layout.gap)}
  {isTextNode(n)&&number('fontSize','Text size',n.style?.fontSize)}
  {(n.kind==='image'||n.kind==='project')&&<label>Phone crop<select value={phone.crop??''} onChange={e=>patch({crop:e.target.value as Override['crop']||undefined})}>
    <option value="">Use base</option><option value="cover">Fill</option><option value="contain">Fit</option>
  </select></label>}
  {g&&g!==n&&(g.phone?.mode==='freeform'?<div className="flow-numbers">
   {(['x','y','width','height'] as const).map(k=>number(k,k,n.layout[k]))}
  </div>:<small>Select the group and choose Arrange to position this layer.</small>)}
  <button disabled={!n.phone} onClick={()=>editor.command(editNode(s,{phone:undefined}))}>Reset for this size</button>
  <small>Text, images and structural changes apply to all sizes.</small>
 </div>
}
