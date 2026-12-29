import type {Snapshot} from './commands'
import {parse,type Design,type DesignNode} from './schema'

export type Placement = 'before'|'after'|'left'|'right'
export const placements = [
 {value:'before', label:'Before'}, {value:'after', label:'After'},
 {value:'left', label:'Beside left'}, {value:'right', label:'Beside right'},
] as const

export const flowChildren=(node:DesignNode)=>node.layout.order??node.children

export type NodeLocation = {pageId:string, ancestors:DesignNode[]}
export function nodeLocation(doc:Design,id:string):NodeLocation|undefined{
 function locate(ids:string[],ancestors:DesignNode[]):DesignNode[]|undefined{
  for(const key of ids){
   if(key===id)return ancestors
   const node=doc.nodes[key]
   const found=locate(node.children,[...ancestors,node])
   if(found)return found
  }
 }
 for(const pageId of doc.site.pageIds){
  const ancestors=locate(doc.pages[pageId].sections,[])
  if(ancestors)return {pageId,ancestors}
 }
}
export function hasLockedAncestor(doc:Design,id:string){
 return !!doc.nodes[id]?.locked||!!nodeLocation(doc,id)?.ancestors.some(node=>node.locked)
}
function hasLockedDescendant(doc:Design,node:DesignNode):boolean{
 return !!node.locked||node.children.some(id=>hasLockedDescendant(doc,doc.nodes[id]))
}

function destination(doc:Design,targetId:string,position:Placement){
 const location=nodeLocation(doc,targetId)
 const parent=location?.ancestors.at(-1)
 if(!location||!parent)return
 // A vertical move beside a grid item places the source in the nearest stack.
 if(position==='before'||position==='after'){
  for(let index=location.ancestors.length-1; index>=0; index--){
   const container=location.ancestors[index]
   if(container.layout.mode==='freeform')return
   if(container.layout.mode!=='columns'&&container.layout.mode!=='grid'){
    return {parent:container, sibling:location.ancestors[index+1]?.id??targetId}
   }
  }
  return {parent,sibling:targetId,stack:true}
 }
 return parent.layout.mode==='freeform'?undefined:{parent,sibling:targetId}
}
export function placementProblem(doc:Design,sourceId:string,targetId:string,position?:Placement){
 const source=doc.nodes[sourceId], target=doc.nodes[targetId]
 if(!source||!target)return 'Choose an existing object.'
 if(source.kind==='section'||target.kind==='section')return 'Select an object inside a section.'
 if(sourceId===targetId)return 'Choose a different object.'
 const targetPath=nodeLocation(doc,targetId)
 if(targetPath?.ancestors.some(n=>n.id===sourceId))return 'A group cannot move inside itself.'
 if(hasLockedAncestor(doc,sourceId)||hasLockedDescendant(doc,source))return 'Unlock this object and its group before moving it.'
 if(hasLockedAncestor(doc,targetId))return 'Unlock the destination before moving here.'
 if(position&&!destination(doc,targetId,position))return 'Choose an object in flow. Use Arrange for freeform groups.'
 if(position&&(position==='left'||position==='right')&&hasLockedDescendant(doc,target))
  return 'Unlock objects in the destination before making columns.'
 if(position&&(position==='before'||position==='after')){
  const dest=destination(doc,targetId,position)
  if(dest?.stack&&hasLockedDescendant(doc,dest.parent))return 'Unlock objects in this row before stacking.'
 }
}
function updateOrder(node:DesignNode,apply:(ids:string[])=>string[]){
 node.children=apply(node.children)
 if(node.layout.order)node.layout.order=apply(node.layout.order)
 if(node.phone?.order)node.phone.order=apply(node.phone.order)
}

export function movePlacement(snapshot:Snapshot,sourceId:string,targetId:string,position:Placement,groupId=crypto.randomUUID()):Snapshot{
 const reason=placementProblem(snapshot.doc,sourceId,targetId,position)
 if(reason)throw Error(reason)
 const doc=structuredClone(snapshot.doc)
 const origin=nodeLocation(doc,sourceId)
 const target=nodeLocation(doc,targetId)
 const dest=destination(doc,targetId,position)
 const prior=origin?.ancestors.at(-1)
 if(!prior||!target||!dest)throw Error('Choose an object and destination inside a section.')
 updateOrder(prior,ids=>ids.filter(id=>id!==sourceId))
 const isSide=position==='left'||position==='right'
 const first=position==='left'||position==='before'
 const {parent,sibling,stack}=dest
 if(stack)parent.layout.mode='stack'
 if(isSide&&parent.layout.mode!=='columns'&&parent.layout.mode!=='grid'){
  if(doc.nodes[groupId]||doc.pages[groupId])throw Error('Choose a unique group.')
  doc.nodes[groupId]={id:groupId,kind:'group',state:'included',
   layout:{mode:'columns'},children:first?[sourceId,sibling]:[sibling,sourceId]}
  updateOrder(parent,ids=>ids.map(id=>id===sibling?groupId:id))
 }else{
  updateOrder(parent,ids=>{
   const offset=ids.indexOf(sibling)
   if(offset<0)throw Error('Choose a different object.')
   const index=offset+(first?0:1)
   return [...ids.slice(0,index),sourceId,...ids.slice(index)]
  })
 }
 // Remove empty temporary columns. Preserve named destinations and creator notes.
 if(prior!==parent&&prior.kind==='group'&&prior.layout.mode==='columns'&&
    !prior.children.length&&!prior.anchor&&!prior.text&&!doc.private[prior.id]){
  const wrapper=origin?.ancestors.at(-2)
  if(wrapper){updateOrder(wrapper,ids=>ids.filter(id=>id!==prior.id));delete doc.nodes[prior.id]}
 }
 return {doc:parse(doc),pageId:target.pageId,selected:sourceId}
}

export type FlowPatch=Pick<DesignNode['layout'],'mode'|'gap'|'padding'|'alignItems'|'minWidth'|'columns'>
export function setFlow(snapshot:Snapshot,id:string,patch:FlowPatch):Snapshot{
 const n=snapshot.doc.nodes[id]
 if(!n||!['section','group'].includes(n.kind))throw Error('Choose a layout container.')
 if(hasLockedAncestor(snapshot.doc,id))throw Error('Unlock this layout before changing it.')
 return {...snapshot,doc:parse({...snapshot.doc,nodes:{...snapshot.doc.nodes,[id]:{...n,layout:{...n.layout,...patch}}}})}
}

export function placementSibling(doc:Design,targetId:string,position:Placement){
 return destination(doc,targetId,position)?.sibling??targetId
}

export function flowLeaves(doc:Design,ids:string[]):string[]{
 return ids.flatMap(id=>{
  const n=doc.nodes[id]
  return n.children.length?flowLeaves(doc,flowChildren(n)):[id]
 })
}
