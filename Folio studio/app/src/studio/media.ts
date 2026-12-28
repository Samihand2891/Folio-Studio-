import {parse,type Asset,type Design} from '../document'
import {Failure,request,write,type Session} from './api'

type Completed={assetId:string,asset:Asset}
export type LocalImage={
 id:string,blob:Blob,asset:Asset,extension:string,reservation:string,completion:string,
 verified?:Completed
}
export async function readPhoto(file:File):Promise<LocalImage>{
 const extension=file.name.split('.').pop()?.toLowerCase()
 if(!extension||!['jpg','jpeg','png','webp'].includes(extension)||file.type!=='image/'+(extension==='jpg'?'jpeg':extension))
   throw Error('Choose a PNG, JPEG or WebP image.')
 if(!file.size||file.size>10485760)throw Error('Choose an image up to 10 MiB.')
 const bitmap=await createImageBitmap(file).catch(()=>{throw Error('This image could not be read. Choose another file.')})
 const {width,height}=bitmap
 bitmap.close()
 if(width*height>20000000)throw Error('Choose an image under 20 million pixels.')
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),
   n=>n.toString(16).padStart(2,'0')).join('')
 // Persist bytes without filename, date or file-system handle.
 return {id:'local-'+crypto.randomUUID(),blob:file.slice(0,file.size,file.type),extension,
   reservation:crypto.randomUUID(),completion:crypto.randomUUID(),
   asset:{bytes:file.size,type:file.type as Asset['type'],digest,width,height,purpose:'display'}}
}

async function upload(image:LocalImage,session:Session,active:()=>boolean):Promise<Completed>{
 const {bytes,type,digest,purpose}=image.asset
 const check=()=>{if(!active())throw Error('Upload paused.')}
 check()
 const start=await write<{assetId:string,partSize:number,received:number[],asset?:Asset}>('assets',session,{
   bytes,type,digest,purpose,extension:image.extension,mutationId:image.reservation
 })
 const path='assets/'+start.assetId
 if(start.asset)return {assetId:start.assetId,asset:start.asset}
 for(let i=0;i*start.partSize<bytes;i++){
   if(start.received.includes(i))continue
   check()
   await request(path+'/parts/'+i,{method:'PUT',
     body:image.blob.slice(i*start.partSize,(i+1)*start.partSize),
     headers:{'Content-Type':'application/octet-stream','X-Folio-CSRF':session.csrf}})
 }
 check()
 return write<Completed>(path+'/complete',session,{mutationId:image.completion})
}

// Keep local IDs stable in history. Only submit a projection with verified storage IDs.
export class Media {
 private urls=new Map<string,string>()
 private controller=new AbortController()
 // Keep authenticated display derivatives in memory for offline draft visits.
 // Never fetch reference files or original bytes for this preview.
 async cachePreview(doc:Design){
   if(this.controller.signal.aborted)this.controller=new AbortController()
   const {signal}=this.controller
   const ids=new Set(Object.values(doc.nodes).flatMap(n=>{
     const id=n.assetId??doc.records[n.recordId??'']?.assetId
     return id?[id]:[]
   }))
   for(const id of ids){
     if(signal.aborted)return
     if(this.files[id]||this.urls.has(id)||doc.assets[id]?.purpose!=='display')continue
     try{
       const res=await fetch('/api/assets/'+id,{signal,cache:'no-store',redirect:'error'})
       if(!res.ok||!res.headers.get('content-type')?.startsWith('image/'))continue
       const blob=await res.blob()
       if(!signal.aborted&&!this.urls.has(id))this.urls.set(id,URL.createObjectURL(blob))
     }catch{if(signal.aborted||!navigator.onLine)return}
   }
 }
 preview(id:string){return this.urls.get(id)??this.src(id)}
 src(id:string){
   const blob=this.blob(id)
   if(!blob)return '/api/assets/'+id
   if(!this.urls.has(id))this.urls.set(id,URL.createObjectURL(blob))
   return this.urls.get(id)!
 }
 dispose(){
   this.controller.abort()
   this.urls.forEach(url=>URL.revokeObjectURL(url))
   this.urls.clear()
 }
 constructor(private files:Record<string,LocalImage>={}){}
 remember(image:LocalImage){this.files[image.id]=image}
 blob(id:string){return this.files[id]?.blob}
 pending(doc:Design){return Object.keys(doc.assets).some(id=>this.files[id]&&!this.files[id].verified)}
 capture(doc:Design,flight?:Design){
   return Object.fromEntries(Object.entries(this.files).filter(([id])=>doc.assets[id]||flight?.assets[id]))
 }
 normalized(doc:Design){
   const resolved=structuredClone(doc)
   for(const id of Object.keys(doc.assets)){
     const file=this.files[id]
     if(!file)continue
     if(!file.verified)throw Error('Finish uploading images before saving.')
     const {assetId,asset}=file.verified
     delete resolved.assets[id]
     resolved.assets[assetId]=asset
     for(const n of Object.values(resolved.nodes))if(n.assetId===id)n.assetId=assetId
     for(const r of Object.values(resolved.records))if(r.assetId===id)r.assetId=assetId
   }
   return parse(resolved)
 }
 async prepare(doc:Design,session:Session,active:()=>boolean){
   for(const id of Object.keys(doc.assets)){
     const file=this.files[id]
     if(!file||file.verified)continue
     try {
       file.verified=await upload(file,session,active)
     }catch(e){
       if(e instanceof Failure&&e.status===409){
         file.reservation=crypto.randomUUID()
         file.completion=crypto.randomUUID()
         file.verified=await upload(file,session,active)
       }else throw e
     }
   }
   return this.normalized(doc)
 }
}
