import {parse,type Design,type DesignNode} from './schema'
import {insert,type Snapshot} from './commands'

export function suggestSlug(label:string,used:string[],fallback='page'){
  const raw=label.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-')
  const stem=raw.slice(0,54).replace(/^-|-$/g,'')||fallback
  const reserved=new Set(['studio','api','assets','con','prn','aux','nul',...Array.from({length:9},(_,i)=>'com'+(i+1)),...Array.from({length:9},(_,i)=>'lpt'+(i+1)),...used])
  let name=stem
  for(let i=2;reserved.has(name);i++)name=stem+'-'+i
  return name
}
export function addPage(snapshot:Snapshot,name:string,id:string){
  const doc=structuredClone(snapshot.doc)
  const slug=suggestSlug(name,Object.values(doc.pages).map(p=>p.slug))
  doc.site.pageIds.push(id)
  doc.site.navigation.push(id)
  doc.pages[id]={name,id,slug,sections:[],state:'included'}
  return {doc:parse(doc),pageId:id}
}
export function editPage(s:Snapshot,patch:Partial<Design['pages'][string]>,menu?:boolean):Snapshot{
  const doc=structuredClone(s.doc)
  Object.assign(doc.pages[s.pageId],patch)
  if(menu!==undefined){
    if(menu&&!doc.site.navigation.includes(s.pageId))doc.site.navigation.push(s.pageId)
    if(!menu)doc.site.navigation=doc.site.navigation.filter(id=>id!==s.pageId)
  }
  return {...s,doc:parse(doc)}
}
export function editNode(s:Snapshot,patch:Partial<DesignNode>):Snapshot{
  if(!s.selected)throw Error('Select an item.')
  const doc=structuredClone(s.doc)
  Object.assign(doc.nodes[s.selected],patch)
  return {...s,doc:parse(doc)}
}
export function addButton(s:Snapshot,id:string,sectionId:string):Snapshot{
 const next=insert(s,'heading',id,sectionId)
 const pageId=s.doc.site.pageIds.find(p=>p!==s.pageId)??s.pageId
 return editNode(next,{kind:'link',text:s.doc.pages[pageId].name,link:{kind:'page',pageId}})
}
export function sectionTitle(d:Design,id:string){
 const section=d.nodes[id]
 return section.text||section.anchor||'Section '+(Object.values(d.pages).find(p=>p.sections.includes(id))!.sections.indexOf(id)+1)
}

export type PageJump = {pageId: string; sectionId?: string}

/** All rendered surfaces resolve stable IDs to document-relative paths. */
export function pageFile(doc:Design,pageId:string){
  const parts=['index.html']
  const visited=new Set<string>()
  for(let id:string|undefined=pageId;id&&id!==doc.site.homeId;id=doc.pages[id].parentId){
    if(!doc.pages[id]||visited.has(id))throw Error('Choose an available page.')
    visited.add(id)
    parts.unshift(doc.pages[id].slug)
  }
  return parts.join('/')
}
export function relative(doc:Design,from:string,file:string){
  return '../'.repeat(pageFile(doc,from).split('/').length-1)+file
}
export function anchor(doc:Design,id:string){
  return doc.nodes[id]?.anchor||'section-'+id
}
export function pageAddress(doc:Design,id:string){
  return '/'+pageFile(doc,id).slice(0,-'index.html'.length)
}
export function hasTarget(doc:Design,target:PageJump){
  const page=doc.pages[target.pageId]
  return !!page&&(!target.sectionId||page.sections.includes(target.sectionId))
}
export function href(doc:Design,from:string,target:PageJump){
  const fragment=target.sectionId?'#'+anchor(doc,target.sectionId):''
  return (target.pageId===from&&fragment?'':relative(doc,from,pageFile(doc,target.pageId)))+fragment
}
export function linkHref(doc:Design,from:string,link:import('./schema').DesignLink|undefined){
  if(link?.kind==='page')return hasTarget(doc,link)?href(doc,from,link):undefined
  if(link?.kind==='external')return link.url
  if(link?.kind==='email')return 'mailto:'+link.address.split('@').map(encodeURIComponent).join('@')
  return undefined
}
