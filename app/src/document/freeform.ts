import {parse,type Design,type DesignNode} from './schema'
import {flowChildren,hasLockedAncestor,nodeLocation} from './flow'
import type {Snapshot} from './commands'

export const free=(n?:DesignNode)=>n?.kind==='group'&&n.layout.mode==='freeform'
export function activeGroup({doc,selected}:Snapshot){
 if(!selected)return
 const n=doc.nodes[selected]
 const group=free(n)?n:nodeLocation(doc,selected)?.ancestors.at(-1)
 if(free(group))return group
}
export function appendChild(parent:DesignNode,id:string){
 parent.children.push(id)
 parent.layout.order?.push(id)
 parent.phone?.order?.push(id)
}
export function initialRect(group:DesignNode,kind:DesignNode['kind']){
 const size=kind==='image'||kind==='shape'?220:180
 const i=group.children.length%5
 return {x:24+i*44,y:24+i*36,width:size,height:kind==='image'||kind==='shape'?size:52,z:group.children.length}
}
function checked(s:Snapshot,doc:Design,selected?:string){
 return {doc:parse(doc),pageId:s.pageId,selected}
}
export function addGroup(s:Snapshot){
 const doc=structuredClone(s.doc),page=doc.pages[s.pageId]
 let key=(s.selected&&nodeLocation(doc,s.selected)?.ancestors[0]?.id)||
  (s.selected&&page.sections.includes(s.selected)?s.selected:page.sections.at(-1))
 if(!key||doc.nodes[key].locked){
   key=crypto.randomUUID()
   doc.nodes[key]={id:key,kind:'section',children:[],layout:{},state:'included'}
   page.sections.push(key)
 }
 const id=crypto.randomUUID()
 appendChild(doc.nodes[key],id)
 doc.nodes[id]={id,kind:'group',children:[],layout:{mode:'freeform',width:720},state:'included'}
 return checked(s,doc,id)
}
export function addShape(s:Snapshot,shape:NonNullable<DesignNode['shape']>){
 const group=activeGroup(s)
 if(!group||hasLockedAncestor(s.doc,group.id))throw Error('Select an unlocked freeform group.')
 const doc=structuredClone(s.doc),id=crypto.randomUUID()
 const {z,...layout}=initialRect(group,'shape')
 if(shape==='divider')layout.height=2
 doc.nodes[id]={id,kind:'shape',shape,decorative:true,children:[],layout,z,state:'included'}
 appendChild(doc.nodes[group.id],id)
 return checked(s,doc,id)
}
export function layerAction(s:Snapshot,action:'front'|'back'|'earlier'|'later'|'duplicate'|'ungroup'|'remove'){
 const doc=structuredClone(s.doc),id=s.selected!
 const n=doc.nodes[id],p=nodeLocation(doc,id)?.ancestors.at(-1)
 if(!p||hasLockedAncestor(doc,id))throw Error('Choose an unlocked layer.')
 if(action==='ungroup'){
   if(!free(n)||doc.private[id]||n.children.some(i=>doc.nodes[i].locked))throw Error('Keep the group until its private references are moved and children unlocked.')
   for(const list of [p.children,p.layout.order,p.phone?.order])if(list)list.splice(list.indexOf(id),1,...flowChildren(n))
   for(const child of n.children){
    const item=doc.nodes[child]
    delete item.z
    for(const size of [item.layout,item.phone])if(size){delete size.x;delete size.y}
    if(n.state!=='included')item.state=n.state
   }
   delete doc.nodes[id]
   return checked(s,doc,flowChildren(n)[0]??p.id)
 }
 if(!free(p)||n.children.length||n.recordId)throw Error('Choose a single graphic, label or photo.')
 if(action==='remove'){
   if(doc.private[id])throw Error('Move private references before removing this layer.')
   for(const list of [p.children,p.layout.order,p.phone?.order])if(list)list.splice(list.indexOf(id),1)
   delete doc.nodes[id]
   return checked(s,doc,p.id)
 }
 const stack=p.children.slice().sort((a,b)=>(doc.nodes[a].z??0)-(doc.nodes[b].z??0))
 if(action==='duplicate'){
  const copy=structuredClone(n)
  copy.id=crypto.randomUUID()
  delete copy.anchor
  copy.z=stack.length
  copy.layout.y=Math.min(5000,(n.layout.y??0)+16)
  doc.nodes[copy.id]=copy
  appendChild(p,copy.id)
  return checked(s,doc,copy.id)
 }
 if(action==='earlier'||action==='later'){
   const list=flowChildren(p),i=list.indexOf(id),j=i+(action==='earlier'?-1:1)
   if(!list[j])return s
   ;[list[i],list[j]]=[list[j],list[i]]
 }else{
   stack.splice(stack.indexOf(id),1)
   if(action==='front')stack.push(id)
   else stack.unshift(id)
 }
 stack.forEach((key,i)=>doc.nodes[key].z=i)
 return checked(s,doc,id)
}
export function moveIntoGroup(s:Snapshot,groupId:string){
 const id=s.selected!,doc=structuredClone(s.doc),n=doc.nodes[id],group=doc.nodes[groupId]
 const parent=nodeLocation(doc,id)?.ancestors.at(-1)
 if(!parent||!free(group)||!['image','text','heading','link','shape'].includes(n.kind)||
  hasLockedAncestor(doc,id)||hasLockedAncestor(doc,groupId)||parent===group||
  nodeLocation(doc,groupId)?.pageId!==s.pageId)throw Error('Choose an unlocked illustration on this page.')
 for(const list of [parent.children,parent.layout.order,parent.phone?.order])if(list)list.splice(list.indexOf(id),1)
 const {z,...rect}=initialRect(group,n.kind)
 n.z=z
 n.layout={...n.layout,...rect}
 appendChild(group,id)
 return checked(s,doc,id)
}
