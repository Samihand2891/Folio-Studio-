import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {client} from './client.mjs'

const a=await client('A'),b=await client('B')
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const reserve=(bytes,type='image/png',purpose='display')=>({
 mutationId:crypto.randomUUID(),type,purpose,extension:type.slice(6),bytes:bytes.length,digest:sha(bytes)
})
const upload=async(bytes,type,purpose='display',status=200)=>{
 const start=await b('POST','/assets',reserve(bytes,type,purpose))
 const path='/assets/'+start.assetId
 for(let offset=0;offset<bytes.length;offset+=start.partSize){
  await b('PUT',path+'/parts/'+offset/start.partSize,bytes.subarray(offset,offset+start.partSize))
 }
 return b('POST',path+'/complete',{mutationId:crypto.randomUUID()},status)
}

const tagged=await sharp({create:{width:38,height:23,channels:3,background:'coral'}})
 .jpeg().withMetadata({orientation:6}).withExif({IFD0:{Artist:'PRIVATE_FIXTURE'}}).toBuffer()
assert(tagged.includes('PRIVATE_FIXTURE'))
const jpeg=await upload(tagged,'image/jpeg')
assert.equal(jpeg.asset.width,23)
assert.equal(jpeg.asset.height,38)
const clean=Buffer.from(await b('GET','/assets/'+jpeg.assetId))
assert(!clean.includes('PRIVATE_FIXTURE'))
const metadata=await sharp(clean).metadata()
assert.equal(metadata.exif,undefined)
assert.equal(metadata.format,'webp')
assert.equal(metadata.width,23)
assert.equal(metadata.height,38)
assert.deepEqual(Buffer.from(await b('GET','/assets/'+jpeg.assetId+'?source=1')),tagged)
console.log('Oriented derivative excludes metadata. Source retained.')

const webp=await upload(clean,'image/webp')
assert.equal(webp.asset.digest,sha(clean))
const alternate=await upload(clean,'image/webp','reference')
assert.notEqual(alternate.assetId,webp.assetId)
await b('GET','/assets/'+alternate.assetId,undefined,404)
assert.equal(sha(await b('GET','/assets/'+alternate.assetId+'?source=1')),sha(clean))
const invalid=Buffer.from('This is not an image')
await upload(invalid,'image/png','display',422)
const malformed=Buffer.concat([Buffer.from([255,216,255]),invalid])
await upload(malformed,'image/jpeg','display',422)
await b('POST','/assets',{...reserve(invalid),extension:'jpg'},422)
await b('POST','/assets',{...reserve(invalid),bytes:10485761},413)
const bigHeader=await sharp({create:{width:4600,height:4400,channels:3,background:'coral'}}).png().toBuffer()
await upload(bigHeader,'image/png','display',413)
console.log('Static WebP, reference-only isolation, malformed type, oversize and pixel limits passed')

const {projectId}=await b('POST','/projects',{title:'Media fixture',mutationId:'a888a888-8888-4888-b888-888888888888'})
const p='/projects/'+projectId
const {revisionId,document}=await b('GET',p)
const draft=(assetId,asset)=>({
 mutationId:crypto.randomUUID(),baseRevisionId:revisionId,
 document:{
  ...document,assets:{[assetId]:asset},
  pages:{[document.site.homeId]:{...document.pages[document.site.homeId],sections:['intro']}},
  nodes:{
   intro:{id:'intro',kind:'section',state:'included',layout:{},children:['photo']},
   photo:{id:'photo',kind:'image',state:'included',layout:{},children:[],assetId,alt:'A colored square'}
  }
 }
})
await b('PUT',p+'/revisions',draft(alternate.assetId,alternate.asset),422)
await b('PUT',p+'/revisions',draft(alternate.assetId,{...alternate.asset,purpose:'display'}),422)

const png=await sharp({create:{width:1024,height:512,channels:3,background:'coral'}}).png({compressionLevel:0})
 .withExif({IFD0:{Artist:crypto.randomUUID()}}).toBuffer()
const req=reserve(png)
const [first,second]=await Promise.all([b('POST','/assets',req),b('POST','/assets',req)])
assert.deepEqual(first,second)
const {assetId,partSize}=first,path='/assets/'+assetId
assert(png.length>partSize&&png.length<2*partSize)
await b('POST','/assets',{...req,purpose:'reference'},409)
await a('PUT',path+'/parts/0',png.subarray(0,partSize),404)
await b('PUT',path+'/parts/0',png.subarray(0,10),422)
await b('PUT',path+'/parts/0',png,413)
await b('PUT',path+'/parts/0',png.subarray(0,partSize))
await b('PUT',path+'/parts/0',png.subarray(0,partSize))
await b('PUT',path+'/parts/0',Buffer.alloc(partSize),409)
await b('POST',path+'/complete',{mutationId:crypto.randomUUID()},409)
await b('GET',path,undefined,404)
await b('PUT',p+'/revisions',draft(assetId,{purpose:req.purpose,type:req.type,width:1024,height:512,bytes:req.bytes,digest:req.digest}),422)
const resume=await b('POST','/assets',req)
assert.equal(resume.assetId,assetId)
assert.deepEqual(resume.received,[0])
await b('PUT',path+'/parts/1',png.subarray(partSize))
const completion={mutationId:crypto.randomUUID()}
await a('POST',path+'/complete',completion,404)
const [done,again]=await Promise.all([b('POST',path+'/complete',completion),b('POST',path+'/complete',completion)])
assert.deepEqual(done,again)
assert.equal(done.asset.digest,sha(png))
const reused=await b('POST','/assets',reserve(png))
assert.equal(reused.assetId,assetId)
assert.deepEqual(reused.asset,done.asset)
await a('GET',path,undefined,404)
await a('GET',path+'?source=1',undefined,404)
const fresh=await b('PUT',p+'/revisions',draft(assetId,done.asset))
assert.equal((await b('GET',p)).document.assets[assetId].digest,sha(png))
await b('PUT',p+'/revisions',{...draft(assetId,{...done.asset,width:1}),baseRevisionId:fresh.revisionId},422)
await a('POST','/projects',{title:'Media fixture',mutationId:crypto.randomUUID(),document:draft(assetId,done.asset).document},422)
assert.equal((await b('GET',p)).revisionId,fresh.revisionId)
console.log('Two-part interruption, replay, concurrent completion, deduplication, attachment and ownership passed')

const changed=reserve(clean,'image/webp')
changed.digest=sha(crypto.randomUUID())
const pending=await b('POST','/assets',changed)
const changedPath='/assets/'+pending.assetId
await b('PUT',changedPath+'/parts/0',clean)
await b('POST',changedPath+'/complete',{mutationId:crypto.randomUUID()},422)
await b('POST','/assets',changed,409)
assert.notEqual((await b('POST','/assets',{...changed,mutationId:crypto.randomUUID()})).assetId,pending.assetId)
console.log('Invalid digest releases the reservation for a fresh attempt')
