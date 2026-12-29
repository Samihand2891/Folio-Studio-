import {test} from 'node:test'
import assert from 'node:assert/strict'
import {portfolioTemplates} from '../../src/document/portfolios'
import {parse,projectVisitor,type Design} from '../../src/document'
import {pageFile} from '../../src/renderer'
import {staticFiles} from '../../src/renderer/server'

function adopt(source:Design){
 const d=structuredClone(source)
 for(const collection of [d.pages,d.nodes,d.records])for(const item of Object.values(collection))item.state='included'
 return parse(d)
}
function structure(d:Design){
 const walk=(id:string):unknown=>{const n=d.nodes[id];return [n.kind,n.layout.mode??'stack',n.layout.columns??0,n.children.map(walk)]}
 return JSON.stringify(d.site.pageIds.map(id=>d.pages[id].sections.map(walk)))
}

test('nine portfolio factories produce independent, distinct, supported documents',()=>{
 assert.equal(portfolioTemplates.length,9)
 assert.equal(new Set(portfolioTemplates.map(t=>t.id)).size,9)
 const structures=new Set<string>()
 for(const template of portfolioTemplates){
  const a=parse(template.create('My chosen title')),b=template.create('Another title')
  assert.equal(a.site.title,'My chosen title')
  assert.deepEqual(a.site.starter,{name:template.id,version:1})
  assert(a.site.pageIds.length>=2)
  assert.equal(Object.keys(a.assets).length,0)
  assert.equal(Object.keys(a.private).length,0)
  for(const key of ['nodes','pages','records'] as const){
   const ids=new Set(Object.keys(a[key]))
   assert(Object.keys(b[key]).every(id=>!ids.has(id)),template.id+' fresh '+key)
  }
  for(const n of Object.values(a.nodes)){
   assert(['section','group','text','heading','link','shape','project'].includes(n.kind))
   if(!['section','group'].includes(n.kind))assert.equal(n.state,'sample',template.id+' content adoption')
   assert.notEqual(n.layout.mode,'freeform')
   if(n.kind==='heading')assert((n.phone?.fontSize??0)>=24)
   if(n.link)assert(['page','email'].includes(n.link.kind))
  }
  for(const record of Object.values(a.records))assert.equal(record.state,'sample')
  structures.add(structure(a))
  const first=Object.values(a.nodes).find(n=>n.kind==='heading')!
  first.text='Changed locally'
  assert(!Object.values(b.nodes).some(n=>n.text==='Changed locally'))
 }
 assert.equal(structures.size,9,'Palette changes alone cannot distinguish templates')
})

test('unadopted examples are absent and adopted templates export real relative destinations',()=>{
 for(const template of portfolioTemplates){
  const source=template.create('Sample portfolio')
  const clean=projectVisitor(source)
  assert.equal(clean.issues.filter(i=>i.severity==='block').length,0,template.id)
  assert(Object.values(clean.document.nodes).every(n=>n.kind==='section'||n.kind==='group'))
  assert.equal(Object.keys(clean.document.records).length,0)
  const adopted=adopt(source),visitor=projectVisitor(adopted)
  assert.equal(visitor.issues.filter(i=>i.severity==='block').length,0,template.id)
  const routes=visitor.document.site.pageIds.map(id=>({id,file:pageFile(visitor.document,id)}))
  const files=staticFiles(visitor.document,routes,new Map())
  const reachable=new Set([adopted.site.homeId])
  for(const pageId of adopted.site.navigation)reachable.add(pageId)
  let changed=true
  while(changed){changed=false
   for(const id of [...reachable]){
    const walk=(nodeId:string)=>{const n=adopted.nodes[nodeId]
     if(n.link?.kind==='page'&&!reachable.has(n.link.pageId)){reachable.add(n.link.pageId);changed=true}
     n.children.forEach(walk)
    }
    adopted.pages[id].sections.forEach(walk)
    for(const p of Object.values(adopted.pages))if(p.parentId===id&&!reachable.has(p.id)){reachable.add(p.id);changed=true}
   }
  }
  assert.equal(reachable.size,adopted.site.pageIds.length,template.id+' all pages reachable')
  for(const [file,html] of files){
   if(!file.endsWith('.html'))continue
   assert(!/(?:src|href)="(?:https?:|\/)/.test(html),template.id+' no remote assets or absolute paths')
   for(const match of html.matchAll(/href="([^"#]+)(?:#[^"]*)?"/g)){
    const destination=match[1]
    if(destination.startsWith('mailto:'))continue
    const resolved=new URL(destination,'https://local.invalid/'+file).pathname.slice(1)
    assert(files.has(resolved),template.id+': '+file+' → '+destination)
   }
  }
 }
})
