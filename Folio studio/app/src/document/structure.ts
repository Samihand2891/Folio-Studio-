import {anchor,hasTarget,pageAddress,suggestSlug,type PageJump} from './pages'
import {parse,type Design,type DesignLink} from './schema'
import {mapNodeLinks,nodeLinks} from './typography'
import type {Snapshot} from './commands'

const portableSlug=/^[a-z0-9]+(-[a-z0-9]+)*$/
const reserved=/^(api|assets|studio|con|prn|aux|nul|com[1-9]|lpt[1-9])$/
export function sectionNodes(doc:Design,roots:string[]){
  const ids:string[]=[]
  const walk=(id:string)=>{
    ids.push(id)
    doc.nodes[id].children.forEach(walk)
  }
  roots.forEach(walk)
  return ids
}

function checkUnlocked(doc:Design,ids:string[]){
  if(ids.some(id=>{const n=doc.nodes[id];return n&&'locked' in n&&n.locked===true})){
    throw Error('Unlock this section and its contents before moving or deleting it.')
  }
}

function reorder(ids:string[],id:string,direction:-1|1){
  const index=ids.indexOf(id)
  if(index<0||index+direction<0||index+direction>=ids.length)return false
  ;[ids[index],ids[index+direction]]=[ids[index+direction],ids[index]]
  return true
}
export function reorderPage(snapshot:Snapshot,id:string,direction:-1|1,navigation=false){
  const doc=structuredClone(snapshot.doc)
  if(!reorder(navigation?doc.site.navigation:doc.site.pageIds,id,direction))return snapshot
  return {...snapshot,doc:parse(doc)}
}
export function reorderSection(snapshot:Snapshot,id:string,direction:-1|1){
  const doc=structuredClone(snapshot.doc)
  checkUnlocked(doc,sectionNodes(doc,[id]))
  if(!reorder(doc.pages[snapshot.pageId].sections,id,direction))return snapshot
  return {...snapshot,doc:parse(doc)}
}
export function addressSuggestion(doc:Design,id:string,name:string,parentId?:string){
  const base=parentId&&parentId!==doc.site.homeId?parentId:undefined
  const siblings=Object.values(doc.pages).filter(p=>p.id!==id&&(p.parentId===doc.site.homeId?undefined:p.parentId)===base)
  return suggestSlug(name,siblings.map(p=>p.slug))
}
function checkAddresses(before:Design,doc:Design){
  const old=new Map(before.site.pageIds.map(id=>[id,pageAddress(before,id)]))
  const paths=new Map<string,string>()
  for(const id of doc.site.pageIds){
    const address=pageAddress(doc,id)
    const prior=paths.get(address)
    if(prior&&(old.get(id)!==address||old.get(prior)!==address)){
      throw Error('That address is already in use. Choose another page address.')
    }
    paths.set(address,id)
  }
}
export function setPageAddress(snapshot:Snapshot,id:string,slug:string,parentId?:string){
  if(slug.length>64||!portableSlug.test(slug)||reserved.test(slug))throw Error('Use 1–64 lowercase letters, numbers and single hyphens. Choose an address that is not reserved.')
  const doc=structuredClone(snapshot.doc)
  const page=doc.pages[id]
  if(!page)throw Error('Choose an existing page.')
  if(parentId&&(!doc.pages[parentId]||id===doc.site.homeId))throw Error('Home must stay at the top level.')
  for(let cursor=parentId;cursor;cursor=doc.pages[cursor].parentId){
    if(cursor===id)throw Error('A page cannot be nested under itself or its descendants.')
  }
  page.slug=slug
  page.parentId=parentId
  if(Object.values(doc.pages).some(p=>p.id!==id&&p.parentId===parentId&&p.slug===slug))throw Error('That address is already in use.')
  checkAddresses(snapshot.doc,doc)
  return {...snapshot,doc:parse(doc)}
}
export function changeHome(snapshot:Snapshot,id:string){
  const doc=structuredClone(snapshot.doc)
  if(!doc.pages[id]||doc.pages[id].parentId)throw Error('Move this page to the top level first.')
  doc.site.homeId=id
  doc.pages[id].state='included'
  checkAddresses(snapshot.doc,doc)
  return {doc:parse(doc),pageId:id}
}
export function addressChanges(before:Design,after:Design){
  return after.site.pageIds.flatMap(id=>{
    const from=before.pages[id]?pageAddress(before,id):''
    const to=pageAddress(after,id)
    return from===to?[]:[{id,name:after.pages[id].name,from,to}]
  })
}

export function moveSection(snapshot:Snapshot,sectionId:string,targetPageId:string,makeAnchor?:string){
  const doc=structuredClone(snapshot.doc)
  const origin=Object.values(doc.pages).find(p=>p.sections.includes(sectionId)),target=doc.pages[targetPageId]
  if(!origin||!target)throw Error('Choose an existing section and destination page.')
  if(origin.id===target.id)return snapshot
  checkUnlocked(doc,sectionNodes(doc,[sectionId]))
  const taken=target.sections.flatMap(id=>sectionNodes(doc,[id]).map(nodeId=>anchor(doc,nodeId)))
  const existing=anchor(doc,sectionId)
  const replacement=makeAnchor?.trim()
  if(taken.includes(replacement||existing)){
    throw Error('Choose a different section address. Try “'+suggestSlug(doc.nodes[sectionId].text||existing,taken,'section')+'”.')
  }
  if(replacement)doc.nodes[sectionId].anchor=replacement
  origin.sections=origin.sections.filter(id=>id!==sectionId)
  target.sections.push(sectionId)
  for(const node of Object.values(doc.nodes))mapNodeLinks(node,link=>
    link.kind==='page'&&link.sectionId===sectionId?{...link,pageId:targetPageId}:link)
  return {doc:parse(doc),pageId:targetPageId,selected:sectionId}
}

