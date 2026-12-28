import type {Design} from './schema'
import {mapNodeLinks} from './typography'

const changed=(a:unknown,b:unknown)=>JSON.stringify(a)!==JSON.stringify(b)
function collect(doc:Design,page:string){
 const ids=new Set<string>()
 function visit(id:string){ids.add(id);doc.nodes[id].children.forEach(visit)}
 doc.pages[page]?.sections.forEach(visit)
 return ids
}

// Rebuild only the chosen page. Keep the current site's other pages and theme.
// Names are deterministic so the reviewed result can be rebuilt on confirmation.
export function restorePage(current:Design,past:Design,pageId:string,slug?:string){
 const doc=structuredClone(current)
 const page=structuredClone(past.pages[pageId])
 const changes:string[]=[]
 if(!page||doc.nodes[pageId])throw Error('Choose a page with an available ID.')
 const prior=doc.pages[pageId]
 if(!prior){
  doc.site.pageIds.push(pageId)
  page.state='draft'
  changes.push('The deleted page returns as a draft outside the menu.')
 }
 if(page.parentId&&(!doc.pages[page.parentId]||pageId===doc.site.homeId)){
  delete page.parentId
  changes.push('The page returns at the top level.')
 }
 if(slug)page.slug=slug
 if(Object.values(doc.pages).some(p=>p.id!==pageId&&p.parentId===page.parentId&&p.slug===page.slug))
  throw Error('Choose another slug. This address is already in use.')
 const oldNodes=collect(doc,pageId),incoming=collect(past,pageId)
 for(const id of oldNodes){delete doc.nodes[id];delete doc.private[id]}
 delete doc.private[pageId]
 const reserved=new Set([...Object.keys(doc.nodes),...Object.keys(doc.pages),...Object.keys(doc.records),
  ...incoming,...Object.keys(past.records),pageId])
 let counter=0
 function fresh(){
  let id:string
  do{id='restored-'+(++counter)}while(reserved.has(id))
  reserved.add(id)
  return id
 }
 const map=new Map([...incoming].map(id=>[id,doc.nodes[id]||doc.pages[id]?fresh():id]))
 const remap=(id:string)=>map.get(id)??id
 const records=new Map<string,string>()
 const asset=(id?:string)=>{if(id)doc.assets[id]=structuredClone(past.assets[id])}
 function copyPrivate(id:string){
  const data=past.private[id]
  if(data){
   doc.private[remap(id)]=structuredClone(data)
   data.references?.forEach(asset)
  }
 }
 copyPrivate(pageId)
 page.sections=page.sections.map(remap)
 doc.pages[pageId]=page
 const themeChanged=changed(doc.site.theme,past.site.theme)
 if(themeChanged)changes.push('Previous theme values become local styles. Current site defaults stay in effect.')
 for(const id of incoming){
  const n=structuredClone(past.nodes[id])
  n.id=remap(id)
  n.children=n.children.map(remap)
  if(themeChanged)n.style={...past.site.theme,...n.style}
  for(const size of [n.layout,n.phone])if(size?.order)size.order=size.order.map(remap)
  mapNodeLinks(n,link=>link.kind==='page'&&link.pageId===pageId&&link.sectionId?{...link,sectionId:remap(link.sectionId)}:link)
  if(n.recordId){
   const record=past.records[n.recordId]
   if(!records.has(record.id)){
    let newId=record.id
    if(doc.records[record.id]&&changed(doc.records[record.id],record)){
     newId=fresh()
     changes.push('Independent copy of “'+record.title+'” keeps newer content elsewhere.')
    }
    doc.records[newId]={...structuredClone(record),id:newId}
    records.set(record.id,newId)
    asset(record.assetId)
   }
   n.recordId=records.get(record.id)
  }
  asset(n.assetId)
  copyPrivate(id)
  doc.nodes[n.id]=n
 }
 for(const n of Object.values(doc.nodes))mapNodeLinks(n,link=>{
  if(link.kind!=='page')return link
  const target=link.sectionId?Object.values(doc.pages).find(p=>p.sections.includes(link.sectionId!)):doc.pages[link.pageId]
  if(target)return {...link,pageId:target.id}
  changes.push('Repair the link on '+(n.text||n.id)+'.')
  return {kind:'unresolved',label:'Missing destination'}
 })
 return {document:doc,changes}
}

export function compareDesigns(a:Design,b:Design){
 function differentKeys(left:Record<string,unknown>,right:Record<string,unknown>){
  return [...new Set([...Object.keys(left),...Object.keys(right)])].filter(k=>changed(left[k],right[k]))
 }
 const records=new Set(differentKeys(a.records,b.records))
 const pages=[...new Set([...a.site.pageIds,...b.site.pageIds])].filter(page=>{
  if(changed(a.pages[page],b.pages[page])||changed(a.private[page],b.private[page]))return true
  return [...collect(a,page)].some(k=>changed(a.nodes[k],b.nodes[k])||changed(a.private[k],b.private[k])||
   records.has(a.nodes[k].recordId??''))
 })
 return {pages,records:[...records],assets:differentKeys(a.assets,b.assets),site:changed(a.site,b.site)}
}
