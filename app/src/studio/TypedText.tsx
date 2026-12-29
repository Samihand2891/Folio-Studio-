import {useLayoutEffect,useRef,useState} from 'react'
import {coversMark,type DesignNode,type TextLink,type TextMark,type TextRange} from '../document'
import {textStyle} from '../renderer'
import {LinkPicker} from './Links'
import type {useEditor} from './useEditor'
import './typography.css'

type Editor=ReturnType<typeof useEditor>

export function TypedText({node,editor}:{node:DesignNode,editor:Editor}){
 const input=useRef<HTMLTextAreaElement>(null)
 const range=useRef<TextRange>({from:0,to:0})
 const [selection,setSelection]=useState(range.current)
 const [linkOpen,setLinkOpen]=useState(false)
 const [error,setError]=useState('')
 const text=node.text??''
 const marks=node.marks??[]
 const label=node.kind==='heading'?'Heading text':'Block text'
 const link=marks.find(mark=>mark.kind==='link'&&mark.from<=selection.from&&mark.to>=selection.to)
 const selectRange=()=>{
   const next={from:input.current!.selectionStart,to:input.current!.selectionEnd}
   range.current=next
   setSelection(previous=>previous.from===next.from&&previous.to===next.to?previous:next)
 }
 useLayoutEffect(()=>{input.current!.select();selectRange()},[])
 useLayoutEffect(()=>{
   const el=input.current!
   el.style.height='auto'
   el.style.height=el.scrollHeight+'px'
 },[text,node.style,node.kind])
 const selected=selection.from!==selection.to
 const format=(kind:TextMark['kind'],value?:TextLink)=>{
   try{
     editor.format(range.current,kind,value)
     setError('')
   }catch{setError('This block has reached its formatting limit. Split the text and try again.')}
 }
 return <div className="text-composer" onClick={e=>e.stopPropagation()} onBlur={e=>{
   if(!e.currentTarget.contains(e.relatedTarget))editor.finish()
 }}>
   <textarea autoFocus aria-label={label} ref={input} style={textStyle(node)} maxLength={100000} value={text}
     onSelect={selectRange} onChange={event=>{
       try{editor.type(event.target.value);setError('')}
       catch{setError('Shorten the text or split it into another block.')}
     }}
     onKeyDown={event=>{
       if(event.nativeEvent.isComposing)return
       const key=event.key.toLowerCase()
       if((event.ctrlKey||event.metaKey)&&['b','i','k'].includes(key)){
         event.preventDefault()
         selectRange()
         if(range.current.from===range.current.to)return
         if(key==='k')setLinkOpen(true)
         else format(key==='b'?'bold':'italic')
         return
       }
       if(event.key==='Escape'||(event.key==='Enter'&&!event.shiftKey)){
         event.preventDefault()
         event.stopPropagation()
         editor.finish(event.key==='Escape')
       }
     }}/>
   <div className="inline-tools" role="group" aria-label="Format selected text">
     <button title="Ctrl / Cmd + B" disabled={!selected} aria-pressed={selected&&coversMark(marks,selection,'bold')}
       onMouseDown={e=>e.preventDefault()} onClick={()=>format('bold')}><strong>Bold</strong></button>
     <button title="Ctrl / Cmd + I" disabled={!selected} aria-pressed={selected&&coversMark(marks,selection,'italic')}
       onMouseDown={e=>e.preventDefault()} onClick={()=>format('italic')}><em>Italic</em></button>
     <button title="Ctrl / Cmd + K" aria-expanded={linkOpen} disabled={!selected}
       onMouseDown={e=>e.preventDefault()} onClick={()=>setLinkOpen(open=>!open)}>Inline link</button>
     <button onClick={()=>editor.finish()}>Done</button>
   </div>
   {linkOpen&&<div className="inline-destination">
     <LinkPicker doc={editor.state.doc} value={link?.kind==='link'?link.link:undefined} disabled={!selected}
       label="Inline destination" onChange={value=>format('link',value)}/>
   </div>}
   {error&&<small role="alert">{error}</small>}
 </div>
}
