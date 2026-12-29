import type {Snapshot} from './commands'
import {parse,type Design,type DesignNode} from './schema'
import {appendChild} from './freeform'
import {hasLockedAncestor,nodeLocation} from './flow'
import type {Asset} from './photo'

type WorkRecord=Design['records'][string]
export function workPlacements(doc:Design,recordId:string){
 return Object.values(doc.nodes).filter(n=>n.kind==='project'&&n.recordId===recordId)
}
export function unusedProjects(doc:Design){
 const ids=new Set(Object.values(doc.nodes).map(n=>n.recordId))
 return Object.values(doc.records).filter(r=>r.kind==='project'&&!ids.has(r.id))
}
function editable(s:Snapshot){
 const node=s.doc.nodes[s.selected??'']
 if(!node?.recordId||node.kind!=='project'||hasLockedAncestor(s.doc,node.id))throw Error('Choose an unlocked project.')
 return node
}

function attach(doc:Design,pageId:string,selected:string|undefined,n:DesignNode){
 const page=doc.pages[pageId]
 if(!page)throw Error('Choose a destination page.')
 const section=selected&&nodeLocation(doc,selected)?.pageId===pageId?
   (page.sections.includes(selected)?selected:nodeLocation(doc,selected)?.ancestors[0]?.id):undefined
 let parent=doc.nodes[section??page.sections.at(-1)??'']
 if(!parent||parent.locked){
  const id=crypto.randomUUID()
  parent=doc.nodes[id]={id,kind:'section',state:'included',layout:{},children:[]}
  page.sections.push(id)
 }
 doc.nodes[n.id]=n
 appendChild(parent,n.id)
 return {doc:parse(doc),pageId,selected:n.id}
}

export function addWork(s:Snapshot,recordId?:string):Snapshot{
 const doc=structuredClone(s.doc)
 if(recordId&&!unusedProjects(doc).some(r=>r.id===recordId))throw Error('Choose an unused project.')
 const id=recordId??crypto.randomUUID()
 if(!recordId)doc.records[id]={id,kind:'project',state:'draft',title:'Untitled project',body:''}
 return attach(doc,s.pageId,s.selected,{id:crypto.randomUUID(),kind:'project',children:[],state:'draft',
  recordId:id,layout:{width:560,height:315},crop:'cover'})
}

export function editWork(s:Snapshot,content:Pick<WorkRecord,'title'|'body'>,local:Pick<DesignNode,'alt'|'caption'|'state'|'hideBody'>,image?:{id:string,asset:Asset}|null):Snapshot{
 const n=editable(s),doc=structuredClone(s.doc)
 const record=doc.records[n.recordId!]
 if(workPlacements(doc,record.id).some(p=>hasLockedAncestor(doc,p.id))&&
    (content.title!==record.title||content.body!==record.body||image!==undefined))
  throw Error('Unlock the other placements or unlink this project first.')
 record.title=content.title
 record.body=content.body
 if(image){doc.assets[image.id]=image.asset;record.assetId=image.id}
 if(image===null)delete record.assetId
 if(local.state==='included')record.state='included'
 Object.assign(doc.nodes[n.id],local)
 return {...s,doc:parse(doc)}
}

export function copyWork(s:Snapshot,pageId:string,unlink=false):Snapshot{
 const source=editable(s),doc=structuredClone(s.doc)
 const n=structuredClone(source)
 const recordId=crypto.randomUUID()
 doc.records[recordId]={...doc.records[source.recordId!],id:recordId}
 n.recordId=recordId
 if(unlink){
  doc.nodes[n.id]=n
  return {...s,doc:parse(doc)}
 }
 n.id=crypto.randomUUID()
 delete n.anchor
 if(doc.private[source.id])doc.private[n.id]=structuredClone(doc.private[source.id])
 return attach(doc,pageId,s.selected,n)
}

export function linkWork(s:Snapshot,sourceId:string):Snapshot{
 const n=editable(s),doc=structuredClone(s.doc)
 const source=doc.nodes[sourceId]
 if(source?.kind!=='project'||!source.recordId||source.recordId===n.recordId)throw Error('Choose another project as the source.')
 if(doc.records[n.recordId!].state!=='included'||doc.records[source.recordId].state!=='included')doc.nodes[n.id].state='draft'
 doc.nodes[n.id].recordId=source.recordId
 return {...s,doc:parse(doc)}
}

// Omit only the placement unless the creator confirms deletion of all uses.
export function removeWork(s:Snapshot,recordId:string,everywhere=false):Snapshot{
 const doc=structuredClone(s.doc)
 if(doc.records[recordId]?.kind!=='project')throw Error('Choose an existing project.')
 const matches=everywhere?workPlacements(doc,recordId):[editable(s)]
 if(matches.some(n=>n.recordId!==recordId||hasLockedAncestor(doc,n.id)))throw Error('Unlock all affected placements first.')
 for(const n of matches){
  const parent=nodeLocation(doc,n.id)!.ancestors.at(-1)!
  for(const ids of [parent.children,parent.layout.order,parent.phone?.order])if(ids)ids.splice(ids.indexOf(n.id),1)
  delete doc.nodes[n.id]
  delete doc.private[n.id]
 }
 if(everywhere)delete doc.records[recordId]
 return {doc:parse(doc),pageId:s.pageId}
}
