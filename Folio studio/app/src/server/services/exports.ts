import {createHash} from 'node:crypto'
import {posix} from 'node:path'
import {z} from 'zod'
import {ApiError} from '../http'
import {staticFiles} from '../../renderer/server'
import {exportDisplay} from '../storage/assets'
import {
 exportKey,exportObject,exportRow,expireExports,failReadyExport,finishExport,removeExportBody,
 reserveExport,setExportProgress,setExportStatus,type ExportRow
} from '../storage/exports'
import {storeZip,verifyStoredZip,type ZipInput} from '../storage/zip'
import {getReview} from './reviews'
import {checkActive,type Bindings,type Session} from './session'

const input=z.strictObject({
 type:z.literal('website'),
 revisionId:z.uuid(),
 reviewId:z.uuid(),
 mutationId:z.uuid()
})
const missing=()=>new ApiError(404,'missing','Open an available export.')
const stale=()=>new ApiError(409,'review-stale','Review the latest saved version.')
const busy=()=>new ApiError(429,'busy','Wait for another export to finish.')
const notReady=()=>new ApiError(409,'review-incomplete','Confirm desktop and phone checks in Review before downloading.')
const draining=()=>new ApiError(409,'export-preparing','Prepare the website ZIP first.')

export type ExportJob={
 id:string,kind:string,filename:string,status:ExportRow['status'],
 revisionId:string,reviewId:string,createdAt:number,expiresAt:number,preparedAt:number|null,
 progress:{completed:number,total:number},download:string|null
}

function archiveName(title:string){
 const base=title.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48).replace(/-+$/g,'')
 return (base||'website')+'.zip'
}

function jobView(row:ExportRow,projectId:string):ExportJob{
 const total=row.files_total
 const completed=row.status==='ready'?total:Math.min(row.files_done,total)
 return {
  id:row.id,kind:row.kind,filename:row.filename,status:row.status,
  revisionId:row.revision_id,reviewId:row.review_id,
  createdAt:row.created_at,expiresAt:row.expires_at,preparedAt:row.prepared_at,
  progress:{completed,total},
  download:row.status==='ready'?'/api/projects/'+projectId+'/exports/'+row.id+'?download=1':null
 }
}

function reused(row:ExportRow,request:z.infer<typeof input>,projectId:string){
 if(row.revision_id!==request.revisionId||row.review_id!==request.reviewId||row.kind!==request.type)
  throw new ApiError(409,'replay','Use a fresh mutation ID for a different export.')
 return jobView(row,projectId)
}

export async function startExport(b:Bindings,s:Session,projectId:string,data:unknown){
 const parsed=input.safeParse(data)
 if(!parsed.success)throw new ApiError(422,'export-input','Choose a reviewed website to download.')
 const request=parsed.data
 await expireExports(b,s)
 const prior=await exportRow(b.DB,s,projectId,request.mutationId,true)
 if(prior)return {job:reused(prior,request,projectId),created:false}
 const review=await getReview(b,s,projectId,request.reviewId)
 if(review.revisionId!==request.revisionId)throw stale()
 if(!review.ready)throw notReady()
 const id=crypto.randomUUID(),filename=archiveName(review.document.site.title)
 const total=review.routes.length+2+review.media.length
 const created=await reserveExport(b.DB,s,projectId,request.reviewId,id,request.mutationId,request.type,filename,total)
 if(!created){
  const raced=await exportRow(b.DB,s,projectId,request.mutationId,true)
  if(raced)return {job:reused(raced,request,projectId),created:false}
  const latest=await getReview(b,s,projectId,request.reviewId)
  if(latest.revisionId!==request.revisionId||latest.digest!==review.digest)throw stale()
  if(!latest.ready)throw notReady()
  throw busy()
 }
 const row=await exportRow(b.DB,s,projectId,id)
 if(!row)throw new ApiError(503,'unavailable','Try again shortly.')
 await checkActive(b.DB,s)
 return {job:jobView(row,projectId),created:true}
}

export async function getExport(b:Bindings,s:Session,projectId:string,id:string){
 await expireExports(b,s)
 let row=await exportRow(b.DB,s,projectId,id)
 if(!row)throw missing()
 if(row.status==='preparing'&&row.created_at<=Date.now()-120000){
  const changed=await setExportStatus(b.DB,s,projectId,id,'failed')
  if(changed.meta.changes)await removeExportBody(b,s,projectId,id).catch(()=>{})
  row=await exportRow(b.DB,s,projectId,id)
  if(!row)throw missing()
 }
 await checkActive(b.DB,s)
 return jobView(row,projectId)
}

