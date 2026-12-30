import {test} from 'node:test'
import assert from 'node:assert/strict'
import {
  blank,flowChildren,materializeCandidate,pageAddress,parse,projectVisitor,sectionNodes,
  type Design,type WebsiteChange
} from '../../src/document'
import {composeWebsite} from '../../src/server/services/website'
import {brief,cases,nestedPlan,roughOutline} from '../fixtures/website'
import {fresh} from '../fixtures/website-fresh'

function titles(d:Design,id='projects'):string[]{
  const n=d.nodes[id]
  return n.kind==='project'?[d.records[n.recordId!].title]:flowChildren(n).flatMap(child=>titles(d,child))
}
function details(d:Design){
  const home=d.site.homeId
  for(const id of ['river','orchard','transit']){
    const link=d.nodes[id].link
    assert(link?.kind==='page')
    const page=d.pages[link.pageId]
    const content=sectionNodes(d,page.sections).map(n=>d.nodes[n])
    assert(content.some(n=>n.kind==='project'&&n.recordId===d.nodes[id].recordId))
    assert(content.some(n=>n.kind==='link'&&n.link?.kind==='page'&&n.link.pageId===home&&n.link.sectionId==='projects'))
  }
}

test('W02 editorial proposal replays atomically on a private copy with public linked detail routes',()=>{
  const original=roughOutline()
  const source=structuredClone(original)
  const proposal=composeWebsite(source,brief(source,cases[0]))
  assert.equal(proposal.complete,true,JSON.stringify(proposal.outcomes))
  assert.deepEqual(source,original)
  assert.equal(proposal.routes.length,4)
  assert.equal(JSON.stringify(proposal).includes('PRIVATE_'),false)
  const replay=materializeCandidate(source,JSON.parse(JSON.stringify(proposal.changes)))
  assert.deepEqual(replay.private,original.private)
  assert.deepEqual(replay.records,original.records)
  assert.deepEqual(replay.nodes.privateDraft,original.nodes.privateDraft)
  assert.deepEqual(projectVisitor(replay).document,proposal.document)
  assert.deepEqual(titles(replay),['Orchard','River Atlas','Transit Study'])
  assert.deepEqual(replay.nodes.projects.children,replay.nodes.projects.layout.order)
  assert.equal(replay.nodes[replay.nodes.projects.children.at(-1)!].layout.mode,'grid')
  details(replay)
  assert.equal(proposal.affected.pageIds.length,4)
  assert.equal(new Set(proposal.affected.nodeIds).size,proposal.affected.nodeIds.length)
  assert.deepEqual(replay.site.navigation,original.site.navigation)
  const repeated=composeWebsite(replay,brief(replay,cases[0]))
  assert(repeated.complete)
  assert.deepEqual(repeated.routes,proposal.routes)
  assert(!repeated.changes.some(op=>op.kind==='addPage'))
  const single=composeWebsite(replay,brief(replay,'Make a compact project index on one page.'))
  assert(!single.complete)
  assert(single.outcomes.some(o=>o.feature==='detail'&&o.status==='needs-input'))
  assert.deepEqual(single.routes,proposal.routes)
  const bad=[
    {kind:'updateNode',id:'name',changes:{text:'forged'}},
    {kind:'updateNode',id:'name',changes:{style:{script:'alert()'}}},
    {kind:'addNode',node:original.nodes.name},
    {kind:'unknown'},
    {kind:'updateNode',id:'orchard',changes:{link:{kind:'external',url:'javascript:void(0)'}}}
  ]
  for(const extra of bad)assert.throws(()=>materializeCandidate(source,[...proposal.changes,extra as WebsiteChange]))
  assert.deepEqual(source,original)
})

test('W02 a negated feature is absent, and a technical index follows the requested order with an actual jump',()=>{
  const source=roughOutline()
  const r=composeWebsite(source,brief(source,cases[1]))
  assert(r.complete,JSON.stringify(r.outcomes))
  assert.equal(r.routes.length,1)
  assert(!r.outcomes.some(o=>o.feature==='contact'||o.feature==='service'||o.feature==='request'))
  assert.deepEqual(titles(r.document),['Transit Study','River Atlas','Orchard'])
  assert.equal(r.document.nodes.projects.layout.mode,'stack')
  assert.equal(r.document.nodes.name.style?.font,'mono')
  assert(!Object.values(r.document.nodes).some(n=>n.layout.mode==='grid'))
  const jump=r.outcomes.find(o=>o.feature==='destination'&&o.status==='ready')
  assert(jump?.targetId)
  assert.deepEqual(r.document.nodes[jump.targetId].link,{kind:'page',pageId:source.site.homeId,sectionId:'projects'})
  assert.equal(r.document.nodes.orchard.link,undefined)
})

