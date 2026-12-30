import {flowChildren,type Design,type FeatureOutcome,type WebsitePlan} from '../../../document'
import {ApiError} from '../../http'

export type Placement = {id:string,pageId:string,sectionId:string,parentId:string,title:string,blocked:boolean}

function words(text:string) {
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}

type Named=Placement&{name:string}
function mentioned(text:string, projects:Named[]){
  return projects.map(p=>({id:p.id,at:(' '+text+' ').indexOf(' '+p.name+' ')}))
    .filter(p=>p.at>=0).sort((a,b)=>a.at-b.at)
}

function findLead(text:string, projects:Named[]) {
  const prefix=/\b(?:lead (?:with|off with)|start with|feature|spotlight|highlight|prioriti[sz]e|put|showcase|open with|focus on|promote|emphasi[sz]e|begin with|give top billing to)\s+(.+)/
  const suffix=/^(.+?)\s+(?:first|up front|at the top|front and cent(?:er|re)|(?:(?:as|is|to be) )?(?:the |my )?(?:opening feature|lead project|featured project|main project|hero)|as (?:the )?lead|should (?:lead|come first)|comes first)\b/
  const match=suffix.exec(text)??prefix.exec(text)
  if(!match)return
  const subject=' '+match[1].split(/\b(?:then|followed by|before|first)\b/)[0]+' '
  const exact=projects.filter(p=>subject.includes(' '+p.name+' '))
  if(exact.length===1)return exact[0]
  if(exact.length>1){
    const longest=exact.sort((a,b)=>b.title.length-a.title.length)[0]
    return exact.slice(1).every(p=>longest.name!==p.name&&longest.name.includes(p.name))?longest:null
  }
  const keywords=new Set(subject.split(' ').filter(w=>w.length>=3&&!['the','and','with','project','projects','work','first'].includes(w)))
  const partial=projects.filter(p=>p.name.split(' ').some(w=>keywords.has(w)))
  return partial.length===1?partial[0]:null
}

const services=[
  [/\b(forms?|inbox|messages?|messaging|submissions?|database|newsletter|subscribe|collect emails?|mailing list|signups?)\b/,'Message collection needs a connected delivery service.'],
  [/\b(book|booking|appointments?|calendar|schedule|availability|reservations?|reserve|time slots?)\b/,'Booking needs a configured scheduling service.'],
  [/\b(confirmation emails?|email confirmation|send emails?|auto reply|notifications?)\b/,'Sending email requires a configured delivery service.'],
  [/\b(cart|shop|payments?|checkout|ecommerce|sell|purchases?|donations?)\b/,'Payments and commerce need a connected service.'],
  [/\b(login|log in|sign in|sign up|accounts?|analytics|live data|chatbot|api|publish|deploy|password|comments?|chat|authentication|rss)\b/,'This service requires a separate integration.'],
  [/\b(animations?|animated|carousel|filters?|search|popup|modal|lightbox|video|parallax|slideshow|toggle|downloads?|pdf|slides?|sorting|tabs|audio|map|maps|widgets?|calculators?|quizzes|quiz|weather|embed|interactive chart)\b/,'This interaction is outside the local layout builder.']
] as const

