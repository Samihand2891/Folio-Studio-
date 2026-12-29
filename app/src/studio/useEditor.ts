import {focusCanvasNode,focusPage} from './PageActions'
import {setNote} from "../document"
import {useState, useRef} from 'react'
import {changeText,formatText,isTextNode,insert,type Snapshot,type TextLink,type TextMark,type TextRange} from '../document'
import type {Outbox} from './outbox'

export function useEditor(outbox:Outbox){
  const [state,setState]=useState<Snapshot>({doc:outbox.draft.document,pageId:outbox.draft.pageId})
  const [editing,setEditing]=useState(false)
  const current=useRef(state)
  const before=useRef<Snapshot | null>(null)
  const past=useRef<Snapshot[]>([]), future=useRef<Snapshot[]>([])
  function show(next:Snapshot) {
    if(next.doc!==current.current.doc)void outbox.save(next.doc,next.pageId)
    current.current=next
    setState(next)
  }
  function remember(snapshot:Snapshot) {
    past.current=[...past.current.slice(-39),snapshot]
    future.current=[]
  }
  function finish(cancel=false) {
    const start=before.current
    if(!start)return
    before.current=null
    setEditing(false)
    if(cancel)show(start)
    else if(JSON.stringify(start.doc)!==JSON.stringify(current.current.doc))remember(start)
  }
  function select(selected?:string) {
    finish()
    show({...current.current,selected})
  }
  function edit(id:string) {
    if(!isTextNode(current.current.doc.nodes[id]))return
    select(id)
    before.current=current.current
    setEditing(true)
  }
  function command(next:Snapshot) {
    finish()
    remember(current.current)
    show(next)
  }
  function add(kind:'heading'|'text'|'section') {
    finish()
    const next=insert(current.current,kind,crypto.randomUUID(),crypto.randomUUID())
    if(kind!=='section'){
      before.current=current.current
      setEditing(true)
      show(next)
    } else command(next)
  }
  function type(text:string) {
    if(before.current&&current.current.selected)show(changeText(current.current,current.current.selected,text))
  }
  function format(range:TextRange,kind:TextMark['kind'],link?:TextLink) {
    const snapshot=current.current
    if(!snapshot.selected)return
    const next=formatText(snapshot,snapshot.selected,range,kind,link)
    if(next===snapshot)return
    const start=before.current
    if(start&&JSON.stringify(start.doc)!==JSON.stringify(snapshot.doc))remember(start)
    remember(snapshot)
    before.current=next
    show(next)
  }
  function history(back:boolean) {
    finish()
    const next=(back?past:future).current.pop()
    if(!next)return
    const previous=current.current
    ;(back?future:past).current.push(previous)
    show(next)
    if(next.pageId!==previous.pageId||next.selected!==previous.selected){
      if(next.selected)focusCanvasNode(next.selected)
      else focusPage(next.pageId)
    }
  }
  function showRestored(){
    remember(current.current)
    const {document:doc,pageId}=outbox.draft
    current.current={doc,pageId}
    setState(current.current)
  }
  function beginNote(){ finish(); before.current=current.current }
  function typeNote(value:string){
    if(!before.current)beginNote()
    show(setNote(current.current,value))
  }
  function goTo(pageId:string){ finish(); show({doc:current.current.doc,pageId}) }
  return {goTo,showRestored,beginNote,typeNote,state,editing,select,edit,finish,command,add,type,format,history,
    canUndo:!!past.current.length||editing,canRedo:!!future.current.length}
}
