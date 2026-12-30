import {
  flowChildren,materializeCandidate,outline,pageFile,projectVisitor,routeErrors,sectionNodes,
  type Design,type DesignLink,type DesignNode,type FeatureOutcome,type WebsiteChange,type WebsitePlan
} from '../../../document'
import {ApiError} from '../../http'
import {collectProjects,interpret} from './intent'

type NewNode=Extract<WebsiteChange,{kind:'addNode'}>['node']
type Update=Extract<WebsiteChange,{kind:'updateNode'}>
type NewPage=Extract<WebsiteChange,{kind:'addPage'}>['page']
const invalid=()=>new ApiError(422,'candidate-map','Refresh the outline and check the selection, protected objects and page addresses.')
const tooLarge=()=>new ApiError(422,'candidate-limit','Reduce the number of requested pages or objects, or shorten the design.')

// A per-request builder with no storage access. The original never becomes a
// writable working tree. All mutations pass through the same typed replay.
export class Composition {
  readonly changes:WebsiteChange[]=[]
  readonly outcomes:FeatureOutcome[]=[]
  readonly visible
  readonly placements
  readonly scoped
  readonly frozen
  readonly intent
  readonly routes
  private readonly updates=new Map<string,Update>()
  private readonly ids:Set<string>
  private sequence=0
  private nodeCount:number
  pageCount:number

  constructor(readonly source:Design, readonly plan:WebsitePlan){
    this.visible=projectVisitor(source).document
    const {scope,protected:protectedIds,routes}=plan
    if(scope!=='site'&&!this.visible.pages[scope]&&!this.visible.nodes[scope])throw invalid()
    if(new Set(protectedIds).size!==protectedIds.length||
      protectedIds.some(id=>id!=='phone'&&id!=='palette'&&!source.nodes[id]))throw invalid()
    this.routes=new Map(routes.map(row=>[row.id,row]))
    if(this.routes.size!==routes.length||routeErrors(routes).length)throw invalid()
    const expected=new Map(outline(source,scope).map(row=>[row.id,row]))
    for(const row of routes){
      const original=expected.get(row.id)
      if(!original)throw invalid()
      const project=this.visible.nodes[row.id]?.kind==='project'
      if(!this.visible.nodes[row.id]&&!this.visible.pages[row.id]){
        if(row.kind!==original.kind||row.destination!==original.destination)throw invalid()
        continue
      }
      if(row.kind==='route'&&project){
        if(row.destination==='/'||row.destination.includes('#')||
          row.destination.split('/').some(slug=>slug.length>64||/^(api|studio|assets|con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(slug)))throw invalid()
      }else if(row.kind!==original.kind||row.destination!==original.destination){
        this.outcomes.push({feature:'destination',status:'needs-input',targetId:row.id,
          message:'Keep this existing destination or map an included project to a new page. Existing addresses stay unchanged.'})
      }
      if(row.title!==original.title){
        this.outcomes.push({feature:'destination',status:'needs-input',targetId:row.id,
          message:'Edit the title on the canvas to confirm a public name. Planning labels stay private.'})
      }
    }
    const {placements,scoped,frozen}=collectProjects(source,this.visible,plan)
    this.placements=placements
    this.scoped=scoped
    this.frozen=frozen
    this.intent=interpret(plan,placements)
    this.outcomes.push(...this.intent.outcomes)
    this.ids=new Set([...source.site.pageIds,...Object.keys(source.nodes),...Object.keys(source.records),...Object.keys(source.assets)])
    this.nodeCount=Object.keys(source.nodes).length
    this.pageCount=source.site.pageIds.length
  }

  id(){
    let id:string
    do{id='folio-site-'+(++this.sequence)}while(this.ids.has(id))
    this.ids.add(id)
    return id
  }

  addNode(fields:Pick<NewNode,'kind'>&Partial<Omit<NewNode,'id'|'state'>>){
    if(++this.nodeCount>2000)throw tooLarge()
    const id=this.id()
    this.changes.push({kind:'addNode',node:{id,state:'included',layout:{},children:[],...fields}})
    return id
  }

  addPage(page:NewPage){
    if(++this.pageCount>30)throw tooLarge()
    this.changes.push({kind:'addPage',page})
  }

  update(id:string,changes:Update['changes']){
    if(!this.scoped.has(id)||this.frozen.has(id))throw invalid()
    const prior=this.updates.get(id)
    if(prior){Object.assign(prior.changes,changes);return}
    const op:Update={kind:'updateNode',id,changes}
    this.changes.push(op)
    this.updates.set(id,op)
  }

  // A locked, excluded or intentionally arranged descendant also prevents
  // the parent from moving it indirectly through an inherited layout.
  canReflow(id:string):boolean{
    const n=this.source.nodes[id]
    return !this.intent.preservePhone&&this.scoped.has(id)&&!this.frozen.has(id)&&
      !n.phone&&n.children.every(child=>this.canReflow(child))
  }

  reorder(parent:DesignNode,children:string[],layout:DesignNode['layout']){
    if(!this.canReflow(parent.id))throw invalid()
    this.update(parent.id,{children,layout:{...parent.layout,...layout,...(parent.layout.order?{order:[...children]}:{})}})
  }

  canChangeTheme(){
    return this.plan.scope==='site'&&!this.intent.preservePhone&&!this.intent.keepIntro&&!this.frozen.size&&
      !Object.values(this.source.nodes).some(n=>n.locked||n.phone||this.plan.protected.includes(n.id))
  }

  // Match only link fields the shared renderer actually turns into anchors.
  links(id:string):DesignLink[]{
    const n=this.visible.nodes[id]
    if(n.kind==='text'||n.kind==='heading'){
      return n.marks?.flatMap(m=>m.kind==='link'&&n.text?.slice(m.from,m.to).trim()?[m.link]:[])??[]
    }
    return n.link&&((n.kind==='link'&&n.text?.trim())||(n.kind==='project'&&n.recordId))?[n.link]:[]
  }

  finish(){
    let revised:Design
    try{revised=materializeCandidate(this.source,this.changes)}
    catch{throw new ApiError(422,'candidate-invalid','This layout exceeds a design limit or conflicts with the outline. Simplify the selection and try again.')}
    const {document,issues,media}=projectVisitor(revised)
    const paths=new Set<string>()
    const routes=document.site.pageIds.map(id=>{
      const file=pageFile(document,id)
      if(paths.has(file)||file.split('/').some(part=>/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(part))){
        issues.push({severity:'block',code:'route',pageId:id,message:'Choose a unique, portable page address.'})
      }
      paths.add(file)
      return {id,file}
    })
    const nodeIds=this.changes.flatMap(op=>op.kind==='addNode'?[op.node.id]:op.kind==='updateNode'?[op.id]:[])
    const changed=new Set(nodeIds)
    const theme=this.changes.some(op=>op.kind==='setTheme')
    const pageIds=document.site.pageIds.filter(id=>theme||sectionNodes(document,document.pages[id].sections).some(n=>changed.has(n)))
    const complete=this.outcomes.length>0&&this.outcomes.every(o=>o.status==='ready')&&!issues.some(i=>i.severity==='block')
    return {changes:this.changes,affected:{theme,pageIds,nodeIds},outcomes:this.outcomes,complete,issues,document,media,routes}
  }
}

// Keep a reference to the saved reading order when an explicit order exists.
export const readingOrder=(node:DesignNode)=>[...flowChildren(node)]
