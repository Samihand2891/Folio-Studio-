import {z} from 'zod'
import {documentSchema,id,parse,type Design} from './schema'
import {hasLockedAncestor} from './flow'
import type {ReviewIssue} from './visitor'

const node=documentSchema.shape.nodes.valueType
const page=documentSchema.shape.pages.valueType
const patch=node.pick({layout:true,children:true,style:true,link:true}).partial()
const operation=z.discriminatedUnion('kind',[
  z.strictObject({kind:z.literal('setTheme'),theme:documentSchema.shape.site.shape.theme}),
  z.strictObject({kind:z.literal('addPage'),page:page.extend({state:z.literal('included')})}),
  z.strictObject({kind:z.literal('addNode'),node:node.extend({state:z.literal('included')})}),
  z.strictObject({kind:z.literal('updateNode'),id,changes:patch})
])

export type WebsiteChange = z.infer<typeof operation>
export type FeatureOutcome = {
  feature:'layout'|'lead'|'detail'|'return'|'contact'|'service'|'destination'|'request'
  status:'ready'|'needs-input'|'unavailable'
  message:string
  targetId?:string
  pageId?:string
  sectionId?:string
  instruction?:number
}
export type WebsiteCandidate = {
  version:1
  engine:'local-editorial-v1'
  projectId:string
  baseRevisionId:string
  requestId:string
  planDigest:string
  candidateId:string
  changes:WebsiteChange[]
  affected:{theme:boolean,pageIds:string[],nodeIds:string[]}
  outcomes:FeatureOutcome[]
  complete:boolean
  issues:ReviewIssue[]
  document:Design
  media:string[]
  routes:{id:string,file:string}[]
}

// Replay on a copy of the exact saved design, never on its visitor projection.
// The server produces these operations itself. The API accepts only plans.
export function materializeCandidate(source:Design, changes:readonly WebsiteChange[]):Design {
  const doc=structuredClone(source)
  for(const change of z.array(operation).max(4096).parse(changes)){
    switch(change.kind){
      case 'setTheme':
        doc.site.theme=change.theme
        break
      case 'addPage':
        if(doc.pages[change.page.id]||doc.nodes[change.page.id])throw Error('Duplicate candidate page.')
        doc.pages[change.page.id]=change.page
        doc.site.pageIds.push(change.page.id)
        break
      case 'addNode':
        if(doc.nodes[change.node.id]||doc.pages[change.node.id])throw Error('Duplicate candidate object.')
        doc.nodes[change.node.id]=change.node
        break
      case 'updateNode': {
        const item=source.nodes[change.id]
        if(!item||item.state!=='included'||hasLockedAncestor(source,change.id))throw Error('Unavailable candidate target.')
        if(change.changes.link&&(item.link||item.kind!=='project'))throw Error('Preserve existing links.')
        Object.assign(doc.nodes[change.id],change.changes)
        break
      }
    }
  }
  return parse(doc)
}
