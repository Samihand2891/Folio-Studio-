import {z} from 'zod'
import {ApiError,digest} from '../http'
import {checkActive,type Bindings,type Session} from './session'
import {boundedBytes,decode,maxBytes} from './images'
import * as storage from '../storage/assets'

const partSize=1024*1024
const input=z.strictObject({
 mutationId:z.uuid(),purpose:z.enum(['display','reference']),
 type:z.enum(['image/png','image/jpeg','image/webp']),bytes:z.int().positive(),
 extension:z.enum(['jpg','jpeg','png','webp']),digest:z.string().regex(/^[0-9a-f]{64}$/)
})
const missing=()=>new ApiError(404,'missing','Choose an available image.')
const capacity=()=>new ApiError(429,'capacity','Check workspace storage or choose a smaller file.')
const stale=()=>new ApiError(409,'expired','Start a new upload with your local copy.')
const mismatch=()=>new ApiError(409,'replay','Use a fresh upload for different bytes.')
function descriptor(a:storage.AssetRow):storage.Descriptor{
 const {purpose,type,bytes,width,height,digest}=a
 if(a.state!=='ready'||!width||!height)throw missing()
 return {purpose,type,bytes,width,height,digest}
}
async function lookup(b:Bindings,s:Session,id:string){
 const row=await storage.lookup(b.DB,s,id)
 if(!row)throw missing()
 if(row.state==='expired'||row.state==='retiring'||(row.state==='pending'&&row.expires_at<=Date.now()))throw stale()
 return row
}

export async function reserveImage(b:Bindings,s:Session,data:unknown){
 const parsed=input.safeParse(data)
 if(!parsed.success)throw new ApiError(422,'invalid','Check image type, size and digest.',parsed.error.issues[0].path.join('.'))
 const a=parsed.data
 if(a.bytes>maxBytes)throw new ApiError(413,'size','Choose an image at most 10 MiB.')
 if(a.type!=='image/'+(a.extension==='jpg'?'jpeg':a.extension))
  throw new ApiError(422,'extension','Choose a file matching its extension.')
 const hash=await digest(JSON.stringify(a))
 const receipt=()=>storage.reservation(b.DB,s,a.mutationId)
 let result=await receipt()
 if(!result){
  await storage.reserve(b.DB,s,a,a.mutationId,hash)
  await checkActive(b.DB,s)
  result=await receipt()
 }
 if(!result)throw capacity()
 if(result.request_digest!==hash)throw mismatch()
 const assetId=result.asset_id,row=await lookup(b,s,assetId)
 const received=(await storage.parts(b.DB,s,assetId)).map(p=>p.part)
 return {assetId,partSize,received,asset:row.state==='ready'?descriptor(row):undefined}
}

export async function uploadPart(b:Bindings,s:Session,id:string,index:string,req:Request){
 const row=await lookup(b,s,id),part=Number(index)
 const size=Math.min(partSize,row.bytes-part*partSize)
 if(!/^[0-9]$/.test(index)||size<=0||!req.body||req.headers.get('content-type')!=='application/octet-stream')
  throw new ApiError(422,'part','Send a valid image part as binary data.')
 const release=await storage.lease(b.DB,s)
 if(!release)throw new ApiError(429,'busy','Wait for another image part to finish.')
 try{
  const bytes=await boundedBytes(req.body,size)
  if(bytes.byteLength!==size)throw new ApiError(422,'part','Retry the complete part.')
  const hash=await digest(bytes)
  const existing=async()=>(await storage.parts(b.DB,s,id)).find(v=>v.part===part)
  let saved=await existing()
  if(!saved){
   await storage.storePart(b,s,id,part,bytes,hash)
   await checkActive(b.DB,s)
   saved=await existing()
  }
  if(!saved)throw stale()
  if(saved.digest!==hash)throw mismatch()
  return {assetId:id,part}
 }finally{await release()}
}

export async function completeImage(b:Bindings,s:Session,id:string,data:unknown){
 if(!z.strictObject({mutationId:z.uuid()}).safeParse(data).success)
  throw new ApiError(422,'invalid','Provide a mutation ID.')
 let row=await lookup(b,s,id)
 if(row.state==='pending'){
  try{
   const bytes=await storage.assemble(b,s,row,Math.ceil(row.bytes/partSize))
   if(!bytes)throw new ApiError(409,'incomplete','Resume the missing image parts.')
   if(await digest(bytes)!==row.digest)throw new ApiError(422,'digest','The image changed. Select the original file again.')
   const clean=await decode(b.IMAGES,bytes,row.type)
   await storage.finish(b,s,row,bytes,clean.output,clean.width,clean.height)
  }catch(error){
   // A concurrent completion may already have consumed the part files.
   if((await lookup(b,s,id)).state!=='ready'){
    if(error instanceof ApiError&&[413,422].includes(error.status))await storage.rejectUpload(b,s,id)
    throw error
   }
  }
  await checkActive(b.DB,s)
  row=await lookup(b,s,id)
  if(row.state!=='ready')throw capacity()
 }
 return {assetId:id,asset:descriptor(row)}
}

export async function readDisplay(b:Bindings,s:Session,id:string){
 const row=await lookup(b,s,id)
 if(row.purpose!=='display'||row.state!=='ready')throw missing()
 const media=await storage.imageObject(b,row,false)
 if(!media)throw missing()
 await checkActive(b.DB,s)
 return {...media,type:'image/webp' as const}
}

export async function readImage(b:Bindings,s:Session,id:string,source:boolean){
 if(!source)return readDisplay(b,s,id)
 const row=await lookup(b,s,id)
 if(row.state!=='ready')throw missing()
 const media=await storage.imageObject(b,row,true)
 if(!media)throw missing()
 await checkActive(b.DB,s)
 return media
}

export async function verifyAssets(b:Bindings,s:Session,assets:storage.Manifest){
 if(Object.keys(assets).length&&!await storage.ownsManifest(b.DB,s,assets))
  throw new ApiError(422,'asset','Choose completed images from this workspace.','document.assets')
}
