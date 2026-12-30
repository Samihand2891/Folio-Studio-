import {pageAddress,sectionNodes,suggestSlug,type Design} from '../../../document'
import type {Composition} from './composition'
import type {Placement} from './intent'

type Detail={project:Placement,id:string,slug:string,parentId?:string}

function existingDetail(c:Composition,project:Placement,requested?:string){
  const node=c.visible.nodes[project.id]
  const link=node.link
  if(!link)return false
  const page=link.kind==='page'&&link.pageId!==project.pageId?c.visible.pages[link.pageId]:undefined
  const ids=page?sectionNodes(c.visible,page.sections):[]
  const matching=ids.filter(id=>c.visible.nodes[id].kind==='project'&&c.visible.nodes[id].recordId===node.recordId)
  if(!page||!matching.length||(requested&&requested!==pageAddress(c.visible,page.id))){
    c.outcomes.push({feature:'detail',targetId:project.id,status:'needs-input',
      message:'This title already has a different destination. Confirm the link on the canvas first.'})
    return true
  }
  if(!matching.some(id=>hasContent(c.visible,id))){
    c.outcomes.push({feature:'detail',targetId:project.id,pageId:page.id,status:'needs-input',
      message:'Include a visible summary or image on the linked project page.'})
    return true
  }
  c.outcomes.push({feature:'detail',status:'ready',targetId:project.id,pageId:page.id,
    message:'Open the existing project page.'})
  const back=ids.find(id=>c.links(id).some(l=>l.kind==='page'&&l.pageId===project.pageId&&l.sectionId===project.sectionId))
  c.outcomes.push({feature:'return',targetId:back??project.id,pageId:project.pageId,sectionId:project.sectionId,
    status:back?'ready':'needs-input',message:back?'Return to the original section.':'Add a return link to the original section on the existing detail page.'})
  return true
}

function hasContent(visible:Design,id:string){
  const n=visible.nodes[id],record=visible.records[n.recordId!]
  return !!record.assetId||(!n.hideBody&&!!record.body.trim())
}

function backLink(c:Composition,p:Placement){
  return c.addNode({kind:'link',text:'Back to projects',link:{kind:'page',pageId:p.pageId,sectionId:p.sectionId}})
}

function createDetail(c:Composition,detail:Detail,index:number,total:number){
  const {project:p,id,slug,parentId}=detail
  const original=c.visible.nodes[p.id]
  // A new placement references the same included record. Descriptive text
  // and display choices are copied only from the visitor-safe placement.
  const heading=c.addNode({kind:'heading',headingLevel:1,
    text:total===1?'Project':'Project '+String(index+1).padStart(2,'0')+' / '+String(total).padStart(2,'0'),
    style:c.intent.keepType?undefined:{font:'mono',fontSize:15,bold:true}})
  const layout={...original.layout,mode:'stack' as const}
  const {width,height}=layout
  if(width&&height&&width<940&&940*height/width<=5000&&!original.phone&&!c.intent.preservePhone){
    layout.width=940
    layout.height=940*height/width
  }
  const content=c.addNode({kind:'project',recordId:original.recordId,hideBody:original.hideBody,
    caption:original.caption,alt:original.alt,crop:original.crop,mask:original.mask,style:original.style,
    layout,phone:original.phone})
  const back=backLink(c,p)
  const root=c.addNode({kind:'section',layout:{mode:'stack',gap:24},children:[heading,content,back]})
  c.addPage({id,name:p.title,slug,parentId,state:'included',sections:[root]})
  c.update(p.id,{link:{kind:'page',pageId:id}})
  c.outcomes.push({feature:'detail',status:'ready',targetId:p.id,pageId:id,
    message:'Open this project title to read its linked record on a shareable page.'})
  c.outcomes.push({feature:'return',status:'ready',targetId:back,pageId:p.pageId,sectionId:p.sectionId,
    message:'Return to the section containing the original project.'})
}

