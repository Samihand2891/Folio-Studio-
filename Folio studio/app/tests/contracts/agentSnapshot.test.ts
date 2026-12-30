import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parse,type Design} from '../../src/document/schema'
import {projectAgentSnapshot,agentSnapshotSchema,AgentSnapshotError,type AgentSnapshotGrant} from '../../src/document/agentSnapshot'
function fixture():Design {
 return parse({version:2,site:{title:'PRIVATE SITE TITLE',homeId:'home',pageIds:['home','work','draft'],navigation:['home','work'],navigationLabels:{work:'PRIVATE MENU'},theme:{}},
 pages:{home:{id:'home',name:'Home',slug:'home',state:'included',sections:['intro']},work:{id:'work',name:'PRIVATE WORK',slug:'work',state:'included',sections:['work-section']},draft:{id:'draft',name:'PRIVATE DRAFT PAGE',slug:'draft',state:'draft',sections:[]}},
 nodes:{intro:{id:'intro',kind:'section',state:'included',children:['home-card','email','inline','sample','hidden'],layout:{order:['home-card','email','inline','sample','hidden']},locked:true,layerName:'PRIVATE LAYER'},
 'home-card':{id:'home-card',kind:'project',recordId:'shared-record',state:'included',children:[],layout:{},hideBody:true,alt:'Shared image',caption:'Approved caption'},
 email:{id:'email',kind:'link',text:'Contact',state:'included',children:[],layout:{},link:{kind:'email',address:'private@example.test'}},
 inline:{id:'inline',kind:'text',text:'Shared text',state:'included',children:[],layout:{},marks:[{kind:'link',from:0,to:6,link:{kind:'page',pageId:'work',sectionId:'work-section'}}]},
 sample:{id:'sample',kind:'text',text:'PRIVATE SAMPLE',state:'sample',children:[],layout:{}},
 hidden:{id:'hidden',kind:'text',text:'PRIVATE HIDDEN',state:'included',children:[],layout:{hidden:true}},
 'work-section':{id:'work-section',kind:'section',state:'included',children:['work-card'],layout:{}},
 'work-card':{id:'work-card',kind:'project',recordId:'shared-record',state:'included',children:[],layout:{}}},
 records:{'shared-record':{id:'shared-record',kind:'project',state:'included',title:'Transit',body:'PRIVATE LINKED BODY',assetId:'private-asset-key'}},
 assets:{'private-asset-key':{purpose:'display',type:'image/png',bytes:24,width:200,height:100,digest:'a'.repeat(64)}},
 private:{intro:{notes:'PRIVATE NOTE',instructions:'PRIVATE INSTRUCTION',links:['https://private.test/key']}}})
}
function grant():AgentSnapshotGrant{return {revisionId:'head-1',pages:[{pageId:'home',fields:['title','text','body','media','layout','style'],placementIds:['intro','home-card','email','inline','sample','hidden']}],protectedIds:['intro']}}
const read=(doc=fixture(),g=grant(),pageId?:string)=>projectAgentSnapshot(doc,g,{revisionId:'head-1',...(pageId?{pageId}:{})},'head-1')
test('agent projection filters linked fields per placement and excludes private metadata and raw assets',()=>{
 const source=fixture(),before=JSON.stringify(source),snapshot=read(source),serialized=JSON.stringify(snapshot)
 assert.ok(agentSnapshotSchema.safeParse(snapshot).success)
 assert.equal(JSON.stringify(source),before)
 assert.equal(snapshot.pages.length,1)
 assert.deepEqual(snapshot.omitted,{pages:2,placements:4})
 assert.equal(snapshot.pages[0].nodes.find(n=>n.id==='home-card')?.body,undefined)
 assert.deepEqual(snapshot.pages[0].nodes.find(n=>n.id==='home-card')?.media,{alias:'image-1',width:200,height:100})
 assert.equal(snapshot.pages[0].nodes.find(n=>n.id==='home-card')?.locked,true)
 assert.equal(snapshot.pages[0].nodes.find(n=>n.id==='home-card')?.protected,true)
 assert.equal(serialized.includes('PRIVATE'),false)
 for(const marker of ['shared-record','private-asset-key','private@example.test','digest','navigationLabels','layerName','work-section','"sample"','"hidden"'])assert.equal(serialized.includes(marker),false,marker)
 assert.deepEqual(snapshot.pages[0].nodes.find(n=>n.id==='email')?.link,{kind:'email'})
 assert.deepEqual(snapshot.pages[0].nodes.find(n=>n.id==='inline')?.marks?.[0],{kind:'link',from:0,to:6,link:{kind:'page'}})
})
test('shared visible body remains local to its placement and page narrowing cannot leak it',()=>{
 const g=grant();g.pages.push({pageId:'work',fields:['title','body'],placementIds:['work-section','work-card']})
 const full=read(fixture(),g)
 assert.equal(full.pages[1].nodes.find(n=>n.id==='work-card')?.body,'PRIVATE LINKED BODY')
 assert.equal(full.pages[0].nodes.find(n=>n.id==='home-card')?.body,undefined)
 assert.equal(JSON.stringify(read(fixture(),g,'home')).includes('PRIVATE LINKED BODY'),false)
})
test('per-placement field restrictions intersect grants and ancestors carry protection',()=>{
 const g=grant();g.pages[0].placementIds=['home-card'];g.pages[0].placementFields=[{nodeId:'home-card',fields:['body']}]
 const snapshot=read(fixture(),g),node=snapshot.pages[0].nodes[0]
 assert.deepEqual(snapshot.pages[0].roots,['home-card'])
 assert.equal(node.locked,true);assert.equal(node.protected,true)
 assert.equal(node.title,undefined);assert.equal(node.media,undefined);assert.equal(node.body,undefined)
 assert.equal(JSON.stringify(snapshot).includes('intro'),false)
})
test('destinations require disclosure permission and a shared target in the narrowed response',()=>{
 const g=grant();g.pages[0].fields.push('destinations')
 let snapshot=read(fixture(),g)
 assert.deepEqual(snapshot.pages[0].nodes.find(n=>n.id==='email')?.link,{kind:'email',address:'private@example.test'})
 assert.deepEqual(snapshot.pages[0].nodes.find(n=>n.id==='inline')?.marks?.[0],{kind:'link',from:0,to:6,link:{kind:'page'}})
 g.pages.push({pageId:'work',fields:[],placementIds:['work-section']})
 snapshot=read(fixture(),g)
 assert.deepEqual(snapshot.pages[0].nodes.find(n=>n.id==='inline')?.marks?.[0],{kind:'link',from:0,to:6,link:{kind:'page',pageId:'work',sectionId:'work-section'}})
})
test('strict revision and selection validation reject expansion without exposing omitted identifiers',()=>{
 const doc=fixture(),g=grant()
 const fails=(fn:()=>unknown,code:string)=>assert.throws(fn,(error:unknown)=>error instanceof AgentSnapshotError&&error.code===code&&!error.message.includes('PRIVATE'))
 fails(()=>projectAgentSnapshot(doc,g,{revisionId:'head-2'},'head-1'),'stale_revision')
 fails(()=>projectAgentSnapshot(doc,g,{revisionId:'head-1'},'head-2'),'stale_revision')
 fails(()=>read(doc,g,'work'),'not_found')
 fails(()=>read(doc,{...g,pages:[{...g.pages[0],pageId:'draft'}]}),'not_found')
 fails(()=>read(doc,{...g,pages:[{...g.pages[0],placementIds:['work-card']}]}),'invalid_selection')
 fails(()=>read(doc,{...g,extra:'forbidden'} as AgentSnapshotGrant),'invalid_selection')
 assert.equal(agentSnapshotSchema.safeParse({...read(),private:{notes:'forbidden'}}).success,false)
})
test('large output fails completely and a narrow page succeeds',()=>{
 const doc=fixture();doc.nodes.inline.text='x'.repeat(70000);delete doc.nodes.inline.marks
 assert.throws(()=>read(doc),(error:unknown)=>error instanceof AgentSnapshotError&&error.code==='too_large')
 const g=grant();g.pages.push({pageId:'work',fields:['title'],placementIds:['work-section','work-card']})
 assert.equal(read(doc,g,'work').pages.length,1)
})
test('hidden and sample ancestors and unpublished records exclude entire selected subtrees',()=>{
 const doc=fixture(),g=grant()
 doc.nodes.hidden.kind='group';delete doc.nodes.hidden.text
 doc.nodes.hidden.children=['hidden-child']
 doc.nodes['hidden-child']={id:'hidden-child',kind:'text',state:'included',text:'PRIVATE DESCENDANT',children:[],layout:{}}
 g.pages[0].placementIds.push('hidden-child')
 assert.equal(JSON.stringify(read(doc,g)).includes('hidden-child'),false)
 doc.nodes.intro.state='sample'
 assert.deepEqual(read(doc,g).pages[0].nodes,[])
 doc.nodes.intro.state='included';doc.records['shared-record'].state='draft'
 assert.equal(read(doc,g).pages[0].nodes.some(n=>n.id==='home-card'),false)
})
test('unused node data and credential-bearing destinations stay private even with destination permission',()=>{
 const doc=fixture(),g=grant()
 doc.nodes['home-card'].text='PRIVATE UNUSED'
 doc.nodes.inline.link={kind:'email',address:'unused@example.test'}
 g.pages[0].fields.push('destinations')
 for(const url of ['https://user:PRIVATE@example.test/','https://example.test/?key=PRIVATE','https://example.test/#PRIVATE']){
  doc.nodes.email.link={kind:'external',url}
  const snapshot=read(parse(doc),g)
  assert.doesNotMatch(JSON.stringify(snapshot),/PRIVATE|unused@example/)
  assert.deepEqual(snapshot.pages[0].nodes.find(n=>n.id==='email')?.link,{kind:'external'})
 }
 doc.nodes.email.link={kind:'external',url:'https://example.test/contact'}
 assert.deepEqual(read(doc,g).pages[0].nodes.find(n=>n.id==='email')?.link,doc.nodes.email.link)
})