test('W02 supported detail requests survive missing destinations and unsupported integrations',()=>{
  const d=roughOutline()
  const r=composeWebsite(d,brief(d,cases[2]))
  details(r.document)
  assert.equal(r.complete,false)
  assert.equal(r.outcomes.filter(o=>o.feature==='service'&&o.status==='unavailable').length,2)
  assert(!r.outcomes.some(o=>o.feature==='contact'))
  const contact=brief(d,'Editorial portfolio. Add an email link.')
  contact.action='Contact me at PRIVATE_ADDRESS@example.invalid'
  const missing=composeWebsite(d,contact)
  assert(missing.outcomes.some(o=>o.feature==='contact'&&o.status==='needs-input'))
  assert(!JSON.stringify(missing).includes('PRIVATE_'))
  d.nodes.email={id:'email',kind:'link',state:'included',children:[],layout:{},text:'Write',link:{kind:'email',address:'public@example.invalid'}}
  d.nodes.intro.children.push('email')
  const confirmed=composeWebsite(d,brief(d,'Editorial portfolio. Contact me.'))
  assert(confirmed.outcomes.some(o=>o.feature==='contact'&&o.status==='ready'&&o.targetId==='email'))
  assert.deepEqual(confirmed.document.nodes.email.link,d.nodes.email.link)
  const unknown=composeWebsite(d,brief(d,'Create a weather forecast widget.'))
  assert(!unknown.complete)
  assert.equal(unknown.changes.length,0)
})

test('W02 locks, explicit protections, phone arrangements and existing links survive conflicts',()=>{
  const d=roughOutline()
  d.nodes.intro.locked=true
  d.nodes.river.locked=true
  d.nodes.projects.phone={order:['orchard','river','transit'],gap:21}
  d.nodes.orchard.link={kind:'external',url:'https://example.invalid/visit/'}
  const r=composeWebsite(d,brief(d,cases[3]))
  assert(!r.complete)
  assert(r.outcomes.some(o=>o.feature==='lead'&&o.status==='needs-input'&&o.targetId==='transit'))
  const doc=materializeCandidate(d,r.changes)
  for(const id of ['name','intro','projects','river','orchard'])assert.deepEqual(doc.nodes[id],d.nodes[id])
  assert.deepEqual(doc.site.theme,d.site.theme)
  assert(!r.changes.some(op=>op.kind==='addNode'&&op.node.recordId==='river-record'))
  assert.throws(()=>materializeCandidate(d,[{kind:'updateNode',id:'name',changes:{style:{fontSize:22}}}]))
  const unlocked=roughOutline()
  for(const protection of ['projects','river','phone']){
    const plan=brief(unlocked,'Lead with Transit Study and create case studies.')
    plan.protected=['palette',protection]
    const conflict=composeWebsite(unlocked,plan)
    assert(!conflict.complete)
    assert.deepEqual(conflict.document.nodes.projects.children,unlocked.nodes.projects.children)
    assert.equal(conflict.document.site.theme.accent,unlocked.site.theme.accent)
  }
})

test('W02 validated custom nested paths create one index without menu or record drift',()=>{
  const d=roughOutline(),plan=nestedPlan(d)
  const r=composeWebsite(d,plan)
  assert(r.complete,JSON.stringify(r.outcomes))
  const doc=r.document
  assert.equal(r.routes.length,5)
  assert.equal(Object.keys(doc.records).length,3)
  assert.deepEqual(doc.site.navigation,d.site.navigation)
  for(const row of plan.routes.filter(row=>row.kind==='route'&&row.id!==d.site.homeId)){
    const link=doc.nodes[row.id].link
    assert(link?.kind==='page')
    assert.equal(pageAddress(doc,link.pageId),row.destination)
    assert.equal(pageAddress(doc,doc.pages[link.pageId].parentId!),'/work/')
  }
  details(doc)
  assert(r.outcomes.some(o=>o.feature==='destination'&&o.status==='ready'))
})