export async function cancelExport(b:Bindings,s:Session,projectId:string,id:string){
 await expireExports(b,s)
 let row=await exportRow(b.DB,s,projectId,id)
 if(!row)throw missing()
 await checkActive(b.DB,s)
 if(row.status==='cancelled')return jobView(row,projectId)
 if(row.status!=='preparing')
  throw new ApiError(409,'export-not-preparing','This export is no longer preparing.')
 const changed=await setExportStatus(b.DB,s,projectId,id,'cancelled')
 row=await exportRow(b.DB,s,projectId,id)
 if(!row)throw missing()
 if(changed.meta.changes||row.status==='cancelled'){
  await removeExportBody(b,s,projectId,id).catch(()=>{})
  return jobView(row,projectId)
 }
 throw new ApiError(409,'export-not-preparing','This export is no longer preparing.')
}

export async function downloadExport(b:Bindings,s:Session,projectId:string,id:string){
 await expireExports(b,s)
 const row=await exportRow(b.DB,s,projectId,id)
 if(!row)throw missing()
 await checkActive(b.DB,s)
 if(row.status==='preparing')throw draining()
 if(row.status==='cancelled')throw new ApiError(409,'export-cancelled','Prepare a new website ZIP.')
 if(row.status==='failed')throw new ApiError(409,'export-failed','Prepare a new website ZIP.')
 if(row.status==='expired')throw new ApiError(410,'export-expired','Prepare a new website ZIP.')
 if(row.status!=='ready'||!row.body_key||!row.bytes||!row.digest)
  throw new ApiError(503,'unavailable','Try again shortly.')
 const object=await exportObject(b,row)
 if(!object||object.size!==row.bytes){
  if(object)await object.body.cancel().catch(()=>{})
  await failReadyExport(b.DB,s,projectId,id)
  await removeExportBody(b,s,projectId,id).catch(()=>{})
  throw new ApiError(409,'export-missing','Prepare the website ZIP again.')
 }
 try{await checkActive(b.DB,s)}
 catch(error){await object.body.cancel().catch(()=>{});throw error}
 const filename=row.filename.replace(/[^A-Za-z0-9._-]/g,'_')
 return new Response(object.body,{headers:{
  'Content-Type':'application/zip',
  'Content-Length':String(row.bytes),
  'Content-Disposition':'attachment; filename="'+filename+'"'
 }})
}

function digestBytes(bytes:Uint8Array){
 return createHash('sha256').update(bytes).digest('hex')
}

function archiveTarget(fromFile:string,raw:string){
 if(raw.startsWith('/')||raw.includes('\\'))throw Error('Archive reference is not relative')
 const resolved=posix.normalize(posix.join(posix.dirname(fromFile),raw))
 if(resolved==='..'||resolved.startsWith('../')||resolved.startsWith('/'))
  throw Error('Archive reference escapes the package')
 return resolved
}

