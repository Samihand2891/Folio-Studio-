import {parse,type Design,type DesignNode} from './schema'

type NodeChanges = Partial<Pick<DesignNode,'layout'|'children'|'style'|'phone'|'link'|'hideBody'>>
export type WebsiteChange =
  | {kind:'setTheme',theme:Design['site']['theme']}
  | {kind:'addPage',page:Design['pages'][string]}
  | {kind:'addNode',node:DesignNode}
  | {kind:'updateNode',id:string,changes:NodeChanges}

export type FeatureOutcome = {
  feature:'layout'|'lead'|'detail'|'return'|'contact'|'service'|'destination'|'request'
  status:'ready'|'needs-input'|'unavailable'
  message:string
  targetId?:string
  pageId?:string
  sectionId?:string
  instruction?:number
}

// Replay server-generated changes on a copy of the exact source revision.
// The HTTP service never takes operations from the caller.
export function materializeCandidate(source:Design, changes:readonly WebsiteChange[]):Design {
  const doc=structuredClone(source)
  for(const change of changes){
    switch(change.kind){
      case 'setTheme':
        doc.site.theme=change.theme
        break
      case 'addPage':
        if(doc.pages[change.page.id])throw Error('Duplicate candidate page.')
        doc.pages[change.page.id]=change.page
        doc.site.pageIds.push(change.page.id)
        break
      case 'addNode':
        if(doc.nodes[change.node.id])throw Error('Duplicate candidate object.')
        doc.nodes[change.node.id]=change.node
        break
      case 'updateNode': {
        const node=doc.nodes[change.id]
        if(!node||node.locked)throw Error('Unavailable candidate target.')
        Object.assign(node,change.changes)
        break
      }
      default: throw Error('Unknown candidate operation.')
    }
  }
  return parse(doc)
}
