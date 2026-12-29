import {z} from 'zod'
import {documentSchema,type Design} from '../../document'
import {ApiError,digest} from '../http'
import {checkActive,type Bindings,type Session} from './session'
import {getRevision} from './revisions'
import {readImage,reserveImage,verifyAssets} from './assets'
import {boundedBytes,decode} from './images'
import {creationReceipt,insertProject} from '../storage/projects'
import * as media from '../storage/assets'
import * as storage from '../storage/imports'

const keyPattern=/^asset-[1-9][0-9]{0,3}$/
const options=z.strictObject({revisionId:z.uuid(),includePrivate:z.boolean(),segmented:z.boolean(),key:z.string().regex(keyPattern).optional()})
const manifest=z.strictObject({version:z.literal(2),kind:z.literal('folio-backup'),document:documentSchema,mutationId:z.uuid(),includePrivate:z.boolean()})
const invalid=()=>new ApiError(422,'backup','Choose an intact Folio v2 backup and its matching files.')
const missing=()=>new ApiError(404,'missing','Choose an available import.')
const expired=()=>new ApiError(409,'expired','This import has ended. Start again with the backup.')
const incomplete=()=>new ApiError(409,'incomplete','Add all missing media before restoring.')
const limit=()=>new ApiError(429,'limit','Check the five-design limit, storage and active imports.')
const privateCount=(doc:Design)=>Object.keys(doc.private).length+Object.values(doc.assets).filter(a=>a.purpose==='reference').length

function remap(doc:Design,ids:Map<string,string>){
 const get=(id:string)=>{const next=ids.get(id);if(!next)throw incomplete();return next}
 for(const n of [...Object.values(doc.nodes),...Object.values(doc.records)])if(n.assetId)n.assetId=get(n.assetId)
 for(const item of Object.values(doc.private))if(item.references)item.references=item.references.map(get)
 doc.assets=Object.fromEntries(Object.entries(doc.assets).map(([id,asset])=>[get(id),asset]))
 const result=documentSchema.safeParse(doc)
 if(!result.success)throw invalid()
 return result.data
}
function download(body:BodyInit,type:string,name:string){
 return new Response(body,{headers:{'Content-Type':type,'Content-Disposition':'attachment; filename="'+name+'"'}})
}

export async function backup(b:Bindings,s:Session,project:string,data:unknown){
 const parsed=options.safeParse(data)
 if(!parsed.success)throw invalid()
 const {revisionId,segmented,includePrivate,key}=parsed.data
 const {document:source}=await getRevision(b,s,project,revisionId)
 const omitted:string[]=[]
 if(!includePrivate&&privateCount(source)){
  source.private={}
  omitted.push('Private notes and references')
  for(const [id,a] of Object.entries(source.assets))if(a.purpose==='reference')delete source.assets[id]
 }
 const ids=new Map(Object.keys(source.assets).map((id,i)=>[id,'asset-'+(i+1)]))
 const document=remap(source,ids)
 const entries=[...ids]
 const read=async([id,k]:[string,string])=>{
  const a=document.assets[k],original=await readImage(b,s,id,true)
  if(a.type!==original.type||a.bytes!==original.bytes||a.digest!==original.digest)throw invalid()
  const bytes=await boundedBytes(original.body,a.bytes)
  if(bytes.byteLength!==a.bytes||await digest(bytes)!==a.digest)throw invalid()
  return new Uint8Array(bytes)
 }
 if(key){
  const entry=entries.find(([,k])=>k===key)
  if(!segmented||!entry)throw invalid()
  const type=document.assets[key].type
  const bytes=await read(entry)
  await checkActive(b.DB,s)
  return download(bytes,type,key+'.'+type.split('/')[1])
 }
 const envelope={version:2,kind:'folio-backup',document,segmented,missing:[],omitted,complete:!omitted.length}
 await checkActive(b.DB,s)
 if(segmented)return download(JSON.stringify({...envelope,files:{}}),'application/json','private-manifest.folio.json')
 const encoded=Object.values(document.assets).reduce((sum,a)=>sum+4*Math.ceil(a.bytes/3),0)
 if(encoded+new TextEncoder().encode(JSON.stringify(envelope)).length>96*1024*1024||entries.length>100)throw new ApiError(413,'segmented','Use a manifest with separate media files.')
 // Keep at most one original open. All chunks except the last are divisible by three.
 async function* produce(){
  const encode=(value:string)=>new TextEncoder().encode(value)
  await checkActive(b.DB,s)
  yield encode(JSON.stringify(envelope).slice(0,-1)+',"files":{')
  let first=true
  for(const entry of entries){
   const bytes=await read(entry)
   yield encode((first?'':',')+JSON.stringify(entry[1])+':"')
   first=false
   for(let start=0;start<bytes.length;start+=24576){
    if(start%1048576<24576)await checkActive(b.DB,s)
    yield encode(btoa(String.fromCharCode(...bytes.subarray(start,start+24576))))
   }
   yield encode('"')
  }
  yield encode('}}')
 }
 const stream=produce()
 return download(new ReadableStream({
  async pull(controller){const part=await stream.next();if(part.done)controller.close();else controller.enqueue(part.value)},
  async cancel(){await stream.return(undefined)}
 }),'application/json','private-design.folio.json')
}