function validateStaticSite(files:Map<string,string>,mediaPaths:string[]){
 const known=new Set([...files.keys(),...mediaPaths])
 if(!files.has('index.html')||!files.has('assets/site.css')||!files.has('assets/site.js'))
  throw Error('Required site file is missing')
 if(known.size!==files.size+mediaPaths.length)throw Error('Duplicate archive file')
 const ids=new Map<string,Set<string>>()
 for(const [file,html] of files){
  if(!file.endsWith('.html'))continue
  const seen=new Set<string>()
  for(const tag of html.match(/<[a-z][^>]*>/gi)??[]){
   for(const match of tag.matchAll(/\bid="([^"]*)"/gi)){
    if(seen.has(match[1]))throw Error('Duplicate HTML identifier in '+file)
    seen.add(match[1])
   }
  }
  ids.set(file,seen)
 }
 for(const [file,html] of files){
  if(!file.endsWith('.html'))continue
  for(const tag of html.match(/<[a-z][^>]*>/gi)??[]){
   for(const match of tag.matchAll(/\b(href|src)="([^"]*)"/gi)){
    const value=match[2]
    if(!value)continue
    if(/^(?:https?:|mailto:)/i.test(value))continue
    if(/^[a-z][a-z0-9+.-]*:/i.test(value)||value.startsWith('//'))
     throw Error('Unsupported link protocol in archive')
    const hashAt=value.indexOf('#')
    const raw=hashAt<0?value:value.slice(0,hashAt)
    const hash=hashAt<0?'':value.slice(hashAt+1)
    const queryAt=raw.indexOf('?')
    if(queryAt>=0)throw Error('Archive link contains a query string')
    const target=raw?archiveTarget(file,raw):file
    if(!known.has(target))throw Error('Missing internal link target: '+target)
    if(hash){
     const decoded=decodeURIComponent(hash)
     if(!ids.get(target)?.has(decoded))throw Error('Missing internal link anchor: '+target+'#'+decoded)
    }
   }
  }
 }
 for(const [file,text] of files){
  if(!file.endsWith('.css'))continue
  for(const match of text.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)){
   const value=match[2]
   if(/^(?:https?:|data:)/i.test(value))continue
   if(/^[a-z][a-z0-9+.-]*:/i.test(value)||value.startsWith('//')||value.startsWith('/'))
    throw Error('Unsupported CSS asset URL')
   if(!known.has(archiveTarget(file,value)))throw Error('Missing CSS asset: '+value)
  }
 }
}

function textZip(path:string,text:string):ZipInput{
 const bytes=new TextEncoder().encode(text)
 return {
  path,size:bytes.byteLength,expectedDigest:digestBytes(bytes),
  open:async()=>new ReadableStream<Uint8Array>({start(controller){controller.enqueue(bytes);controller.close()}})
 }
}

// Runs after the 202 response. Every failure removes staged bytes and records a
// failed job unless the creator cancelled or lost access while it was running.
export async function packageExport(b:Bindings,s:Session,projectId:string,id:string){
 const key=exportKey(s,projectId,id)
 try{
  const row=await exportRow(b.DB,s,projectId,id)
  if(!row||row.status!=='preparing')return
  const review=await getReview(b,s,projectId,row.review_id)
  if(review.revisionId!==row.revision_id||!review.ready)throw Error('Review changed')
  const doc=review.document
  const media=await Promise.all(review.media.map(async assetId=>{
   const descriptor=doc.assets[assetId]
   if(!descriptor||descriptor.purpose!=='display')throw Error('Missing public image')
   const file=await exportDisplay(b,s,assetId,descriptor)
   return {assetId,path:'assets/'+assetId.toLowerCase()+'.webp',...file}
  }))
  const files=staticFiles(doc,review.routes,new Map(media.map(item=>[item.assetId,item.path])))
  const mediaPaths=media.map(item=>item.path)
  validateStaticSite(files,mediaPaths)
  const pagePaths=review.routes.map(route=>route.file)
  if(new Set(pagePaths).size!==pagePaths.length||files.size!==pagePaths.length+2)
   throw Error('Unexpected static file set')
  const entries:ZipInput[]=[
   ...pagePaths.map(path=>{
    const html=files.get(path)
    if(typeof html!=='string')throw Error('Missing page file')
    return textZip(path,html)
   }),
   textZip('assets/site.css',files.get('assets/site.css')!),
   textZip('assets/site.js',files.get('assets/site.js')!),
   ...media.map(item=>({path:item.path,size:item.bytes,expectedDigest:item.digest,open:item.open}))
  ]
  let completed=0
  const result=await storeZip(b.BUCKET,key,entries,async()=>{
   const current=await exportRow(b.DB,s,projectId,id)
   if(!current||current.status!=='preparing'||current.revision_id!==row.revision_id)
    throw Error('Export cancelled or stale')
   await checkActive(b.DB,s)
  },async()=>{
   completed++
   await setExportProgress(b.DB,s,projectId,id,entries.length,completed)
  })
  await verifyStoredZip(b.BUCKET,key,result.bytes,result.digest)
  const saved=await finishExport(b.DB,s,projectId,id,key,result.digest,result.bytes)
  if(!saved.meta.changes)throw Error('Export changed before completion')
 }catch{
  const current=await exportRow(b.DB,s,projectId,id).catch(()=>null)
  if(current?.status==='ready')return
  await removeExportBody(b,s,projectId,id).catch(()=>{})
  await setExportStatus(b.DB,s,projectId,id,'failed').catch(()=>{})
 }
}
