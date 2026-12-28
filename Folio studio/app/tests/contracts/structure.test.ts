import {test} from 'node:test'
import assert from 'node:assert/strict'
import {
 addressChanges,changeHome,duplicatePage,linkHref,moveSection,pageFile,parse,projectVisitor,removeTarget,
 removalImpact,setPageAddress,type Snapshot
} from '../../src/document'

function fixture():Snapshot {
 return {pageId:'home',doc:parse({
   version:2,site:{title:'Field notes',homeId:'home',pageIds:['home','work','blog','entry'],navigation:['home','work','blog'],theme:{}},
   pages:{
     home:{id:'home',slug:'home',name:'Home',state:'included',sections:['intro']},
     work:{id:'work',slug:'work',name:'Work',state:'included',sections:['projects']},
     blog:{id:'blog',slug:'blog',name:'Blog',state:'included',sections:['journal']},
     entry:{id:'entry',slug:'rain',name:'First rain',parentId:'blog',state:'included',sections:[]}
   },
   nodes:{
     intro:{id:'intro',kind:'section',children:['projectButton','body'],state:'included',layout:{},anchor:'projects'},
     projectButton:{id:'projectButton',kind:'link',children:[],state:'included',text:'See projects',
       layout:{},link:{kind:'page',pageId:'work',sectionId:'projects'}},
     body:{id:'body',kind:'text',children:[],state:'included',text:'Read the journal',layout:{},
       marks:[{kind:'link',from:0,to:4,link:{kind:'page',pageId:'entry'}},{kind:'bold',from:0,to:4}]},
     projects:{id:'projects',kind:'section',children:['card','jump','external'],layout:{order:['card','jump','external']},
       phone:{order:['jump','card','external']},state:'included',anchor:'projects',text:'Projects'},
     card:{id:'card',kind:'project',children:[],state:'included',layout:{},recordId:'portfolio'},
     jump:{id:'jump',kind:'link',children:[],state:'included',layout:{},text:'Top',
       link:{kind:'page',pageId:'work',sectionId:'projects'}},
     external:{id:'external',kind:'link',children:[],state:'included',layout:{},text:'Contact',
       link:{kind:'email',address:'hello+project@example.invalid'}},
     journal:{id:'journal',kind:'section',children:[],state:'included',layout:{}}
   },
   records:{portfolio:{id:'portfolio',kind:'project',title:'Sketches',body:'Samples',state:'included'}},
   assets:{},private:{projects:{notes:'Private placement'}}
 })}
}

test('section moves keep IDs and rewrite links with an explicit anchor repair',()=>{
 const start=fixture()
 assert.throws(()=>moveSection(start,'projects','home'),/different section address/)
 const moved=moveSection(start,'projects','home','recent-projects')
 assert.deepEqual(moved.doc.pages.home.sections,['intro','projects'])
 assert.deepEqual(moved.doc.pages.work.sections,[])
 assert.equal(linkHref(moved.doc,'home',moved.doc.nodes.projectButton.link),'#recent-projects')
 assert.equal(linkHref(moved.doc,'blog',moved.doc.nodes.jump.link),'../index.html#recent-projects')
 assert.equal(moved.doc.private.projects.notes,'Private placement')
 assert.equal(start.doc.nodes.projects.anchor,'projects')
})

test('a copied page starts draft and clones records, self-links, order and private notes',()=>{
 const start=fixture()
 let generated=0
 const copied=duplicatePage(start,'work',()=>`copy${++generated}`)
 const newPage=copied.doc.pages[copied.pageId]
 assert.equal(newPage.state,'draft')
 assert.ok(!copied.doc.site.navigation.includes(newPage.id))
 const [id]=newPage.sections
 const section=copied.doc.nodes[id]
 const [card,jump,external]=section.children.map(nodeId=>copied.doc.nodes[nodeId])
 assert.notEqual(card.recordId,start.doc.nodes.card.recordId)
 assert.equal(copied.doc.records[card.recordId].title,'Sketches')
 assert.deepEqual(section.phone.order,[jump.id,card.id,external.id])
 assert.deepEqual(jump.link,{kind:'page',pageId:newPage.id,sectionId:id})
 assert.equal(linkHref(copied.doc,newPage.id,external.link),'mailto:hello%2Bproject@example.invalid')
 assert.equal(copied.doc.private[id].notes,'Private placement')
 assert.ok(!projectVisitor(copied.doc).document.pages[newPage.id])
})

test('removing a branch identifies and removes inline links without dropping formatting or text',()=>{
 const start=fixture()
 assert.throws(()=>removalImpact(start.doc,{kind:'page',id:'home'}),/new Home/)
 const target={kind:'page',id:'blog'} as const
 const impact=removalImpact(start.doc,target)
 assert.deepEqual([...impact.pages],['blog','entry'])
 assert.deepEqual(impact.links.map(link=>link.nodeId),['body'])
 const removed=removeTarget(start,target)
 assert.equal(removed.doc.nodes.body.text,start.doc.nodes.body.text)
 assert.deepEqual(removed.doc.nodes.body.marks,[{kind:'bold',from:0,to:4}])
 assert.ok(!removed.doc.pages.blog&&!removed.doc.pages.entry)
 const retargeted=removeTarget(start,target,{kind:'page',pageId:'work'})
 assert.ok(retargeted.doc.nodes.body.marks.some(mark=>mark.kind==='link'&&mark.link.kind==='page'&&mark.link.pageId==='work'))
})

test('new Home and nested address changes preserve page IDs and reject cycles and collisions',()=>{
 const start=fixture()
 assert.equal(pageFile(start.doc,'entry'),'blog/rain/index.html')
 assert.throws(()=>setPageAddress(start,'blog','blog','entry'),/descendants/)
 assert.throws(()=>setPageAddress(start,'entry','work','home'),/already in use/)
 const nested=setPageAddress(start,'entry','first-rain','blog')
 const revised=changeHome(nested,'work')
 assert.equal(pageFile(revised.doc,'work'),'index.html')
 assert.equal(pageFile(revised.doc,'home'),'home/index.html')
 assert.equal(linkHref(revised.doc,'home',revised.doc.nodes.projectButton.link),'../index.html#projects')
 assert.ok(addressChanges(start.doc,revised.doc).some(route=>route.id==='entry'&&route.to==='/blog/first-rain/'))
})
