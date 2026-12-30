import {test} from 'node:test'
import assert from 'node:assert/strict'
import {
  flowLeaves,materializeCandidate,parse,projectVisitor,refinementPlan,sectionNodes,websitePlanSchema,
  type Design
} from '../../src/document'
import {composeWebsite} from '../../src/server/services/website'
import {brief,cases,roughOutline} from '../fixtures/website'

function adopted(){
  const raw=roughOutline()
  const original=composeWebsite(raw,brief(raw,cases[0]))
  const source=materializeCandidate(raw,original.changes)
  source.nodes.intro.locked=true
  source.nodes.intro.phone={gap:14}
  source.nodes.river.layout={width:480,height:220,focalX:65}
  source.nodes.river.crop='cover'
  const group=source.nodes.projects.children.find(id=>source.nodes[id].kind==='group')!
  return {source:parse(source),group,routes:original.routes}
}

test('W04 compact follows an adopted lead through nested groups without changing header, details or records',()=>{
  const {source,group,routes}=adopted()
  const saved=structuredClone(source)
  const plan=refinementPlan(source,'projects','compact',['palette','intro'])
  const result=composeWebsite(source,websitePlanSchema.parse(plan))
  assert(result.complete,JSON.stringify(result.outcomes))
  assert.deepEqual(source,saved)
  assert.deepEqual(result.routes,routes)
  assert.deepEqual(result.affected.pageIds,[source.site.homeId])
  assert.equal(result.affected.theme,false)
  assert.deepEqual(result.affected.nodeIds.slice().sort(),['projects',group,'orchard','transit','river'].sort())
  assert(!JSON.stringify(result).includes('PRIVATE_'))
  const privateResult=materializeCandidate(source,result.changes)
  assert.deepEqual(projectVisitor(privateResult).document,result.document)
  assert.deepEqual(flowLeaves(privateResult,['projects']),flowLeaves(saved,['projects']))
  const expected=structuredClone(saved)
  for(const id of ['projects',group])Object.assign(expected.nodes[id].layout,{mode:'stack',gap:12,alignItems:'stretch'})
  for(const id of ['orchard','transit','river'])expected.nodes[id].layout.mode='columns'
  assert.deepEqual(privateResult,expected)
  for(const op of result.changes){
    assert(op.kind==='updateNode')
    assert.deepEqual(Object.keys(op.changes),['layout'])
  }
  const repeated=composeWebsite(privateResult,refinementPlan(privateResult,'projects'))
  assert(repeated.complete)
  assert.deepEqual(repeated.changes,[])
  assert.deepEqual(repeated.affected,{theme:false,pageIds:[],nodeIds:[]})
  const cards=composeWebsite(privateResult,refinementPlan(privateResult,'projects','cards'))
  assert(cards.complete)
  assert.equal(cards.document.nodes[group].layout.mode,'grid')
  assert.equal(cards.document.nodes.projects.layout.mode,'stack')
  assert.equal(cards.document.nodes.transit.layout.mode,'stack')
  assert.deepEqual(cards.routes,routes)
})

test('W04 a nested group can change independently of the lead and all linked details',()=>{
  const {source,group}=adopted()
  source.nodes.orchard.locked=true
  const proposal=composeWebsite(source,refinementPlan(source,group))
  assert(proposal.complete)
  const doc=materializeCandidate(source,proposal.changes)
  const ids=sectionNodes(source,[group])
  assert.deepEqual(proposal.affected.nodeIds.slice().sort(),ids.sort())
  for(const [id,n] of Object.entries(source.nodes))if(!ids.includes(id))assert.deepEqual(doc.nodes[id],n)
  assert.deepEqual(proposal.outcomes.map(o=>[o.targetId,o.sectionId,o.pageId]),[[group,'projects',source.site.homeId]])
})

test('W04 protected ancestors, descendants, omitted or arranged items and linked details prevent partial proposals',()=>{
  const {source,group}=adopted()
  const link=source.nodes.orchard.link
  assert(link?.kind==='page')
  const check=(doc:Design,scope:string,protectedIds:string[]=[])=>{
    const result=composeWebsite(doc,refinementPlan(doc,scope,'compact',protectedIds))
    assert(!result.complete)
    assert(result.outcomes.some(o=>o.status==='needs-input'))
    assert.deepEqual(result.changes,[])
    assert.deepEqual(result.document,projectVisitor(doc).document)
  }
  check(source,source.pages[link.pageId].sections[0])
  check(source,group,['projects'])
  check(source,'projects',['river'])
  check(source,'projects',['phone'])
  for(const props of [{locked:true},{layout:{mode:'freeform'}},{phone:{gap:8}},{state:'draft'},{layout:{hidden:true}}]){
    const doc=structuredClone(source)
    Object.assign(doc.nodes.river,props)
    check(parse(doc),'projects')
  }
  source.nodes.projects.phone={gap:30}
  check(source,group)
})

test('W04 rejects whole-site, page, leaf, foreign, altered map and wider brief requests',()=>{
  const {source}=adopted()
  const plan=refinementPlan(source,'projects')
  const reject={status:422,code:'candidate-map'}
  for(const scope of ['site',source.site.homeId,'orchard','privateDraft','other']){
    assert.throws(()=>composeWebsite(source,refinementPlan(source,scope)),reject)
  }
  const routes=structuredClone(plan.routes)
  routes[1].kind='route'
  routes[1].destination='/replaced/'
  for(const patch of [{routes},{routes:plan.routes.slice(1)},{brief:'Move the header'},{action:'Add new details'},{protected:['other']}]){
    assert.throws(()=>composeWebsite(source,{...plan,...patch}),reject)
  }
  assert(!websitePlanSchema.safeParse({...plan,refinement:'rewrite'}).success)
})

test('W02 recognizes omitted features before or after an affirmative request',()=>{
  const d=roughOutline()
  for(const request of ['Make a compact project list. Leave out contact and booking.',
    'Leave out contact and booking but make a compact project list.']){
    const r=composeWebsite(d,brief(d,request))
    assert(r.complete,JSON.stringify(r.outcomes))
    assert(!r.outcomes.some(o=>o.feature==='contact'||o.feature==='service'))
    assert.equal(r.document.nodes.river.layout.mode,'columns')
  }
  const requested=composeWebsite(d,brief(d,'Leave out contact but add booking.'))
  assert(requested.outcomes.some(o=>o.feature==='service'&&o.status==='unavailable'))
})