export function duplicatePage(snapshot:Snapshot,pageId:string,makeId=()=>crypto.randomUUID()){
  const doc=structuredClone(snapshot.doc)
  const original=doc.pages[pageId]
  if(!original||doc.site.pageIds.length>=30)throw Error('Keep at most 30 pages.')
  const allocated=new Set([...Object.keys(doc.pages),...Object.keys(doc.nodes),...Object.keys(doc.records)])
  const fresh=()=>{
    let id:string
    do{id=makeId()}while(allocated.has(id))
    allocated.add(id)
    return id
  }
  const id=fresh()
  const ids=sectionNodes(doc,original.sections)
  const mapping=new Map(ids.map(id=>[id,fresh()]))
  const remap=(nodeId:string)=>mapping.get(nodeId)??nodeId
  const name=original.name.slice(0,145)+' copy'
  const base=original.parentId===doc.site.homeId?undefined:original.parentId
  const used=Object.values(doc.pages).filter(p=>(p.parentId===doc.site.homeId?undefined:p.parentId)===base).map(p=>p.slug)
  doc.pages[id]={...original,id,name,slug:suggestSlug(name,used),state:'draft',sections:original.sections.map(remap)}
  doc.site.pageIds.splice(doc.site.pageIds.indexOf(pageId)+1,0,id)
  if(doc.private[pageId])doc.private[id]=structuredClone(doc.private[pageId])
  for(const originalId of ids){
    const node=structuredClone(doc.nodes[originalId])
    node.id=remap(node.id)
    node.children=node.children.map(remap)
    for(const layout of [node.layout,node.phone])if(layout?.order)layout.order=layout.order.map(remap)
    if(node.recordId){
      const record=doc.records[node.recordId]
      node.recordId=fresh()
      doc.records[node.recordId]={...structuredClone(record),id:node.recordId}
    }
    mapNodeLinks(node,link=>{
      if(link.kind!=='page'||link.pageId!==pageId)return link
      return {kind:'page',pageId:id,sectionId:link.sectionId?remap(link.sectionId):undefined}
    })
    if(doc.private[originalId])doc.private[node.id]=structuredClone(doc.private[originalId])
    doc.nodes[node.id]=node
  }
  checkAddresses(snapshot.doc,doc)
  return {doc:parse(doc),pageId:id}
}

export type RemovalTarget={kind:'page'|'section';id:string}
function isRemoved(link:DesignLink,pages:Set<string>,sections:Set<string>){
  return link.kind==='page'&&(pages.has(link.pageId)||!!link.sectionId&&sections.has(link.sectionId))
}
export function removalImpact(doc:Design,target:RemovalTarget){
  const pages=new Set<string>()
  const sections=new Set<string>()
  if(target.kind==='page'){
    if(!doc.pages[target.id])throw Error('Choose an existing page.')
    if(target.id===doc.site.homeId)throw Error('Choose a new Home page before deleting this page.')
    const visit=(id:string)=>{
      pages.add(id)
      doc.pages[id].sections.forEach(section=>sections.add(section))
      doc.site.pageIds.filter(page=>doc.pages[page].parentId===id).forEach(visit)
    }
    visit(target.id)
  }else{
    if(!Object.values(doc.pages).some(p=>p.sections.includes(target.id)))throw Error('Choose an existing section.')
    sections.add(target.id)
  }
  const nodes=new Set(sectionNodes(doc,[...sections]))
  checkUnlocked(doc,[...nodes])
  const links=Object.values(doc.pages).flatMap(p=>sectionNodes(doc,p.sections).flatMap(id=>{
    const node=doc.nodes[id]
    if(nodes.has(id)||!nodeLinks(node).some(link=>isRemoved(link,pages,sections)))return []
    return [{pageId:p.id,nodeId:id,label:node.text?.slice(0,90)||node.kind}]
  }))
  return {pages,sections,nodes,links}
}

export function removeTarget(snapshot:Snapshot,target:RemovalTarget,replacement?:DesignLink){
  const doc=structuredClone(snapshot.doc)
  const {pages,sections,nodes,links}=removalImpact(doc,target)
  if(replacement&&(replacement.kind==='unresolved'||isRemoved(replacement,pages,sections)||
    replacement.kind==='page'&&!hasTarget(doc,replacement as PageJump)))throw Error('Choose a destination that will remain available.')
  for(const id of pages){
    delete doc.pages[id]
    delete doc.private[id]
    if(doc.site.navigationLabels)delete doc.site.navigationLabels[id]
  }
  for(const id of nodes){
    delete doc.nodes[id]
    delete doc.private[id]
  }
  for(const p of Object.values(doc.pages))p.sections=p.sections.filter(id=>!sections.has(id))
  doc.site.pageIds=doc.site.pageIds.filter(id=>!pages.has(id))
  doc.site.navigation=doc.site.navigation.filter(id=>!pages.has(id))
  for(const {nodeId} of links){
    const node=doc.nodes[nodeId]
    const direct=node.link
    mapNodeLinks(node,link=>{
      if(!isRemoved(link,pages,sections))return link
      if(replacement)return {...replacement}
      if(link===direct&&node.kind==='link')return {kind:'unresolved',label:'Removed destination'}
      return undefined
    })
  }
  return {doc:parse(doc),pageId:pages.has(snapshot.pageId)?doc.site.homeId:snapshot.pageId,
    selected:snapshot.selected&&nodes.has(snapshot.selected)?undefined:snapshot.selected}
}
