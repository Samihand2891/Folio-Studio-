import {activeGroup,appendChild,initialRect} from './freeform'
import {hasLockedAncestor} from './flow'
import { parse, type Design } from './schema'
import {isTextNode,remapTextMarks} from './typography'

export type Snapshot = { doc: Design, pageId:string, selected?:string }
export function insert(snapshot: Snapshot, kind: 'heading'|'text'|'section', id: string, sectionId: string): Snapshot {
  const {pageId}=snapshot
  const doc = structuredClone(snapshot.doc)
  const page = doc.pages[pageId]
  const group=activeGroup(snapshot)
  let parent = group?.id??page.sections.find(k=>k===snapshot.selected || doc.nodes[k].children.includes(snapshot.selected ?? ''))
    ?? page.sections.at(-1)
  if (kind==='section'||!parent||hasLockedAncestor(doc,parent)) {
    parent=sectionId
    page.sections.push(parent)
    doc.nodes[parent]={id:parent,kind:'section',state:'included',layout:{mode:'stack'},children:[]}
  }
  if (kind!=='section') {
    if(hasLockedAncestor(doc,parent))throw Error("Unlock the parent first.")
    const {z,...layout}=group?initialRect(group,kind):{z:undefined}
    appendChild(doc.nodes[parent],id)
    doc.nodes[id]={id,kind,state:'included',text:kind==='heading'?'Heading':'Paragraph',layout,z,children:[]}
  }
  return { doc:parse(doc),pageId,selected:kind==='section'?sectionId:id }
}

export function changeText(snapshot: Snapshot, id: string, text: string): Snapshot {
  const {doc}=snapshot
  const node=doc.nodes[id]
  if (!isTextNode(node)) throw Error('Choose an editable text block.')
  return {...snapshot,doc:parse({...doc,nodes:{...doc.nodes,[id]:{...node,text,marks:remapTextMarks(node.marks,node.text??'',text)}}})}
}

export function setNote(snapshot:Snapshot,notes:string):Snapshot {
  const id=snapshot.selected??snapshot.pageId
  const entries={...snapshot.doc.private}
  const entry={...entries[id]}
  if(notes)entry.notes=notes
  else delete entry.notes
  if(Object.keys(entry).length)entries[id]=entry
  else delete entries[id]
  return {...snapshot,doc:parse({...snapshot.doc,private:entries})}
}
