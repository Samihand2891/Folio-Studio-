import {z} from 'zod'
import {id,type Design} from './schema'
import {pageAddress} from './pages'
import {sectionNodes} from './structure'

const routeChoice = z.strictObject({
  id, title:z.string().trim().min(1).max(150),
  destination:z.string().max(240), kind:z.enum(['route','section','repeat'])
})

export const websitePlanSchema = z.strictObject({
  version:z.literal(1),
  brief:z.string().trim().min(1).max(8000),
  audience:z.string().max(300),
  action:z.string().max(300),
  scope:id,
  protected:z.array(id).max(2002),
  routes:z.array(routeChoice).max(2030),
  refinement:z.enum(['compact','cards']).optional()
})

export type RouteChoice = z.infer<typeof routeChoice>
export type WebsitePlan = z.infer<typeof websitePlanSchema>
export type RefinementDensity = NonNullable<WebsitePlan['refinement']>

export function outline(doc:Design, scope:string):RouteChoice[] {
  const rows:RouteChoice[]=[]
  for(const pageId of doc.site.pageIds){
    const page=doc.pages[pageId]
    const destination=pageAddress(doc,pageId)
    const wholePage=scope==='site'||scope===pageId
    if(wholePage) rows.push({id:pageId,title:page.name,destination,kind:'route'})
    const ids=sectionNodes(doc,page.sections)
    if(!wholePage&&!ids.includes(scope)) continue
    for(const id of wholePage?ids:sectionNodes(doc,[scope])){
      const node=doc.nodes[id]
      if(node.kind!=='section'&&node.kind!=='project') continue
      const title=node.layerName||doc.records[node.recordId??'']?.title||node.text||
        (node.kind==='section'?'Untitled section':'Untitled project')
      rows.push({
        id, title:title.slice(0,150), destination:destination+(node.anchor?'#'+node.anchor:''),
        kind:node.kind==='project'?'repeat':'section'
      })
    }
  }
  return rows
}

export function initialPlan(doc:Design,scope='site'):WebsitePlan {
  return {version:1,brief:'',audience:'',action:'',scope,protected:[],routes:outline(doc,scope)}
}

// A follow-up has its own bounded intent. Never reuse the original site-wide
// instructions, requested routes or public action on a smaller selection.
export function refinementPlan(doc:Design,scope:string,refinement:RefinementDensity='compact',protectedIds:readonly string[]=[]):WebsitePlan {
  const brief=refinement==='compact'
    ?'Make this project list denser with one project per row.'
    :'Show these projects as spacious cards.'
  return {...initialPlan(doc,scope),brief,refinement,protected:[...protectedIds]}
}

export function routeErrors(routes:RouteChoice[]){
  const errors=new Set<string>()
  const paths=new Set<string>()
  for(const row of routes){
    if(!row.title.trim())errors.add('Name every destination.')
    if(!/^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*(?:#[a-z0-9]+(?:-[a-z0-9]+)*)?$/.test(row.destination)){
      errors.add('Use a proposed path such as /work/ or /#projects.')
    }
    if(row.kind==='route'&&paths.has(row.destination))errors.add('Give each proposed page a different path.')
    if(row.kind==='route')paths.add(row.destination)
  }
  return [...errors]
}
