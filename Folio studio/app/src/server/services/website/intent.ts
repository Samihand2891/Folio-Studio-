import type {Design,FeatureOutcome,WebsitePlan} from '../../../document'

export type Placement = {id:string, pageId:string, sectionId:string, parentId:string, title:string, blocked:boolean}

function words(text:string) {
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}

function findLead(request:string, projects:Placement[]) {
  const prefix=/\b(?:lead with|start with|feature|spotlight|highlight|prioriti[sz]e|put|showcase|open with|focus on|promote)\s+(.+)/
  const suffix=/(.+?)\s+(?:first|up front|as (?:the )?(?:lead|hero|featured project))\b/
  const match=prefix.exec(request)??suffix.exec(request)
  if(!match)return
  const subject=' '+match[1]+' '
  const exact=projects.filter(p=>subject.includes(' '+words(p.title)+' '))
  if(exact.length){
    return exact.sort((a,b)=>subject.indexOf(' '+words(a.title)+' ')-subject.indexOf(' '+words(b.title)+' '))[0]
  }
  const keywords=new Set(words(match[1]).split(' ').filter(w=>w.length>=3&&!['the','and','with','project','projects','work','first'].includes(w)))
  const partial=projects.filter(p=>words(p.title).split(' ').some(w=>keywords.has(w)))
  return partial.length===1?partial[0]:null
}

const services=[
  [/\b(form|inbox|messages?|messaging|submissions?|database|newsletter|subscribe|collect emails?)\b/,'Message collection needs a connected delivery service.'],
  [/\b(book|booking|appointments?|calendar|schedule|availability)\b/,'Booking needs a configured scheduling service.'],
  [/\b(cart|shop|payments?|checkout|ecommerce|sell|purchases?)\b/,'Payments and commerce need a connected service.'],
  [/\b(login|log in|sign in|signup|sign up|accounts?|analytics|live data|chatbot|api|publish|deploy)\b/,'This service requires a separate integration.'],
  [/\b(animation|animations|carousel|filters?|search|popup|modal|lightbox|video|parallax|slideshow|toggle)\b/,'This interaction is outside the local layout builder.']
] as const

// Deliberately bounded interpretation. Only feature codes and instruction
// positions travel back to the caller. Prose is never inserted into a design.
export function interpret(plan:WebsitePlan, projects:Placement[]) {
  const outcomes:FeatureOutcome[]=[]
  let lead:Placement|null|undefined
  let compact=false, singlePage=false, contact=false, keepOrder=false, keepColors=false
  let jump=false, wantsDetails=false, preservePhone=false
  const clauses=(plan.brief+'\n'+plan.action).toLowerCase().replace(/[’]/g,"'")
    .split(/[.!?;\n,]+|\b(?:and |but )?(?=(?:no |never |without |do not |don't |avoid ))/).filter(s=>s.trim())
  for(const [instruction,clause] of clauses.entries()){
    const text=words(clause)
    const negative=/^(?:no|never|without|do not|don t|avoid|skip|definitely no)\b/.test(text)
    const detail=/\b(case stud(?:y|ies)|detail(?:s| pages?)?|shareable|separate pages?|project pages?|open (?:each|every|a) project|each project a page)\b/.test(text)
    if(negative){
      if(detail||/\b(?:new|extra|more) pages?\b/.test(text))singlePage=true
      if(/\b(reorder|move|rearrange)\b/.test(text))keepOrder=true
      if(/\b(palette|colou?rs?)\b/.test(text))keepColors=true
      continue
    }
    const found=findLead(text,projects)
    if(found!==undefined&&lead===undefined)lead=found
    if(detail)wantsDetails=true
    if(/\b(compact|index|dense|technical list|directory|scannable)\b/.test(text))compact=true
    if(/\b(single page|one page|same page|on home only)\b/.test(text))singlePage=true
    if(/\b(jump|skip)\b/.test(text)&&/\b(work|project|projects|summaries)\b/.test(text))jump=true
    if(/\b(keep|retain|preserve|protect)\b/.test(text)){
      if(/\b(order|position|positions)\b/.test(text))keepOrder=true
      if(/\b(phone|mobile)\b/.test(text))preservePhone=true
      if(/\b(palette|colou?rs?|blue|green|red|orange|yellow|pink|purple)\b/.test(text))keepColors=true
    }
    let service=false
    for(const [pattern,message] of services){
      if(!pattern.test(text))continue
      service=true
      outcomes.push({feature:'service',status:'unavailable',instruction,message})
    }
    if(/\b(contact|email|e mail|get in touch|reach me|hire me)\b/.test(text)&&!service)contact=true
    if(!service&&found===undefined&&!/\b(projects?|portfolio|case stud(?:y|ies)|index|editorial|compact|details?|work|keep|preserve|return|back|page|pages|hiring|contact|email|mobile|phone|intro|layout|headings?|section|typography|read|browse|design|route|links?|shareable)\b/.test(text)){
      outcomes.push({feature:'request',status:'unavailable',instruction,message:'Review this instruction manually. The local builder could not map it to a supported action.'})
    }
  }
  const request=' '+words(plan.brief)+' '
  const mentioned=projects.map(p=>({id:p.id,at:request.indexOf(' '+words(p.title)+' ')}))
    .filter(p=>p.at>=0).sort((a,b)=>a.at-b.at)
  const ordered=compact&&mentioned.length===projects.length&&/\b(index|order|then)\b/.test(request)?mentioned.map(p=>p.id):[]
  if(ordered.length&&!lead)lead=projects.find(p=>p.id===ordered[0])
  if(lead===null)outcomes.push({feature:'lead',status:'needs-input',message:'Choose a unique included project to lead with.'})
  if(wantsDetails&&singlePage)outcomes.push({feature:'detail',status:'needs-input',message:'Confirm whether to keep one page or create separate project pages.'})
  return {lead,ordered,compact,singlePage,contact,keepOrder,keepColors,jump,preservePhone,outcomes}
}

export type Intent=ReturnType<typeof interpret>

export function collectProjects(source:Design, visible:Design, plan:WebsitePlan) {
  const placements:Placement[]=[]
  const protectedIds=new Set(plan.protected)
  const scoped=new Set<string>(),frozen=new Set<string>()
  const walk=(id:string,pageId:string,sectionId:string,parentId:string,inScope:boolean,locked:boolean)=>{
    const node=source.nodes[id]
    if(!visible.nodes[id])return
    const selected=inScope||plan.scope===id
    const blocked=locked||!!node.locked||protectedIds.has(id)||node.layout.mode==='freeform'
    if(selected)scoped.add(id)
    if(blocked)frozen.add(id)
    if(selected&&node.kind==='project'&&node.recordId){
      placements.push({id,pageId,sectionId,parentId,title:source.records[node.recordId].title,blocked})
    }
    for(const child of node.layout.order??node.children)walk(child,pageId,sectionId,id,selected,blocked)
  }
  for(const pageId of visible.site.pageIds){
    for(const section of visible.pages[pageId].sections){
      walk(section,pageId,section,'',plan.scope==='site'||plan.scope===pageId,false)
    }
  }
  return {placements,scoped,frozen}
}