async function current(b:Bindings,s:Session,id:string){
 const row=await storage.findImport(b.DB,s,id)
 if(!row)throw missing()
 if(row.state!=='staged'||row.expires_at<=Date.now())throw expired()
 return row
}
async function inspect(b:Bindings,s:Session,id:string){
 const row=await current(b,s,id)
 const doc=documentSchema.parse(await storage.readStaged(b,row))
 const links=await storage.links(b.DB,s,id)
 await checkActive(b.DB,s)
 return {row,doc,links}
}
export async function inspectImport(b:Bindings,s:Session,id:string){
 const {row,doc,links}=await inspect(b,s,id)
 return {id,title:doc.site.title,pages:doc.site.pageIds.length,records:Object.keys(doc.records).length,
  privateItems:privateCount(doc),bytes:Object.values(doc.assets).reduce((n,a)=>n+a.bytes,0),
  missing:Object.keys(doc.assets).filter(key=>!links.has(key)),expiresAt:row.expires_at}
}
export async function beginImport(b:Bindings,s:Session,data:unknown){
 const result=manifest.safeParse(data)
 if(!result.success)throw invalid()
 const {document:doc,mutationId,includePrivate}=result.data
 if(!includePrivate&&privateCount(doc))throw new ApiError(422,'private','Confirm private notes and attachments before importing.')
 const keys=Object.keys(doc.assets)
 if(keys.some(k=>!keyPattern.test(k)))throw invalid()
 if(keys.length>1000||Object.values(doc.assets).reduce((n,a)=>n+a.bytes,0)>262144000)
  throw new ApiError(413,'size','The manifest exceeds the workspace media limit.')
 const body=JSON.stringify(doc,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v),hash=await digest(body)
 const lookup=()=>storage.findImport(b.DB,s,mutationId,true)
 let row=await lookup()
 if(!row){
  await storage.stageImport(b,s,mutationId,body,hash)
  row=await lookup()
 }
 if(!row)throw limit()
 if(row.digest!==hash)throw new ApiError(409,'replay','Use a new import for changed files.')
 return inspectImport(b,s,row.id)
}
export async function importFile(b:Bindings,s:Session,id:string,key:string,request:Request){
 const {doc}=await inspect(b,s,id)
 const a=doc.assets[key]
 if(!keyPattern.test(key)||!a||!request.body||request.headers.get('content-type')!=='application/octet-stream')throw invalid()
 const release=await media.lease(b.DB,s)
 if(!release)throw new ApiError(429,'busy','Wait for another image upload to finish.')
 try{
  const bytes=await boundedBytes(request.body,a.bytes)
  if(bytes.byteLength!==a.bytes||await digest(bytes)!==a.digest)throw invalid()
  const {purpose,type,digest:hash}=a
  const clean=await decode(b.IMAGES,bytes,type)
  if(clean.width!==a.width||clean.height!==a.height)throw invalid()
  const upload=await reserveImage(b,s,{purpose,type,bytes:a.bytes,digest:hash,
    extension:type.split('/')[1],mutationId:crypto.randomUUID()})
  const assetId=upload.assetId
  const row=await media.lookup(b.DB,s,assetId)
  if(!row)throw invalid()
  if(row.state==='pending')await media.finish(b,s,row,bytes,clean.output,clean.width,clean.height)
  await verifyAssets(b,s,{[assetId]:a})
  await storage.attach(b.DB,s,id,key,assetId)
  if((await storage.links(b.DB,s,id)).get(key)!==assetId)throw incomplete()
  return inspectImport(b,s,id)
 }finally{await release()}
}
export async function cancelImport(b:Bindings,s:Session,id:string){
 const row=await storage.findImport(b.DB,s,id)
 if(!row)throw missing()
 if(row.state!=='cancelled'&&!await storage.cancelStaged(b,s,row))throw expired()
 return {cancelled:true}
}
export async function confirmImport(b:Bindings,s:Session,id:string,data:unknown){
 if(!z.strictObject({mutationId:z.uuid()}).safeParse(data).success)throw invalid()
 // The server-issued session ID is the unique creation key, even after a lost confirmation response.
 const mutation='import:'+id
 const receipt=()=>creationReceipt(b.DB,s,mutation)
 let saved=await receipt()
 if(!saved){
  const {row,doc,links}=await inspect(b,s,id)
  const document=remap(doc,links)
  await verifyAssets(b,s,document.assets)
  await insertProject(b,s,document.site.title,JSON.stringify(document),mutation,row.digest,JSON.stringify(document.assets),id)
  await checkActive(b.DB,s)
  saved=await receipt()
  if(!saved){await current(b,s,id);throw limit()}
 }
 return {projectId:saved.projectId,revisionId:saved.revisionId}
}
