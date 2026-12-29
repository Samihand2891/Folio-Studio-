import {blank,parse,type Design,type DesignNode} from './schema'
import {suggestSlug} from './pages'
import type {Snapshot} from './commands'

type Page=Design['pages'][string]
const uuid=()=>crypto.randomUUID()

function section(d:Design,page:Page,label:string,items:Partial<DesignNode>[]){
 const id=uuid()
 page.sections.push(id)
 const children=items.map(item=>{
   const key=uuid()
   d.nodes[key]={kind:'text',state:'included',layout:{},...item,id:key,children:[]}
   return key
 })
 d.nodes[id]={id,kind:'section',text:label,children,layout:{},state:'included'}
}

export function addEntry(snapshot:Snapshot,title:string,date:string,body:string,state:Page['state']='draft'):Snapshot{
 const doc=structuredClone(snapshot.doc)
 if(!body.trim())throw Error('Add some article text.')
 if(doc.site.pageIds.length>=30)throw Error('This design already contains 30 pages.')
 const id=uuid()
 const slug=suggestSlug(title,Object.values(doc.pages).map(p=>p.slug),'entry')
 const page:Page={id,slug,name:title.trim(),entryDate:date,parentId:snapshot.pageId,state,sections:[]}
 doc.site.pageIds.push(id)
 doc.pages[id]=page
 section(doc,page,'Article',[{text:body}])
 return {doc:parse(doc),pageId:id}
}

export function writingStarter(title:string){
 const d=blank(title)
 d.site.starter={name:'writing',version:1}
 d.site.theme={font:'serif',fontSize:19,background:'#fffdf8',color:'#253830',accent:'#286752',spacing:20,readingWidth:640}
 section(d,d.pages[d.site.homeId],'Introduction',[
   {kind:'heading',text:'Rowan Vale',state:'sample'},
   {text:'I walk the coast with a sketchbook. These are notes on the places I return to, the people I meet and the things I almost miss.',state:'sample'},
   {kind:'link',text:'Write to me',state:'sample',link:{kind:'email',address:'hello@example.invalid'}}
 ])
 const id=uuid()
 d.site.pageIds.push(id)
 d.site.navigation.push(id)
 const page:Page={id,name:'Writing',slug:'writing',state:'included',sections:[]}
 d.pages[id]=page
 section(d,page,'Introduction',[{kind:'heading',text:'Writing'}])
 return addEntry({doc:d,pageId:id},'A pocket of blue','2026-02-14',
   'At low tide, a little sky appears in each hollow of the rock. This morning I tried to draw just one. By the time I had mixed the blue, the sea had come back.','sample').doc
}

export function entries(doc:Design,pageId:string){
 return doc.site.pageIds.map(id=>doc.pages[id]).filter(p=>p.entryDate&&p.parentId===pageId)
}
