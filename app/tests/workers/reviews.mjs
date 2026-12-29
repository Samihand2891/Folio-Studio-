import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {client} from './client.mjs'
const a=await client('A'), b=await client('B')
const {projectId}=await a('POST','/projects',{title:'Review fixture',mutationId:'05286344-b4ba-4928-8757-fb6d64219e88'})
const p='/projects/'+projectId
const {revisionId,document:d}=await a('GET',p)
const image=await sharp({create:{width:96,height:64,channels:3,background:'#8c91d6'}}).png().toBuffer()
const {assetId,asset:existing}=await a('POST','/assets',{
 mutationId:crypto.randomUUID(),purpose:'display',type:'image/png',extension:'png',bytes:image.length,
 digest:createHash('sha256').update(image).digest('hex')
})
let asset=existing
if(!asset){
 await a('PUT','/assets/'+assetId+'/parts/0',image)
 ;({asset}=await a('POST','/assets/'+assetId+'/complete',{mutationId:crypto.randomUUID()}))
}
d.assets={[assetId]:asset}
const home=d.site.homeId
d.site.pageIds=[home,'work','draft']
d.site.navigation=d.site.pageIds
d.pages[home].sections=['intro']
d.pages.work={id:'work',name:'Work',slug:'work',state:'included',sections:[]}
d.pages.draft={id:'draft',name:'DRAFT_REVIEW_MARKER',slug:'draft-only',state:'draft',sections:[]}
d.nodes={
 intro:{id:'intro',kind:'section',state:'included',children:['button','sample','portrait'],layout:{}},
 button:{id:'button',kind:'link',state:'included',children:[],layout:{},text:'See work',link:{kind:'page',pageId:'work'}},
 portrait:{id:'portrait',kind:'image',assetId,state:'included',children:[],layout:{}},
 sample:{id:'sample',kind:'heading',state:'sample',children:[],layout:{},text:'SAMPLE_REVIEW_MARKER'}
}
d.private={[home]:{notes:'PRIVATE_REVIEW_MARKER'}}
const save=(baseRevisionId)=>a('PUT',p+'/revisions',{baseRevisionId,mutationId:crypto.randomUUID(),document:d})
const {revisionId:head}=await save(revisionId)
const create={revisionId:head,mutationId:crypto.randomUUID()}
const review=await a('POST',p+'/reviews',create)
assert.deepEqual((await a('POST',p+'/reviews',create)).reviewId,review.reviewId)
assert.deepEqual(review.routes.map(r=>r.file),['index.html','work/index.html'])
assert(!JSON.stringify(review).includes('_REVIEW_MARKER'))
assert.deepEqual(review.media,[assetId])
assert(review.issues.some(i=>i.severity==='warning'&&i.nodeId==='portrait'))
const route=p+'/reviews/'+review.reviewId
await b('GET',route,undefined,404)
await b('POST',route+'/checks',{digest:review.digest,device:'phone',status:'pass'},404)
const check=(device,status)=>a('POST',route+'/checks',{device,status,digest:review.digest})
assert.equal((await check('desktop','pass')).ready,false)
assert.equal((await check('phone','fail')).ready,false)
assert.equal((await check('phone','pass')).ready,true)
d.nodes.button.link.pageId='draft'
const {revisionId:newHead}=await save(head)
await a('GET',route,undefined,409)
const broken=await a('POST',p+'/reviews',{revisionId:newHead,mutationId:crypto.randomUUID()})
assert.equal(broken.issues.find(i=>i.code==='link-missing').nodeId,'button')
const brokenCheck=p+'/reviews/'+broken.reviewId+'/checks'
await a('POST',brokenCheck,{digest:broken.digest,device:'desktop',status:'pass'})
assert.equal((await a('POST',brokenCheck,{digest:broken.digest,device:'phone',status:'pass'})).ready,false)
console.log('Review projection, replay, account isolation, check outcomes, stale review, broken links passed')
