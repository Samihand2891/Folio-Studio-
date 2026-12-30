import {Composition,readingOrder} from './composition'
import type {Placement} from './intent'

function introduction(c:Composition,first:Placement){
  const {nodes,pages}=c.visible
  const {compact,jump}=c.intent
  const roots=pages[first.pageId].sections
  // A preceding section containing ordinary copy can take a jump link and a
  // two-column portrait. Leave arbitrary artwork and positioned groups alone.
  const intro=roots.slice(0,roots.indexOf(first.sectionId)).map(id=>nodes[id])
    .find(n=>n.children.some(id=>nodes[id].kind==='heading'))
  if(!intro||c.intent.keepIntro||!c.canReflow(intro.id)){
    if(jump)c.outcomes.push({feature:'destination',status:'needs-input',pageId:first.pageId,
      message:'Add an unlocked introduction before the project section for a useful jump link.'})
    return
  }
  const ids=readingOrder(intro)
  const titles=ids.map(id=>nodes[id]).filter(n=>n.kind==='heading')
  const title=titles.find(n=>(n.headingLevel??1)===1)
  if(title&&!c.intent.keepType)c.update(title.id,{style:{...title.style,font:compact?'mono':'serif',fontSize:compact?30:54,bold:!compact}})
  const photo=ids.find(id=>nodes[id].kind==='image')
  const copy=ids.filter(id=>id!==photo)
  const plain=copy.every(id=>['heading','text','link'].includes(nodes[id].kind))
  if(jump){
    const destination={kind:'page' as const,pageId:first.pageId,sectionId:first.sectionId}
    const existing=ids.find(id=>c.links(id).some(l=>l.kind==='page'&&l.pageId===first.pageId&&l.sectionId===first.sectionId))
    const targetId=existing??c.addNode({kind:'link',text:'Jump to projects',link:destination})
    if(!existing){ids.push(targetId);copy.push(targetId)}
    c.outcomes.push({feature:'destination',status:'ready',targetId,pageId:first.pageId,sectionId:first.sectionId,
      message:'Jump from the introduction to the project section.'})
  }
  if(photo&&plain&&!c.intent.keepOrder){
    const column=c.addNode({kind:'group',children:copy,layout:{mode:'stack',gap:compact?10:18}})
    c.reorder(intro,ids[0]===photo?[photo,column]:[column,photo],
      {mode:'columns',columns:2,minWidth:compact?290:330,gap:compact?22:40,alignItems:'center'})
  }else if((plain&&!photo)||ids.length!==intro.children.length){
    c.reorder(intro,ids,{mode:'stack',gap:compact?10:18})
  }
}

function projectLayout(c:Composition,item:Placement,row:boolean,featured:boolean){
  const n=c.visible.nodes[item.id]
  const record=c.visible.records[n.recordId!]
  const layout={...n.layout}
  if(row||layout.mode==='columns')layout.mode=row?'columns':'stack'
  const {width,height}=n.layout
  if(record.assetId&&featured&&width&&height){
    const size=Math.max(width,940)
    if(size*height/width<=5000)Object.assign(layout,{width:size,height:size*height/width})
  }
  if(layout.mode!==n.layout.mode||layout.width!==width)c.update(n.id,{layout})
}

function arrangeList(c:Composition,items:Placement[]){
  const {compact,ordered,lead,keepOrder,pair,equal}=c.intent
  const parent=c.source.nodes[items[0].parentId]
  const ids=readingOrder(parent)
  const list=items.map(item=>item.id)
  const start=ids.indexOf(list[0])
  const contiguous=list.every((id,i)=>ids[start+i]===id)
  const chosen=lead&&list.includes(lead.id)?lead.id:list[0]
  const priority=pair.length?pair:[chosen]
  const desired=ordered.length?ordered:[...priority,...list.filter(id=>!priority.includes(id))]
  if(!contiguous||!c.canReflow(parent.id)||
    (equal&&!pair.length)||
    desired.length!==list.length||desired.some(id=>!list.includes(id))||
    (keepOrder&&desired.some((id,i)=>id!==list[i])))return false

  const grid=(children:string[])=>c.addNode({kind:'group',children,layout:{
    mode:'grid',columns:2,minWidth:320,gap:32,alignItems:'start'
  }})
  const group=pair.length?[grid(pair),...desired.slice(2)]:
    compact||items.length===1?[...desired]:[desired[0],grid(desired.slice(1))]
  const preceding=c.visible.nodes[ids[start-1]]
  if(!preceding||preceding.kind!=='heading'){
    const hasTitle=c.visible.pages[items[0].pageId].sections.some(section=>
      c.visible.nodes[section].children.some(id=>c.visible.nodes[id].kind==='heading'&&(c.visible.nodes[id].headingLevel??1)===1))
    group.unshift(c.addNode({kind:'heading',headingLevel:hasTitle?2:1,
      text:compact?'Project index':'Selected work',style:c.intent.keepType?undefined:{font:compact?'mono':'serif',fontSize:compact?18:30,bold:true}}))
  }
  for(const item of items){
    const row=compact||(equal&&!pair.includes(item.id))
    projectLayout(c,item,row,!row&&priority.includes(item.id))
  }
  ids.splice(start,list.length,...group)
  c.reorder(parent,ids,{mode:'stack',gap:compact?16:32,alignItems:'stretch'})
  return true
}

