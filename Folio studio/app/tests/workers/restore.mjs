import assert from 'node:assert/strict'
import sharp from 'sharp'
import {createHash} from 'node:crypto'
import {client} from './client.mjs'

const a=await client('A'),b=await client('B')
const {projectId}=await b('POST','/projects',{title:'Restore fixture',mutationId:'a555a555-5555-4555-b555-252525252525'})
const p='/projects/'+projectId,r=p+'/revisions',cp=p+'/checkpoints',restore=p+'/restore'
const head=()=>b('GET',p),history=()=>b('GET',r)
const post=(path,req,status)=>b('POST',path,req,status)
const uuid=()=>crypto.randomUUID()
const save=(baseRevisionId,document)=>b('PUT',r,{mutationId:uuid(),baseRevisionId,document})

const image=await sharp({create:{width:87,height:51,channels:3,background:'teal'}}).png().toBuffer()
const pending=await post('/assets',{type:'image/png',purpose:'display',extension:'png',mutationId:uuid(),
 bytes:image.length,digest:createHash('sha256').update(image).digest('hex')})
const path='/assets/'+pending.assetId
if(!pending.asset)await b('PUT',path+'/parts/0',image)
const {assetId,asset}=await post(path+'/complete',{mutationId:uuid()})
const before=await head()
const row=(id,kind,children,extra={})=>({id,kind,children,state:'included',layout:{},...extra})
const previous={
 version:2,site:{title:'Restore fixture',homeId:'home',pageIds:['home','work'],navigation:['home','work'],theme:{font:'serif'}},
 pages:{home:{id:'home',slug:'home',name:'Home',state:'included',sections:['intro']},
 work:{id:'work',slug:'work',name:'Work',state:'included',sections:['gallery']}},
 nodes:{intro:row('intro','section',['first']),first:row('first','project',[],{recordId:'project'}),
 gallery:row('gallery','section',['second']),second:row('second','project',[],{recordId:'project'})},
 records:{project:{id:'project',kind:'project',title:'First edition',body:'Yesterday',state:'included'}},
 assets:{},private:{first:{notes:'Private yesterday'}}
}
const yesterday=await save(before.revisionId,previous)
const checkpoint={mutationId:uuid(),name:'Previous day',revisionId:yesterday.revisionId}
const pin=await post(cp,checkpoint)
assert.deepEqual(await post(cp,checkpoint),pin)
await post(cp,{...checkpoint,name:'Changed'},409)
await a('POST',cp,checkpoint,404)
const edited=structuredClone(previous)
edited.site.theme.font='sans'
edited.records.project.title='New edition'
edited.nodes.gallery.children.push('photo')
edited.nodes.photo=row('photo','image',[],{assetId,alt:'Teal'})
edited.assets[assetId]=asset
edited.private.first.notes='Private today'
const today=await save(yesterday.revisionId,edited)
const start=await history()
const proposed={mutationId:uuid(),targetRevisionId:yesterday.revisionId,baseRevisionId:today.revisionId,pageId:'home',preview:true}
const draft=await post(restore,proposed)
assert.deepEqual(await history(),start)
assert.notEqual(draft.document.nodes.first.recordId,'project')
assert.equal(draft.document.records[draft.document.nodes.first.recordId].title,'First edition')
assert.equal(draft.document.records.project.title,'New edition')
assert.deepEqual(draft.document.nodes.photo,edited.nodes.photo)
assert.deepEqual(draft.document.nodes.second,edited.nodes.second)
assert.equal(draft.document.private.first.notes,'Private yesterday')
assert.equal(draft.document.site.theme.font,'sans')
assert.equal(draft.document.nodes.first.style.font,'serif')
assert.deepEqual(draft.comparison.pages,['home'])
assert(draft.changes.length>=2)
await a('POST',restore,proposed,404)
const apply={...proposed,preview:false,previewDigest:draft.previewDigest}
await post(restore,{...apply,previewDigest:'0'.repeat(64)},409)
const [first,second]=await Promise.all([post(restore,apply),post(restore,apply)])
assert.deepEqual(first,second)
assert.deepEqual((await head()).document,draft.document)
await post(restore,{...apply,mutationId:uuid()},409)
await post(restore,{...apply,pageId:'work'},409)
const finish=await history()
assert.equal(finish.revisions.length,start.revisions.length+1)
assert.equal(finish.checkpoints.length,start.checkpoints.length+1)
assert(finish.checkpoints.some(c=>c.automatic&&c.revisionId===today.revisionId))
assert.equal((await b('GET',r+'/'+today.revisionId)).document.private.first.notes,'Private today')
assert((await b('GET',path)).length>0)
const full={...proposed,mutationId:uuid(),baseRevisionId:first.revisionId,targetRevisionId:today.revisionId}
delete full.pageId
const preview=await post(restore,full)
await post(restore,{...full,preview:false,previewDigest:preview.previewDigest})
assert.deepEqual((await head()).document,edited)
assert.deepEqual(await post(restore,apply),first)
console.log('Named and automatic checkpoints, preview, race, replay, page and full restore, stale base, linked record, media and access passed')
