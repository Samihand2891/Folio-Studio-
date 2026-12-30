import {blank,initialPlan,parse,type Design,type DesignNode} from '../../src/document'

// Synthetic rough content only. No generated layout or destination is in the input.
export function roughOutline(){
  const d=blank('Field notes')
  d.site.theme={accent:'#154e76',background:'#fffdf8',color:'#18232d'}
  const home=d.site.homeId
  function add(id:string,kind:DesignNode['kind'],attrs:Partial<DesignNode>={}){
    d.nodes[id]={id,kind,children:[],state:'included',layout:{},...attrs}
  }
  d.pages[home].sections=['intro','projects','privateDraft']
  add('intro','section',{children:['name','statement'],anchor:'intro'})
  add('name','heading',{text:'Robin Li',headingLevel:1})
  add('statement','text',{text:'I design tools for people who look after public spaces. These studies began with a map, a timetable and a field notebook.'})
  const list=['river','transit','orchard']
  add('projects','section',{children:list,anchor:'projects',layout:{order:[...list]}})
  for(const [id,title,body] of [
    ['river','River Atlas','A field guide to a changing riverbank. I paired survey notes with contour drawings so readers can follow a stretch of water through the seasons.'],
    ['transit','Transit Study','A timetable for comparing routes at one stop. I tested a print layout and a small-screen version with the same departure data.'],
    ['orchard','Orchard','A seasonal logbook for a shared orchard. I worked with gardeners to arrange observations by tree, then prototyped a record they could update with one hand.']
  ]){
    const recordId=id+'-record'
    d.records[recordId]={id:recordId,title,body,kind:'project',state:'included'}
    add(id,'project',{recordId,layerName:'PRIVATE_LAYER_'+id})
  }
  add('privateDraft','section',{state:'draft',children:['excluded']})
  add('excluded','project',{recordId:'unpublished'})
  d.records.unpublished={id:'unpublished',state:'included',kind:'project',title:'PRIVATE_TITLE',body:'PRIVATE_DRAFT'}
  d.private.intro={notes:'PRIVATE_NOTES',instructions:'PRIVATE_INSTRUCTIONS'}
  return parse(d)
}

export function brief(source:Design,request:string,scope='site'){
  return {...initialPlan(source,scope),brief:request,audience:'PRIVATE_AUDIENCE'}
}

// Independently written for W02 before the initial generator was complete.
export const cases=[
  'A hiring manager should spot Orchard first and browse the others afterward. Give each project a page I can share, with an obvious way back. Keep the writing factual; I haven’t supplied results or photographs.',
  'Make this a quick technical index: Transit Study, River Atlas, then Orchard. No oversized introduction, no case-study pages, no contact button, and definitely no message form. Let readers jump straight to the project summaries on Home.',
  'Lead with River Atlas. Visitors must be able to send a message that lands in my inbox and book an available appointment. Build those alongside shareable project pages. Don’t replace either with an email link.',
  'Put Transit Study first and make the page more editorial. The intro section and River Atlas card are locked: leave their words, appearance and position exactly as they are. Keep my current phone arrangement too. If promoting Transit requires moving a protected block, tell me.',
  'Keep Home at the root. Give River Atlas /work/river-atlas/, Transit Study /work/transit-study/, and Orchard /work/orchard/. Only Home belongs in the menu; the project titles should still open those pages directly. Each detail needs a return to Home’s projects section. Don’t invent a fourth project for /work/.'
]

export function nestedPlan(d:Design){
  const plan=brief(d,cases[4])
  for(const route of plan.routes){
    if(['river','transit','orchard'].includes(route.id)){
      route.kind='route'
      route.destination='/work/'+d.records[route.id+'-record'].title.toLowerCase().replaceAll(' ','-')+'/'
    }
  }
  return plan
}