// Keep negative lists together through commas. Resume at a new instruction.
function instructions(plan:WebsitePlan){
  const parts=(plan.brief+'\n'+plan.action).normalize('NFKC').toLowerCase().replace(/[’]/g,"'")
    .replace(/[^\s,;@]+@[^\s,;@]+/g,' email address ')
    .split(/[.!?;\n]+|\bbut\b|(?:,|\band\b)\s+(?=(?:add|make|give|create|provide|keep|let|include|build|show|allow|use|lead|display|enable|offer)\b)|\b(?:and |but )?(?:definitely |absolutely )?(?=(?:no |never |without |do not |don't |avoid |leave out ))/)
    .filter(s=>s.trim()&&!/^(?:i|please|and|i want|i would like)$/i.test(s.trim()))
  if(parts.length>128)throw new ApiError(422,'candidate-instructions','Shorten the list of instructions and try again.')
  return parts
}

// Local, bounded interpretation. Return codes and locations, never the private prose.
// W01's corrected destinations take precedence over suggestions in the brief.
export function interpret(plan:WebsitePlan, projects:Placement[]) {
  const outcomes:FeatureOutcome[]=[]
  let lead:Placement|null|undefined
  let compact=false, singlePage=false, contact=false, keepOrder=false
  let jump=false, wantsDetails=false, preservePhone=plan.protected.includes('phone')
  let portfolio=false, equal=false, noContact=false
  let keepType=false,keepIntro=false
  let contactPosition:'start'|'end'|undefined
  let pair:string[]=[]
  const named=projects.map(p=>({...p,name:words(p.title)})).filter(p=>p.name.length>0)
  const addresses=new Set<string>()
  const clauses=instructions(plan)
  const positive:string[]=[]
  for(const [instruction,clause] of clauses.entries()){
    const text=words(clause)
    const negative=/^(?:no|never|without|do not|don t|avoid|leave out|definitely no|skip the (?:form|contact|detail))\b/.test(text)
    if(/\b(keep|retain|preserve|protect|leave|maintain|unchanged|as is)\b/.test(text)||
      (negative&&/\b(change|changes|changing|alter|touch|restyle|modify)\b/.test(text))){
      if(/\b(typography|fonts?|type|typefaces?|lettering)\b/.test(text))keepType=true
      if(/\b(intro|introduction|header)\b/.test(text))keepIntro=true
    }
    const detail=/\b(case stud(?:y|ies)|detail(?:s| pages?)?|shareable|separate pages?|project (?:pages?|routes?)|individual pages?|open (?:each|every|a) project|(?:each|every|per) project (?:its |a |its own )?page|own (?:page|url|address)|page per project|click through)\b/.test(text)
    if(negative){
      if(detail||/\b(?:new|extra|more) pages?\b/.test(text))singlePage=true
      if(/\b(reorder|move|rearrange)\b/.test(text))keepOrder=true
      if(/\b(phone|mobile)\b/.test(text))preservePhone=true
      if(/\b(email|e mail|contact (?:link|button|section))\b/.test(text))noContact=true
      continue
    }
    positive.push(text)
    for(const path of clause.matchAll(/\/(?:[a-z0-9-]+\/)+/g))addresses.add(path[0])
    const paired=/\b(equal (?:billing|prominence|weight|emphasis)|side by side|as a pair|paired features?|twin features?)\b/.test(text)
    if(paired){
      equal=true
      pair=mentioned(text,named).map(m=>m.id)
    }
    const found=paired?undefined:findLead(text,named)
    if(found!==undefined)lead=lead===undefined||lead?.id===found?.id?found:null
    if(detail)wantsDetails=true
    if(/\b(compact|index|dense|technical list|directory|scannable|tight list|rows|condensed)\b/.test(text))compact=true
    if(/\b(single page|one page|same page|on home only|everything on home|all on home)\b/.test(text))singlePage=true
    if(/\b(jump|skip|anchor)\b/.test(text)&&/\b(work|project|projects|summaries)\b/.test(text))jump=true
    if(/\b(keep|retain|preserve|protect|leave)\b/.test(text)){
      if(/\b(order|position|positions)\b/.test(text))keepOrder=true
      if(/\b(phone|mobile)\b/.test(text))preservePhone=true
    }
    let service=false
    for(const [pattern,message] of services){
      if(!pattern.test(text))continue
      service=true
      outcomes.push({feature:'service',status:'unavailable',instruction,message})
    }
    const wantsContact=/\b(contact|email|e mail|get in touch|reach me|hire me|write to me)\b/.test(text)
    if(wantsContact&&!service){
      contact=true
      if(/\b(end|footer|bottom|after (?:the )?projects)\b/.test(text))contactPosition='end'
      else if(/\b(beginning|top|start|header|before (?:the )?projects)\b/.test(text))contactPosition='start'
    }
    const design=/\b(projects?|portfolio|case stud(?:y|ies)|index|editorial|compact|work|typography|layout|hierarchy|list|designer|engineering|hiring|recruiters?|showcase|magazine)\b/.test(text)
    if((design&&!service&&!wantsContact)||found!==undefined||detail||paired)portfolio=true
    const mentionsProject=named.some(p=>(' '+text+' ').includes(' '+p.name+' '))
    if(!service&&!design&&!paired&&!mentionsProject&&found===undefined&&!detail&&!wantsContact&&
      !/\b(keep|preserve|leave|appearance|position|tell me|return|back|page|pages|mobile|phone|intro|section|read|browse|design|route|links?|shareable|supplied|locked|protected|menu|home)\b/.test(text)){
      outcomes.push({feature:'request',status:'unavailable',instruction,message:'Review this instruction manually. The local builder could not map it to a supported action.'})
    }
  }
  const request=positive.join(' ')
  const names=mentioned(request,named)
  const ordered=compact&&names.length===projects.length&&new Set(names.map(m=>m.at)).size===projects.length&&/\b(index|order|then)\b/.test(request)?names.map(p=>p.id):[]
  if(equal&&(pair.length!==2||compact||lead!==undefined)){
    pair=[]
    outcomes.push({feature:'lead',status:'needs-input',message:'Choose two different featured projects, or request a single lead.'})
  }
  if(ordered.length&&lead&&lead.id!==ordered[0]){
    outcomes.push({feature:'lead',status:'needs-input',message:'Confirm which project comes first in the requested index.'})
    ordered.length=0
  }
  if(ordered.length&&lead===undefined)lead=projects.find(p=>p.id===ordered[0])
  if(lead===null)outcomes.push({feature:'lead',status:'needs-input',message:'Choose a unique included project to lead with.'})
  if(wantsDetails&&singlePage)outcomes.push({feature:'detail',status:'needs-input',message:'Confirm whether to keep one page or create separate project pages.'})
  if([...addresses].some(path=>!plan.routes.some(row=>row.kind==='route'&&row.destination===path))){
    outcomes.push({feature:'destination',status:'needs-input',message:'Confirm the requested page addresses in the planning map.'})
  }
  return {lead,ordered,pair,equal,compact,singlePage,contact,contactPosition,noContact,keepOrder,keepType,keepIntro,jump,preservePhone,outcomes,portfolio,wantsDetails}
}

export type Intent=ReturnType<typeof interpret>

export function collectProjects(source:Design, visible:Design, plan:WebsitePlan) {
  const placements:Placement[]=[]
  const protectedIds=new Set(plan.protected)
  const mapped=new Set(plan.routes.map(row=>row.id))
  // A linked record on its own destination is the detail, not another
  // request for a new page. Key on the actual link and record, never the title.
  const destinations=new Set<string>()
  for(const n of Object.values(visible.nodes)){
    if(n.kind==='project'&&n.recordId&&n.link?.kind==='page'&&!n.link.sectionId){
      destinations.add(n.link.pageId+':'+n.recordId)
    }
  }
  const scoped=new Set<string>(),frozen=new Set<string>()
  const walk=(id:string,pageId:string,sectionId:string,parentId:string,inScope:boolean,locked:boolean)=>{
    const node=source.nodes[id]
    if(!visible.nodes[id])return
    const selected=inScope||plan.scope===id
    const blocked=locked||!!node.locked||protectedIds.has(id)||node.layout.mode==='freeform'
    if(selected)scoped.add(id)
    if(blocked)frozen.add(id)
    if(selected&&mapped.has(id)&&node.kind==='project'&&node.recordId&&
      !(destinations.has(pageId+':'+node.recordId)&&!node.link)){
      placements.push({id,pageId,sectionId,parentId,title:visible.records[node.recordId].title,blocked})
    }
    for(const child of flowChildren(node))walk(child,pageId,sectionId,id,selected,blocked)
  }
  for(const pageId of visible.site.pageIds){
    for(const section of visible.pages[pageId].sections){
      walk(section,pageId,section,'',plan.scope==='site'||plan.scope===pageId,false)
    }
  }
  return {placements,scoped,frozen}
}