test('W02 missing and excluded facts cannot cross the visitor boundary',()=>{
  const d=roughOutline()
  d.records['river-record'].body='PRIVATE_HIDDEN'
  d.nodes.river.hideBody=true
  d.nodes.orchard.state='sample'
  d.nodes.transit.layout.hidden=true
  const r=composeWebsite(d,brief(d,'Lead with Orchard. Give every project a detail page.'))
  assert(!r.complete)
  assert(!JSON.stringify(r).includes('PRIVATE_'))
  assert.equal(r.routes.length,1)
  assert(r.outcomes.some(o=>o.feature==='lead'&&o.status==='needs-input'))
  assert.equal(r.document.records['river-record'].body,'')
  const empty=blank('Empty')
  assert(!composeWebsite(empty,brief(empty,'Build a portfolio.')).complete)
  const conflict=composeWebsite(d,brief(d,'Keep everything on one page. Add detail pages.'))
  assert(!conflict.complete)
  assert.equal(conflict.routes.length,1)
})

test('W02 rejects stale outline IDs, ambiguous maps and nonportable public destinations',()=>{
  const d=roughOutline()
  for(const path of ['/api/','/foo/con/','/#projects','/assets/','/../draft/','javascript:bad','/'+'a'.repeat(65)+'/']){
    const p=nestedPlan(d)
    p.routes.find(r=>r.id==='river')!.destination=path
    assert.throws(()=>composeWebsite(d,p),{code:'candidate-map'})
  }
  const plan=brief(d,cases[0])
  assert.throws(()=>composeWebsite(d,{...plan,routes:[...plan.routes,plan.routes[0]]}),{code:'candidate-map'})
  assert.throws(()=>composeWebsite(d,{...plan,scope:'other'}),{code:'candidate-map'})
  assert.throws(()=>composeWebsite(d,{...plan,protected:['other']}),{code:'candidate-map'})
  assert.throws(()=>composeWebsite(d,{...plan,routes:[{...plan.routes[0],id:'other'}]}),{code:'candidate-map'})
  assert.throws(()=>composeWebsite(d,brief(d,cases[0],'privateDraft')),{code:'candidate-map'})
  const selected=composeWebsite(d,brief(d,'Build shareable project pages.','transit'))
  assert.deepEqual(selected.affected.nodeIds.filter(id=>d.nodes[id]),['transit'])
  assert(!selected.affected.theme)
  assert.equal(selected.routes.length,2)
  assert(!selected.document.nodes.river.link)
})

test('W02 detects ambiguous titles, existing path collisions and the 30-page ceiling',()=>{
  const d=roughOutline()
  d.records['river-record'].title='Orchard'
  const r=composeWebsite(d,brief(d,'Lead with Orchard. Build an editorial portfolio.'))
  assert(!r.complete)
  assert.equal(new Set(r.routes.map(route=>route.file)).size,4)
  for(let i=0;i<29;i++){
    const id='page'+i
    d.pages[id]={id,name:'Page '+i,state:'included',slug:id,sections:[]}
    d.site.pageIds.push(id)
  }
  const limited=composeWebsite(parse(d),brief(d,'Give each project its own page.'))
  assert(!limited.complete)
  assert.equal(limited.routes.length,30)
  assert(!limited.document.nodes.river.link)
  const collision=nestedPlan(roughOutline())
  const original=roughOutline()
  const requested=nestedPlan(original)
  original.pages.existing={id:'existing',name:'Previously used',slug:'work',state:'draft',sections:[]}
  original.site.pageIds.push('existing')
  const result=composeWebsite(original,requested)
  assert(!result.complete)
  assert(!result.document.pages.existing)
  assert.throws(()=>composeWebsite(original,collision),{code:'candidate-map'})
})

