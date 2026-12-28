import type {Design, DesignNode} from './schema'
import {nodeLinks} from './typography'

export type ReviewIssue = {
  code: string
  severity: 'block'|'warning'
  pageId: string
  nodeId?: string
  message: string
}
export function projectVisitor(source: Design) {
  const issues: ReviewIssue[] = []
  const keptPages = new Set(source.site.pageIds.filter(id => {
    for (let cursor: string|undefined = id; cursor; cursor = source.pages[cursor].parentId) {
      if (source.pages[cursor].state !== 'included') return false
    }
    return true
  }))
  const document: Design = {
    version:2,
    site:{
      title:source.site.title, homeId:source.site.homeId,
      pageIds:source.site.pageIds.filter(id => keptPages.has(id)),
      navigation:source.site.navigation.filter(id => keptPages.has(id)),
      navigationLabels:source.site.navigationLabels&&Object.fromEntries(Object.entries(source.site.navigationLabels).filter(([id])=>keptPages.has(id)&&source.site.navigation.includes(id))),
      theme:source.site.theme
    },
    pages:{}, nodes:{}, records:{}, assets:{}, private:{}
  }
  const media = new Set<string>()
  function visit(id:string,pageId:string):string[] {
    const n=source.nodes[id]
    if(n.state!=='included'||n.layout.hidden) return []
    const record=n.recordId?source.records[n.recordId]:undefined
    if(record && record.state!=='included') return []
    const children=n.children.flatMap(child=>visit(child,pageId))
    const layout={...n.layout, order:n.layout.order?.filter(id=>children.includes(id))}
    const phone=n.phone && {...n.phone,order:n.phone.order?.filter(id=>children.includes(id))}
    const item:DesignNode={
      id, kind:n.kind, state:'included', children, layout, phone,
      text:n.text, z:n.z,shape:n.shape,headingLevel:n.headingLevel, textFormat:n.textFormat, marks:n.marks, link:n.link, anchor:n.anchor, assetId:n.assetId,
      alt:n.alt, caption:n.caption, mask:n.mask, crop:n.crop, decorative:n.decorative, style:n.style
    }
    document.nodes[id]=item
    const report=(code:string,message:string,severity:ReviewIssue['severity']='block')=>issues.push({code,message,severity,nodeId:id,pageId})
    if(!['section','group','heading','text','link','image','shape','project'].includes(n.kind))report('unsupported','This item cannot be exported yet.')
    if(n.kind==='project'){
      if(!record){report('project-missing','Choose content for this project.');return [id]}
      item.recordId=record.id
      item.hideBody=n.hideBody
      const prior=document.records[record.id]
      document.records[record.id]={id:record.id,kind:'project',state:'included',title:record.title,
        body:n.hideBody?prior?.body??'':record.body,assetId:record.assetId}
      if(record.assetId){
        media.add(record.assetId)
        document.assets[record.assetId]=source.assets[record.assetId]
        if(!n.alt?.trim())report('image-description','Describe the project image.','warning')
      }else{delete item.alt;delete item.caption}
    }
    if(n.kind==='image'){
      if(n.assetId&&source.assets[n.assetId]?.purpose==='display'){
        media.add(n.assetId)
        document.assets[n.assetId]=source.assets[n.assetId]
      }else report('image-missing','Choose a display image.')
      if(!n.decorative&&!n.alt?.trim())report('image-description','Add an image description or mark it decorative.','warning')
    }
    return [id]
  }
  for(const id of document.site.pageIds){
    const p=source.pages[id]
    document.pages[id]={id,name:p.name,slug:p.slug,entryDate:p.entryDate,parentId:p.parentId,state:'included',
      sections:p.sections.flatMap(section=>visit(section,id)),metadata:p.metadata}
  }
  if(!keptPages.has(source.site.homeId))issues.push({severity:'block',code:'home-missing',pageId:source.site.homeId,message:'Include the Home page.'})
  function inspect(id:string,pageId:string){
    const n=document.nodes[id]
    const broken=nodeLinks(n).some(link=>link.kind==='unresolved'||(link.kind==='page'&&
      (!document.pages[link.pageId]||(link.sectionId&&!document.pages[link.pageId].sections.includes(link.sectionId)))))
    if(broken||(n.kind==='link'&&!n.link)){
      issues.push({severity:'block',code:'link-missing',pageId,nodeId:id,
        message:n.kind==='link'?'Choose an included destination for this button.':'Choose an included destination for this inline link.'})
    }
    n.children.forEach(child=>inspect(child,pageId))
  }
  function hasBody(id:string):boolean{
    const n=document.nodes[id]
    return (n.kind==='text'&&!!n.text?.trim())||n.children.some(hasBody)
  }
  for(const p of Object.values(document.pages)){
    p.sections.forEach(id=>inspect(id,p.id))
    if(p.entryDate&&!p.sections.some(hasBody))issues.push({
      severity:'block',code:'entry-empty',pageId:p.id,message:'Add article text or exclude this dated entry.'
    })
  }
  return {document,media:[...media].sort(),issues}
}
