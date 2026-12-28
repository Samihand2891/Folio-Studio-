import {useState,type FocusEvent} from 'react'
import {editTypography,isTextNode,setTextKind,type Design,type DesignNode,type TextKind} from '../document'
import type {useEditor} from './useEditor'
import './typography.css'

type Editor=ReturnType<typeof useEditor>
type Style=Design['site']['theme']
const kinds:[TextKind,string][]=[
 ['h1','Heading 1'],['h2','Heading 2'],['h3','Heading 3'],['h4','Heading 4'],['h5','Heading 5'],['h6','Heading 6'],
 ['paragraph','Paragraph'],['quote','Quote'],['bullet-list','Bulleted list'],['numbered-list','Numbered list']
]
const fontChoices=[['sans','Sans serif'],['serif','Serif'],['mono','Monospace']] as const
function Font({label,value,unset,change}:{label:string,value:Style['font'],unset:string,change:(value:Style['font'])=>void}){
 return <label>{label}
   <select value={value??''} onChange={event=>change((event.target.value||undefined) as Style['font'])}>
     <option value="">{unset}</option>
     {fontChoices.map(([id,name])=><option key={id} value={id}>{name}</option>)}
   </select>
 </label>
}
function NumberSetting({label,value,min,max,placeholder,change}:{
 label:string,value?:number,min:number,max:number,placeholder?:string,change:(value:number|undefined)=>void
}){
 const commit=(event:FocusEvent<HTMLInputElement>)=>{
   const field=event.currentTarget
   const next=field.value===''?undefined:field.valueAsNumber
   if(!field.validity.valid){field.value=value?.toString()??'';return}
   if(next!==value)change(next)
 }
 return <label>{label}
   <input key={value??'site'} type="number" min={min} max={max} step="any" placeholder={placeholder}
     defaultValue={value} onBlur={commit} onKeyDown={event=>{if(event.key==='Enter'){
       event.preventDefault();event.currentTarget.blur()
     }}}/>
 </label>
}
function ColorSetting({label,value,fallback,change}:{label:string,value?:string,fallback:string,change:(v:string)=>void}){
 return <label className="type-color">{label}
   <input type="color" value={value??fallback} onChange={e=>change(e.target.value)}/>
 </label>
}

export function TextSettings({node,editor,edit}:{node:DesignNode,editor:Editor,edit:()=>void}){
 const style=node.style??{},theme=editor.state.doc.site.theme
 const apply=(patch:Partial<Style>)=>editor.command(editTypography(editor.state,{...style,...patch},node.id))
 const kind=node.kind==='heading'?'h'+(node.headingLevel??1):node.textFormat??'paragraph'
 return <div className="type-settings">
   <strong>Text style</strong>
   <small>Content · All sizes</small>
   <button onClick={edit}>Edit text</button>
   <label>Text structure
     <select value={kind} onChange={event=>editor.command(setTextKind(editor.state,node.id,event.target.value as TextKind))}>
       {kinds.map(([value,label])=><option key={value} value={value}>{label}</option>)}
     </select>
   </label>
   <Font label="Text font" value={style.font} unset="Site font" change={font=>apply({font})}/>
   <NumberSetting label="Text size (px)" value={style.fontSize} min={8} max={300} placeholder="Site size" change={fontSize=>apply({fontSize})}/>
   <ColorSetting label="Text color" value={style.color} fallback={theme.color??'#242238'} change={color=>apply({color})}/>
   <label>Text alignment<select value={style.align??''} onChange={event=>apply({align:(event.target.value||undefined) as Style['align']})}>
     <option value="">Default</option><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
   </select></label>
   <button disabled={!Object.values(style).some(value=>value!==undefined)} onClick={()=>editor.command(editTypography(editor.state,{},node.id))}>Use site style</button>
 </div>
}

export function SiteStyle({editor}:{editor:Editor}){
 const doc=editor.state.doc
 const theme=doc.site.theme
 return <details className="type-settings site-style">
   <summary>Site style</summary>
   <ThemeForm key={JSON.stringify(theme)} editor={editor} theme={theme}/>
 </details>
}
function ThemeForm({editor,theme}:{editor:Editor,theme:Style}){
 const doc=editor.state.doc
 const [draft,setDraft]=useState(theme)
 const change=(patch:Partial<Style>)=>setDraft(previous=>({...previous,...patch}))
 const count=Object.values(doc.nodes).filter(isTextNode).length
 const dirty=JSON.stringify(theme)!==JSON.stringify(draft)
 return <div>
   <small>All {doc.site.pageIds.length} pages · {count} text blocks. Local overrides stay in place.</small>
   <Font label="Site font" value={draft.font} unset="Default fonts" change={font=>change({font})}/>
   <NumberSetting label="Site text size (px)" value={draft.fontSize} min={8} max={300} placeholder="18" change={fontSize=>change({fontSize})}/>
   <ColorSetting label="Site text color" value={draft.color} fallback="#242238" change={color=>change({color})}/>
   <ColorSetting label="Site background" value={draft.background} fallback="#ffffff" change={background=>change({background})}/>
   <ColorSetting label="Site accent" value={draft.accent} fallback="#5442a0" change={accent=>change({accent})}/>
   <NumberSetting label="Maximum reading width (px)" value={draft.readingWidth} min={320} max={1440} placeholder="960" change={readingWidth=>change({readingWidth})}/>
   <NumberSetting label="Site spacing (px)" value={draft.spacing} min={0} max={160} placeholder="18" change={spacing=>change({spacing})}/>
   <NumberSetting label="Site corners (px)" value={draft.radius} min={0} max={1000} placeholder="8" change={radius=>change({radius})}/>
   <div className="type-actions">
     <button disabled={!dirty} onClick={()=>setDraft(theme)}>Cancel</button>
     <button className="primary" disabled={!dirty} onClick={()=>editor.command(editTypography(editor.state,draft))}>Apply site style</button>
   </div>
 </div>
}
