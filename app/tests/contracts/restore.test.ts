import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blank,parse,restorePage,type Design} from '../../src/document'

const make=(doc:Design,slug:string)=>{
 const home=doc.site.homeId
 doc.site.pageIds.push('work')
 doc.pages.work={id:'work',name:'Work',state:'included',slug,sections:['projects']}
 doc.nodes.projects={id:'projects',kind:'section',layout:{},children:['contact'],state:'included'}
 doc.nodes.contact={id:'contact',kind:'link',layout:{},children:[],state:'included',link:{kind:'page',pageId:home}}
 return parse(doc)
}

test('deleted page returns outside navigation and requires a free address',()=>{
 const current=blank('Visible')
 const past=make(structuredClone(current),'photos')
 current.site.pageIds.push('photos')
 current.pages.photos={id:'photos',name:'Photos',state:'included',slug:'photos',sections:[]}
 assert.throws(()=>restorePage(current,past,'work'),/slug/)
 const result=parse(restorePage(current,past,'work','work').document)
 assert.equal(result.pages.work.state,'draft')
 assert(!result.site.navigation.includes('work'))
 assert.equal(result.pages.photos.slug,'photos')
 assert(!current.pages.work)
})

test('restoring a moved section keeps both placements, links and notes distinct',()=>{
 const current=blank('Visible')
 const past=make(structuredClone(current),'work')
 const home=current.site.homeId
 past.private.contact={notes:'Previous'}
 past.nodes.contact.link={kind:'page',pageId:'work',sectionId:'projects'}
 current.pages[home].sections=['projects']
 current.nodes=structuredClone(past.nodes)
 current.nodes.contact.link={kind:'page',pageId:home,sectionId:'projects'}
 current.private.contact={notes:'Current'}
 const restored=parse(restorePage(current,past,'work').document)
 const section=restored.pages.work.sections[0]
 const link=restored.nodes[section].children[0]
 assert.notEqual(section,'projects')
 assert.deepEqual(restored.nodes[link].link,{kind:'page',pageId:'work',sectionId:section})
 assert.equal(restored.private[link].notes,'Previous')
 assert.equal(restored.private.contact.notes,'Current')
 assert.deepEqual(restored.nodes.contact,current.nodes.contact)
})

test('a missing incoming destination becomes an editable unresolved link',()=>{
 const past=blank('Visible')
 const current=make(structuredClone(past),'work')
 const home=current.site.homeId
 current.pages[home].sections=['intro']
 current.nodes.intro={id:'intro',kind:'section',layout:{},children:[],state:'included'}
 current.nodes.contact.link={kind:'page',pageId:home,sectionId:'intro'}
 const restored=restorePage(current,past,home)
 assert.equal(parse(restored.document).nodes.contact.link?.kind,'unresolved')
 assert.match(restored.changes.join(' '),/Repair/)
})