test('W02 second independent set: opening feature, matched pair, one-page index, contact and service boundaries',()=>{
  const d=roughOutline()
  const [opening,pair,index,excluded,email,booking]=fresh.map(request=>composeWebsite(d,brief(d,request)))
  assert(opening.complete)
  assert.equal(titles(opening.document)[0],'Orchard')
  assert.equal(opening.media.length,0)
  assert(pair.complete)
  assert.deepEqual(titles(pair.document),['Transit Study','River Atlas','Orchard'])
  const grid=Object.values(pair.document.nodes).find(n=>n.layout.mode==='grid')
  assert.deepEqual(grid?.children,['transit','river'])
  assert.equal(pair.document.nodes.orchard.layout.mode,'columns')
  assert(index.complete)
  assert.equal(index.routes.length,1)
  for(const id of ['transit','river','orchard']){
    assert.equal(index.document.nodes[id].layout.mode,'columns')
    assert.equal(index.document.records[id+'-record'].body,d.records[id+'-record'].body)
  }
  assert(excluded.complete)
  assert(!excluded.outcomes.some(o=>o.feature==='service'||o.feature==='contact'))
  assert(!Object.values(excluded.document.nodes).some(n=>n.link?.kind==='email'))
  assert(!email.complete)
  assert(email.outcomes.some(o=>o.feature==='contact'&&o.status==='needs-input'))
  assert(!JSON.stringify(email).includes('hello@example.com'))
  assert(!booking.complete)
  assert.equal(booking.changes.length,0)
  assert(booking.outcomes.some(o=>o.status==='unavailable'&&/scheduling/.test(o.message)))
  assert(booking.outcomes.some(o=>o.status==='unavailable'&&/delivery/.test(o.message)))
})

test('W02 ordinary prose and invisible email metadata cannot satisfy contact, nor can an empty return link',()=>{
  const d=roughOutline()
  d.nodes.statement.link={kind:'email',address:'example@example.invalid'}
  const request='Make an editorial portfolio. Add an email link.'
  const r=composeWebsite(d,brief(d,request))
  assert(r.outcomes.some(o=>o.feature==='contact'&&o.status==='needs-input'))
  d.nodes.statement.marks=[{kind:'link',from:0,to:1,link:d.nodes.statement.link}]
  const included=composeWebsite(d,brief(d,request))
  assert(included.outcomes.some(o=>o.feature==='contact'&&o.status==='ready'))
  const saved=materializeCandidate(d,included.changes)
  const back=included.outcomes.find(o=>o.feature==='return')!
  saved.nodes[back.targetId!].text=' '
  const linked=composeWebsite(saved,brief(saved,'Use the project detail pages.',saved.site.homeId))
  assert(linked.outcomes.some(o=>o.feature==='return'&&o.status==='needs-input'))
  assert.equal(linked.routes.length,included.routes.length)
})

test('W02 respects typography and verifies the requested contact destination and position',()=>{
  const d=roughOutline()
  d.nodes.name.style={font:'sans',bold:false,fontSize:42}
  d.nodes.mail={id:'mail',kind:'link',state:'included',text:'Email me',layout:{},children:[],link:{kind:'email',address:'public@example.invalid'}}
  d.nodes.intro.children.unshift('mail')
  const request='Build an editorial portfolio. Keep the current typography exactly. Add an email link at the end of the page.'
  const early=composeWebsite(d,brief(d,request))
  assert.deepEqual(early.document.nodes.name.style,d.nodes.name.style)
  assert.equal(early.complete,false)
  assert(early.outcomes.some(o=>o.feature==='contact'&&o.status==='needs-input'))
  d.nodes.intro.children.shift()
  d.nodes.projects.children.push('mail')
  d.nodes.projects.layout.order!.push('mail')
  const last=composeWebsite(d,brief(d,request))
  assert(last.complete,JSON.stringify(last.outcomes))
  assert(last.outcomes.some(o=>o.feature==='contact'&&o.status==='ready'&&o.targetId==='mail'))
  const different=composeWebsite(d,brief(d,request+' Use private@example.invalid.'))
  assert(!different.complete)
  assert(!JSON.stringify(different).includes('private@example.invalid'))
})

test('W02 a linked detail containing a hidden summary and no image is still missing content',()=>{
  const d=roughOutline()
  const original=composeWebsite(d,brief(d,cases[0]))
  const saved=materializeCandidate(d,original.changes)
  for(const op of original.changes){
    if(op.kind==='addNode'&&op.node.kind==='project')saved.nodes[op.node.id].hideBody=true
  }
  const r=composeWebsite(saved,brief(saved,'Give each project a page I can share.',saved.site.homeId))
  assert(!r.complete)
  assert.equal(r.outcomes.filter(o=>o.feature==='detail'&&o.status==='needs-input').length,3)
  assert.equal(r.routes.length,4)
})