// Nested destinations need a real parent in v2. Make a navigable index, never
// an additional project record or an empty placeholder.
function createIndex(c:Composition,id:string,slug:string,details:Detail[]){
  const title=c.addNode({kind:'heading',headingLevel:1,text:'Projects'})
  const links=details.map(d=>c.addNode({kind:'link',text:d.project.title,link:{kind:'page',pageId:d.id}}))
  const root=c.addNode({kind:'section',layout:{mode:'stack',gap:18},children:[title,...links,backLink(c,details[0].project)]})
  c.addPage({id,name:'Projects',slug,state:'included',sections:[root]})
  c.outcomes.push({feature:'destination',status:'ready',targetId:root,pageId:id,
    message:'A project index provides the parent address for the nested pages. The menu is unchanged.'})
}

function parentPaths(source:Design){
  return new Map(source.site.pageIds.map(id=>[pageAddress(source,id),id]))
}

export function addDetails(c:Composition){
  const {intent,source,visible}=c
  const paths=parentPaths(source)
  const reserved=new Set([...c.routes.values()].filter(r=>r.kind==='route').map(r=>r.destination))
  const used=[source.pages[source.site.homeId].slug,...[...paths.keys(),...reserved].map(path=>path.split('/')[1])]
  const parents=new Map<string,string>()
  const details:Detail[]=[]
  const ordered=intent.ordered.length&&c.outcomes.some(o=>o.feature==='layout'&&o.status==='ready')?
    intent.ordered:c.outcomes.filter(o=>o.feature==='lead'&&o.status==='ready').map(o=>o.targetId!)
  const priority=new Map(ordered.map((id,i)=>[id,i]))
  const list=[...c.placements].sort((a,b)=>(priority.get(a.id)??ordered.length)-(priority.get(b.id)??ordered.length))
  for(const p of list){
    const route=c.routes.get(p.id)!
    const requested=route.kind==='route'?route.destination:undefined
    const need=(message:string)=>c.outcomes.push({feature:'detail',status:'needs-input',targetId:p.id,pageId:p.pageId,message})
    if(intent.singlePage){
      if(requested)need('Confirm whether to keep one page or use the mapped address.')
      continue
    }
    if(!requested&&(!intent.wantsDetails&&(intent.compact||!intent.portfolio)||route.kind!=='repeat'))continue
    if(existingDetail(c,p,requested))continue
    if(p.blocked){need('The protected project cannot receive a new link.');continue}
    if(!hasContent(visible,p.id)){
      need('Include project text or an image for the detail page.')
      continue
    }
    const path=requested??'/'+suggestSlug(p.title,used,'project')+'/'
    const segments=path.split('/').filter(Boolean)
    const slug=segments.pop()!
    const parentPath='/'+segments.join('/')+'/'
    let parentId:string|undefined
    if(segments.length){
      parentId=paths.get(parentPath)??parents.get(parentPath)
      if(parentId&&!visible.pages[parentId]&&!parents.has(parentPath)||
        !parentId&&(segments.length!==1||reserved.has(parentPath)||segments[0]===source.pages[source.site.homeId].slug)){
        need('Choose an existing included parent or one new top-level project index.')
        continue
      }
    }
    if(paths.has(path)||parents.has(path)||!segments.length&&slug===source.pages[source.site.homeId].slug){
      need('This address is already in use. Choose another project address.')
      continue
    }
    const needsIndex=segments.length&&!parentId
    if(c.pageCount+parents.size+details.length+(needsIndex?2:1)>30){
      need('The design is limited to 30 pages. Free space or use a single-page index.')
      continue
    }
    if(needsIndex){
      parentId=c.id()
      parents.set(parentPath,parentId)
    }
    const id=c.id()
    details.push({id,project:p,slug,parentId})
    paths.set(path,id)
    used.push(segments[0]??slug)
  }
  for(const [path,id] of parents)createIndex(c,id,path.split('/')[1],details.filter(d=>d.parentId===id))
  details.forEach((detail,index)=>createDetail(c,detail,index,details.length))
  if(intent.singlePage&&list.length&&!intent.wantsDetails){
    const multiple=list.some(p=>{
      const link=visible.nodes[p.id].link
      return p.pageId!==list[0].pageId||(link?.kind==='page'&&link.pageId!==p.pageId)
    })
    c.outcomes.push(multiple?{feature:'detail',status:'needs-input',message:'Existing project pages and links are preserved. Confirm how to consolidate them first.'}:
      {feature:'detail',status:'ready',message:'The project list stays on the original page. No new pages were added.'})
  }
}
