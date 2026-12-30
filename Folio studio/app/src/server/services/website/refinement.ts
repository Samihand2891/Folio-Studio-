import {nodeLocation,refinementPlan,type DesignNode,type RefinementDensity} from '../../../document'
import {ApiError} from '../../http'
import type {Composition} from './composition'

// A refinement may only change presentation of the existing list. Even an
// otherwise valid W02 route override must never add a page or a link here.
export function refineProjects(c:Composition,density:RefinementDensity){
  const {source,plan,visible}=c
  const {scope}=plan
  const selection=visible.nodes[scope]
  const expected=refinementPlan(source,scope,density)
  if(scope==='site'||!selection||!['section','group'].includes(selection.kind)||
    plan.brief!==expected.brief||plan.action||plan.audience||
    plan.routes.length!==expected.routes.length||plan.routes.some((row,i)=>{
      const original=expected.routes[i]
      return row.id!==original.id||row.title!==original.title||row.kind!==original.kind||row.destination!==original.destination
    })){
    throw new ApiError(422,'candidate-map','Choose one included section or group and refresh its original project list.')
  }

  const location=nodeLocation(source,scope)!
  const target={feature:'layout' as const,targetId:scope,pageId:location.pageId,sectionId:location.ancestors[0]?.id??scope}
  const blocked=(message:string)=>c.outcomes.push({...target,status:'needs-input',message})
  if(!c.canReflow(scope)||location.ancestors.some(n=>n.phone)){
    blocked('Choose a flow list without locked, protected, excluded or custom phone items. The selection was left unchanged.')
    return
  }
  // A linked placement on its own detail page is outside the project list,
  // even when it shares a record with a project chosen on the index.
  const projects=new Set(c.placements.map(p=>p.id))
  if(!projects.size||[...c.scoped].some(id=>source.nodes[id].kind==='project'&&!projects.has(id))){
    blocked('Choose a list of included projects with saved content. Detail pages keep their existing layout.')
    return
  }

  const compact=density==='compact'
  function update(n:DesignNode,patch:DesignNode['layout']){
    if((Object.keys(patch) as (keyof DesignNode['layout'])[]).some(key=>n.layout[key]!==patch[key])){
      c.update(n.id,{layout:{...n.layout,...patch}})
    }
  }
  // Traverse the original tree without flattening it. Only a container on a
  // project path can change. Other groups, headings and record content survive.
  function visit(id:string):boolean{
    const n=source.nodes[id]
    if(projects.has(id)){
      if(compact||n.layout.mode==='columns')update(n,{mode:compact?'columns':'stack'})
      return true
    }
    const hasProjects=n.children.map(visit).some(Boolean)
    if(!hasProjects)return false
    const grid=!compact&&n.children.length>1&&n.children.every(child=>projects.has(child))
    update(n,grid?{mode:'grid',columns:2,minWidth:320,gap:32,alignItems:'start'}:
      {mode:'stack',gap:compact?12:32,alignItems:'stretch'})
    return true
  }
  visit(scope)
  const message=!c.changes.length?'This list already uses the requested layout.':
    compact?'This list now has one project per row, with tighter spacing in the saved reading order.':
    'These project cards have more room. Adjacent cards in a project group share a responsive grid.'
  c.outcomes.push({...target,status:'ready',message})
}
