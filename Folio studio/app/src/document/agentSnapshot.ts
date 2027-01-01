import {z} from 'zod'
import {documentSchema, id, type Design, type DesignLink} from './schema'

export const agentSnapshotFieldSchema=z.enum(['title','text','body','media','destinations','layout','style'])
const fields=z.array(agentSnapshotFieldSchema).max(7).refine(v=>new Set(v).size===v.length)
export const agentSnapshotGrantSchema=z.strictObject({
 revisionId:id,shareProjectTitle:z.boolean().optional(),
 pages:z.array(z.strictObject({pageId:id,fields,placementIds:z.array(id).max(2000),
  placementFields:z.array(z.strictObject({nodeId:id,fields})).max(2000).optional()})).max(30),
 protectedIds:z.array(id).max(2030)
})
export const agentSnapshotSelectionSchema=z.strictObject({revisionId:id,pageId:id.optional()})
const sourceNode=documentSchema.shape.nodes.valueType
const safeLayout=sourceNode.shape.layout.omit({order:true,hidden:true})
const safePhone=sourceNode.shape.phone.unwrap().omit({order:true,hidden:true})
const safeLinkSchema=z.discriminatedUnion('kind',[
 z.strictObject({kind:z.literal('page'),pageId:id.optional(),sectionId:id.optional()}),
 z.strictObject({kind:z.literal('external'),url:z.string().max(2048).optional()}),
 z.strictObject({kind:z.literal('email'),address:z.string().max(254).optional()}),
 z.strictObject({kind:z.literal('unresolved')})
])
const mediaSchema=z.strictObject({alias:z.string().regex(/^image-[1-9][0-9]*$/),width:z.int().positive(),height:z.int().positive()})
const projectedNodeSchema=z.strictObject({
 id,kind:sourceNode.shape.kind,children:z.array(id).max(2000),locked:z.boolean(),protected:z.boolean(),
 title:z.string().max(150).optional(),text:z.string().max(100000).optional(),body:z.string().max(100000).optional(),
 headingLevel:sourceNode.shape.headingLevel,textFormat:sourceNode.shape.textFormat,
 shape:sourceNode.shape.shape,decorative:z.boolean().optional(),
 layout:safeLayout.optional(),phone:safePhone.optional(),style:sourceNode.shape.style,
 media:mediaSchema.optional(),alt:z.string().max(100000).optional(),caption:z.string().max(100000).optional(),
 crop:sourceNode.shape.crop,mask:sourceNode.shape.mask,link:safeLinkSchema.optional(),
 marks:z.array(z.discriminatedUnion('kind',[
  z.strictObject({kind:z.enum(['bold','italic']),from:z.int().nonnegative(),to:z.int().positive()}),
  z.strictObject({kind:z.literal('link'),from:z.int().nonnegative(),to:z.int().positive(),link:safeLinkSchema})
 ])).max(256).optional()
})
export const agentSnapshotSchema=z.strictObject({
 version:z.literal(1),revisionId:id,
 pages:z.array(z.strictObject({id,title:z.string().max(150).optional(),roots:z.array(id).max(2000),
  nodes:z.array(projectedNodeSchema).max(2000)})).max(30),
 omitted:z.strictObject({pages:z.int().nonnegative(),placements:z.int().nonnegative()}),
 disclosure:z.literal("Selected content is shared with your agent's provider under its terms.")
})
export type AgentSnapshotGrant=z.infer<typeof agentSnapshotGrantSchema>
export type AgentSnapshotSelection=z.infer<typeof agentSnapshotSelectionSchema>
export type AgentSnapshot=z.infer<typeof agentSnapshotSchema>
export class AgentSnapshotError extends Error {
 constructor(public readonly code:'stale_revision'|'not_found'|'invalid_selection'|'too_large'){
  super({stale_revision:'Request a new sharing grant for the current saved revision.',not_found:'This selection is not shared.',
   invalid_selection:'Choose a valid sharing selection.',too_large:'Request one shared page or create a narrower sharing grant.'}[code])
 }
}

export function agentVisiblePage(source:Design,pageId:string){
 for(let cursor:string|undefined=pageId;cursor;cursor=source.pages[cursor]?.parentId){
  if(source.pages[cursor]?.state!=='included')return false
 }
 return !!source.pages[pageId]
}

function agentVisiblePlacement(source:Design,id:string){
 const node=source.nodes[id]
 return node?.state==='included'&&!node.layout.hidden&&!node.phone?.hidden&&
  (!node.recordId||source.records[node.recordId]?.state==='included')?node:undefined
}

export function agentPlacementIds(source:Design,pageId:string):string[]{
 if(!agentVisiblePage(source,pageId))return []
 function visit(id:string):string[]{
  const node=agentVisiblePlacement(source,id)
  return node?[id,...node.children.flatMap(visit)]:[]
 }
 return source.pages[pageId].sections.flatMap(visit)
}

