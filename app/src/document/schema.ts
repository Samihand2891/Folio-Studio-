import {z} from 'zod'
export const id=z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/).refine(s=>!(s in Object.prototype))
const slug=z.string().max(64).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).refine(s=>!['api','studio','assets'].includes(s))
const title=z.string().trim().min(1).max(150)
const text=z.string().max(100000)
const color=z.string().regex(/^#[0-9a-fA-F]{6}$/)
const style=z.strictObject({
 readingWidth:z.int().min(320).max(1440).optional(),
 color:color.optional(),background:color.optional(),fontSize:z.number().min(8).max(300).optional(),
 spacing:z.number().min(0).max(160).optional(),accent:color.optional(),italic:z.boolean().optional(),
 align:z.enum(['left','center','right']).optional(),font:z.enum(['sans','serif','mono']).optional(),
 bold:z.boolean().optional(),radius:z.number().min(0).max(1000).optional()
})
const layout=z.strictObject({
 mode:z.enum(['stack','columns','grid','freeform']).optional(),
 gap:z.number().min(0).max(500).optional(),padding:z.number().min(0).max(500).optional(),
 x:z.number().min(-5000).max(5000).optional(),y:z.number().min(-5000).max(5000).optional(),
 width:z.number().positive().max(5000).optional(),height:z.number().positive().max(5000).optional(),
 order:z.array(id).optional(),hidden:z.boolean().optional(),
 alignItems:z.enum(['start','center','end','stretch']).optional(),
 focalX:z.number().min(0).max(100).optional(),focalY:z.number().min(0).max(100).optional(),
 minWidth:z.number().int().min(96).max(960).optional(),columns:z.number().int().min(1).max(8).optional()
})
export const linkSchema=z.discriminatedUnion('kind',[
 z.strictObject({kind:z.literal('page'),pageId:id,sectionId:id.optional()}),
 z.strictObject({kind:z.literal('external'),url:z.url({protocol:/^https?$/}).max(2048)}),
 z.strictObject({kind:z.literal('email'),address:z.email().max(254)}),
 z.strictObject({kind:z.literal('unresolved'),label:title})
])
const range={from:z.int().min(0).max(100000),to:z.int().min(1).max(100000)}
const marks=z.array(z.discriminatedUnion('kind',[
 z.strictObject({...range,kind:z.enum(['bold','italic'])}),
 z.strictObject({...range,kind:z.literal('link'),link:linkSchema})
])).max(256)
const state=z.enum(['included','draft','sample'])
const node=z.strictObject({
 id,kind:z.enum(['section','group','heading','text','image','link','shape','project','article']),locked:z.boolean().optional(),
 layerName:title.optional(),z:z.int().min(0).max(2000).optional(),shape:z.enum(["circle","rectangle","divider"]).optional(),
 children:z.array(id),state,text:text.optional(),link:linkSchema.optional(),anchor:slug.optional(),
 recordId:id.optional(),assetId:id.optional(),alt:text.optional(),caption:text.optional(),
 headingLevel:z.int().min(1).max(6).optional(),
 textFormat:z.enum(['paragraph','quote','bullet-list','numbered-list']).optional(),marks:marks.optional(),
 hideBody:z.boolean().optional(),mask:z.enum(['rectangle','circle']).optional(),
 decorative:z.boolean().optional(),crop:z.enum(['cover','contain']).optional(),
 layout,phone:layout.extend({fontSize:z.number().min(8).max(300).optional(),crop:z.enum(['cover','contain']).optional()}).optional(),style:style.optional()
})
const page=z.strictObject({id,name:title,entryDate:z.iso.date().optional(),slug,parentId:id.optional(),state,sections:z.array(id),
 metadata:z.strictObject({description:text.optional(),title:title.optional()}).optional()})
const record=z.strictObject({id,kind:z.enum(['project','article']),title,body:text,state,
 date:z.iso.date().optional(),slug:slug.optional(),assetId:id.optional(),alt:text.optional()})
const asset=z.strictObject({purpose:z.enum(['display','reference']),type:z.enum(['image/png','image/jpeg','image/webp']),
 bytes:z.int().positive().max(10485760),width:z.int().positive(),height:z.int().positive(),digest:z.string().regex(/^[a-f0-9]{64}$/)})
export const documentSchema=z.strictObject({
 version:z.literal(2),
 site:z.strictObject({title,homeId:id,pageIds:z.array(id).min(1).max(30),navigation:z.array(id),navigationLabels:z.record(id,title).optional(),theme:style,
  starter:z.strictObject({name:z.string().max(64).regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/),version:z.int().positive()}).optional()}),
 pages:z.record(id,page),nodes:z.record(id,node),records:z.record(id,record),assets:z.record(id,asset),
 private:z.record(id,z.strictObject({notes:text.optional(),links:z.array(text).optional(),instructions:text.optional(),
   references:z.array(id).optional(),warnings:z.array(text).optional()}))
}).superRefine((d,ctx)=>{
 const fail=(path:string[],message:string)=>ctx.addIssue({code:'custom',message,path})
 const {pages,nodes,records,assets,site}=d
 const unique=(ids:string[])=>new Set(ids).size===ids.length
 if(!pages[site.homeId]||pages[site.homeId].parentId||site.pageIds.length!==Object.keys(pages).length||
    !unique(site.pageIds)||!site.pageIds.every(k=>pages[k])||!unique(site.navigation)||site.navigation.some(k=>!pages[k]))
   fail(['site','pageIds'],'Choose one root Home and order each page once.')
 for(const k of Object.keys(site.navigationLabels??{}))if(!pages[k])fail(['site','navigationLabels',k],'Choose an existing page.')
 const seen=new Set<string>(),routes=new Set<string>()
 function visit(k:string,depth:number,anchors:Set<string>){
   const n=nodes[k],path=['nodes',k]
   if(!n||seen.has(k)||depth>16||n.id!==k||(depth===1)!==(n.kind==='section'))
     return fail(path,'Check section roots, repeated children and nesting depth.')
   seen.add(k)
   if(n.anchor&&anchors.has(n.anchor))fail(path,'Choose a unique anchor.')
   if(n.anchor)anchors.add(n.anchor)
   if(n.children.length&&!['section','group'].includes(n.kind))fail(path,'Only sections and groups hold children.')
   if(n.assetId&&(n.kind!=='image'||assets[n.assetId]?.purpose!=='display'))fail(path,'Select a display image.')
   if(n.recordId&&records[n.recordId]?.kind!==n.kind)fail(path,'Choose a matching record.')
   if(n.link?.kind==='page'&&(!pages[n.link.pageId]||(n.link.sectionId&& !pages[n.link.pageId].sections.includes(n.link.sectionId))))fail(path,'Repair the target or mark the link unresolved.')
   if(n.headingLevel!==undefined&&n.kind!=='heading')fail(path,'Apply heading level to a heading.')
   if(n.textFormat&&n.kind!=='text')fail(path,'Apply paragraph, quote or list format to a text block.')
   if(n.marks?.length){
     if(!['text','heading'].includes(n.kind))fail(path,'Apply inline formatting to text only.')
     const endByKind=new Map<string,number>()
     for(const mark of [...n.marks].sort((a,b)=>a.from-b.from||a.to-b.to)){
       if(mark.from>=mark.to||mark.to>(n.text?.length??0)||mark.from<(endByKind.get(mark.kind)??0)){
         fail([...path,'marks'],'Choose nonoverlapping ranges inside the text.')
         break
       }
       endByKind.set(mark.kind,mark.to)
       if(mark.kind==='link'&&mark.link.kind==='page'){
         const target=pages[mark.link.pageId]
         if(!target||(mark.link.sectionId&&!target.sections.includes(mark.link.sectionId)))fail([...path,'marks'],'Repair the inline link or mark it unresolved.')
       }
     }
   }
   for(const spec of [n.layout,n.phone])if(spec?.order&&(!unique(spec.order)||spec.order.length!==n.children.length||spec.order.some(i=>!n.children.includes(i))))fail(path,'Reorder existing children once each.')
   for(const child of n.children)visit(child,depth+1,anchors)
 }
 for(const [k,p] of Object.entries(pages)){
   const ancestors=new Set([k])
   for(let parent=p.parentId;parent;parent=pages[parent].parentId){
     if(!pages[parent]||ancestors.has(parent)){fail(['pages',k],'Repair page hierarchy.');break}
     ancestors.add(parent)
   }
   const route=(p.parentId??'')+'/'+p.slug
   if(k!==p.id||routes.has(route)||nodes[k])fail(['pages',k],'Use unique page IDs and sibling slugs.')
   routes.add(route)
   const anchors=new Set<string>()
   for(const key of p.sections)visit(key,1,anchors)
 }
 if(seen.size!==Object.keys(nodes).length||seen.size>2000)fail(['nodes'],'Attach all nodes and keep at most 2,000.')
 if(Object.values(records).filter(r=>r.kind==='article').length>250)fail(['records'],'Keep at most 250 articles.')
 for(const [k,r] of Object.entries(records))if(r.id!==k||(r.assetId&&assets[r.assetId]?.purpose!=='display'))fail(['records',k],'Repair the record or its image.')
 for(const [k,a] of Object.entries(assets))if(a.width*a.height>20000000)fail(['assets',k],'Use a smaller image.')
 for(const [k,v] of Object.entries(d.private))if((!pages[k]&&!nodes[k])||v.references?.some(i=>assets[i]?.purpose!=='reference'))fail(['private',k],'Choose an existing target and private references.')
 if(new TextEncoder().encode(JSON.stringify(d)).length>2097152)fail(['site'],'Split this design to stay below 2 MiB.')
})
export type DesignLink=z.infer<typeof linkSchema>
export type Design=z.infer<typeof documentSchema>
export type DesignNode=Design['nodes'][string]
export const parse=(input:unknown)=>documentSchema.parse(input)
export function blank(title:string):Design {
 const homeId=crypto.randomUUID()
 return parse({version:2,site:{title,homeId,pageIds:[homeId],navigation:[homeId],theme:{},starter:{name:'blank',version:1}},
 pages:{[homeId]:{id:homeId,name:'Home',slug:'home',state:'included',sections:[]}},nodes:{},records:{},assets:{},private:{}})
}