function checkContact(c:Composition){
  const {contact,noContact,contactPosition}=c.intent
  if(!contact&&!noContact)return
  const emails=[...c.scoped].flatMap(id=>c.links(id).flatMap(l=>l.kind==='email'?[{id,address:l.address}]:[]))
  if(noContact){
    if(emails.length||contact)c.outcomes.push({feature:'contact',status:'needs-input',message:'Confirm whether to keep an email link. Existing links are preserved.'})
    return
  }
  // Prose may narrow the match, but never supplies a new public address.
  const addresses=(c.plan.brief+' '+c.plan.action).match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi)??[]
  const matching=emails.filter(e=>!addresses.length||addresses.every(a=>a===e.address))
  const pageId=c.placements[0]?.pageId??c.visible.site.homeId
  const leaves=(id:string):string[]=>{
    const node=c.visible.nodes[id]
    return ['section','group'].includes(node.kind)?readingOrder(node).flatMap(leaves):[id]
  }
  const order=c.visible.pages[pageId]?.sections.flatMap(leaves)??[]
  const edge=contactPosition==='start'?order[0]:order.at(-1)
  const target=matching.find(e=>!contactPosition||(e.id===edge&&c.visible.nodes[e.id].kind==='link'))
  if(target&&new Set(matching.map(e=>e.address)).size===1){
    c.outcomes.push({feature:'contact',status:'ready',targetId:target.id,message:'Try the included email link. It opens the visitor’s email app.'})
  }else{
    const message=contactPosition&&matching.length?'Confirm an email link at the requested position on the canvas.':
      'Choose one confirmed email link in the included design. Private brief addresses stay private.'
    c.outcomes.push({feature:'contact',status:'needs-input',message})
  }
}

export function arrangePortfolio(c:Composition){
  const {placements,intent}=c
  const {compact,lead,pair,equal}=intent
  checkContact(c)
  if(!placements.length){
    c.outcomes.push({feature:'layout',status:'needs-input',message:'Include a project in the selected outline and its planning map.'})
    return
  }
  if(!intent.portfolio&&!intent.jump&&!intent.wantsDetails&&!placements.some(p=>c.routes.get(p.id)?.kind==='route')){
    if(!c.outcomes.length)c.outcomes.push({feature:'request',status:'needs-input',message:'Describe a project layout or a detail page.'})
    return
  }
  const first=placements[0]
  const items=placements.filter(p=>p.parentId===first.parentId)
  const eligible=!lead||items.some(item=>item.id===lead.id)
  const arranged=eligible&&arrangeList(c,items)
  if(arranged){
    if(c.canChangeTheme()){
      const theme={...c.source.site.theme,readingWidth:compact?760:940,spacing:compact?12:24}
      c.changes.push({kind:'setTheme',theme})
    }
    introduction(c,first)
    c.outcomes.push({feature:'layout',status:'ready',pageId:first.pageId,targetId:first.parentId,
      message:equal?'A matched pair leads the project list and stacks in reading order on narrow screens.':
        compact?'Scan a compact list with one project per row.':
        items.length>1?'The first project spans the page. The rest share a responsive grid.':'The selected project spans the reading column.'})
  }else{
    c.outcomes.push({feature:'layout',status:'needs-input',targetId:first.id,pageId:first.pageId,
      message:'Use adjacent project cards in one unlocked flow group. Check protected objects, order and phone arrangements.'})
    if(intent.jump)c.outcomes.push({feature:'destination',status:'needs-input',message:'Confirm the project layout before adding a jump link.'})
  }
  if(pair.length){
    for(const targetId of pair)c.outcomes.push({feature:'lead',targetId,pageId:first.pageId,status:arranged?'ready':'needs-input',
      message:arranged?'One of the two featured projects.':'Place both projects in the same unlocked list.'})
  }else if(!equal&&(lead||(!compact&&intent.lead===undefined))){
    const chosen=lead??first
    const ready=arranged||chosen.id===first.id
    c.outcomes.push({feature:'lead',status:ready?'ready':'needs-input',targetId:chosen.id,pageId:chosen.pageId,
      message:ready?'This project comes first in reading order.':'The requested project cannot move ahead of the protected or separate group.'})
  }
}