/** Pure disclosure transform. Authentication, grant lifecycle and fresh head checks belong to the caller. */
export function projectAgentSnapshot(source:Design,grantInput:AgentSnapshotGrant,requestInput:AgentSnapshotSelection,revisionId:string):AgentSnapshot {
 const parsedGrant=agentSnapshotGrantSchema.safeParse(grantInput),parsedRequest=agentSnapshotSelectionSchema.safeParse(requestInput)
 if(!parsedGrant.success||!parsedRequest.success)throw new AgentSnapshotError('invalid_selection')
 const grant=parsedGrant.data,request=parsedRequest.data
 if(grant.revisionId!==revisionId||request.revisionId!==revisionId)throw new AgentSnapshotError('stale_revision')
 if(new Set(grant.pages.map(p=>p.pageId)).size!==grant.pages.length)throw new AgentSnapshotError('invalid_selection')
 if(request.pageId&&!grant.pages.some(p=>p.pageId===request.pageId))throw new AgentSnapshotError('not_found')
 const selected=grant.pages.filter(p=>!request.pageId||p.pageId===request.pageId)
 const protectedIds=new Set(grant.protectedIds)
 // Build all visible granted targets before links, so destinations cannot reveal omitted targets.
 const targets=new Set<string>(),pageTargets=new Set<string>()
 const prepared=selected.map(selection=>{
  if(!agentVisiblePage(source,selection.pageId))throw new AgentSnapshotError('not_found')
  const placementIds=new Set(selection.placementIds)
  if(placementIds.size!==selection.placementIds.length)throw new AgentSnapshotError('invalid_selection')
  const overrides=new Map((selection.placementFields??[]).map(p=>[p.nodeId,p.fields]))
  if(overrides.size!==(selection.placementFields?.length??0)||[...overrides.keys()].some(k=>!placementIds.has(k)))throw new AgentSnapshotError('invalid_selection')
  const nodes: {nodeId:string;children:string[];locked:boolean;protected:boolean}[]=[]
  const belonging=new Set<string>()
  function collect(nodeId:string){
   if(belonging.has(nodeId))return
   belonging.add(nodeId);source.nodes[nodeId]?.children.forEach(collect)
  }
  source.pages[selection.pageId].sections.forEach(collect)
  function visit(nodeId:string,locked=false,protectedTarget=false):string[]{
   const n=agentVisiblePlacement(source,nodeId)
   if(!n)return []
   const effectiveLock=locked||!!n.locked,effectiveProtection=protectedTarget||protectedIds.has(nodeId)
   const children=n.children.flatMap(child=>visit(child,effectiveLock,effectiveProtection))
   if(!placementIds.has(nodeId))return children
   targets.add(nodeId)
   nodes.push({nodeId,children,locked:effectiveLock,protected:effectiveProtection})
   return [nodeId]
  }
  const roots=source.pages[selection.pageId].sections.flatMap(nodeId=>visit(nodeId,false,protectedIds.has(selection.pageId)))
  if([...placementIds].some(nodeId=>!belonging.has(nodeId)))throw new AgentSnapshotError('invalid_selection')
  pageTargets.add(selection.pageId)
  return {selection,overrides,nodes,roots}
 })
 function link(value:DesignLink,allow:boolean):z.infer<typeof safeLinkSchema>{
  if(value.kind==='unresolved')return {kind:'unresolved'}
  if(value.kind==='page')return allow&&pageTargets.has(value.pageId)&&(!value.sectionId||targets.has(value.sectionId))?
   {kind:'page',pageId:value.pageId,...(value.sectionId?{sectionId:value.sectionId}:{})}:{kind:'page'}
  if(value.kind==='email')return allow?{kind:'email',address:value.address}:{kind:'email'}
  if(!allow)return {kind:'external'}
  const url=new URL(value.url)
  // Never forward embedded credentials or capability-style query strings.
  return url.username||url.password||url.search||url.hash?{kind:'external'}:{kind:'external',url:value.url}
 }
 const aliases=new Map<string,string>()
 const pages=prepared.map(({selection,overrides,nodes,roots})=>{
  const page=source.pages[selection.pageId]
  return {id:page.id,...(selection.fields.includes('title')?{title:page.name}:{}),roots,nodes:nodes.map(item=>{
   const n=source.nodes[item.nodeId],record=n.kind==='project'&&n.recordId?source.records[n.recordId]:undefined
   const allowed=new Set(selection.fields.filter(field=>!overrides.has(n.id)||overrides.get(n.id)!.includes(field)))
   const result:z.infer<typeof projectedNodeSchema>={id:n.id,kind:n.kind,children:item.children,locked:item.locked,protected:item.protected}
   if(allowed.has('text')&&['text','heading','link'].includes(n.kind)){
    if(n.text!==undefined)result.text=n.text
    result.headingLevel=n.headingLevel;result.textFormat=n.textFormat
    result.marks=n.marks?.map(mark=>mark.kind==='link'?{...mark,link:link(mark.link,allowed.has('destinations'))}:{...mark})
   }
   if(record&&allowed.has('title'))result.title=record.title
   if(record&&allowed.has('body')&&!n.hideBody)result.body=record.body
   if(allowed.has('layout')){
    const {order:_order,hidden:_hidden,...layout}=n.layout
    result.layout=layout
    if(n.phone){const {order:_phoneOrder,hidden:_phoneHidden,...phone}=n.phone;result.phone=phone}
    result.shape=n.shape
   }
   if(allowed.has('style'))result.style=n.style?structuredClone(n.style):undefined
   if(n.link&&(n.kind==='project'||n.kind==='link'))result.link=link(n.link,allowed.has('destinations'))
   if(allowed.has('media')){
    const assetId=n.kind==='image'?n.assetId:record?.assetId,asset=assetId?source.assets[assetId]:undefined
    if(assetId&&asset?.purpose==='display'){
     if(!aliases.has(assetId))aliases.set(assetId,`image-${aliases.size+1}`)
     result.media={alias:aliases.get(assetId)!,width:asset.width,height:asset.height}
     result.alt=n.alt;result.caption=n.caption;result.crop=n.crop;result.mask=n.mask;result.decorative=n.decorative
    }
   }
   return result
  })}
 })
 const snapshot=agentSnapshotSchema.parse({version:1,revisionId,pages,
  omitted:{pages:source.site.pageIds.length-pages.length,placements:Object.keys(source.nodes).length-targets.size},
  disclosure:"Selected content is shared with your agent's provider under its terms."})
 if(new TextEncoder().encode(JSON.stringify(snapshot)).byteLength>65536)throw new AgentSnapshotError('too_large')
 return snapshot
}
