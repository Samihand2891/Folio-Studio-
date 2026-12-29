import {parse,type Asset,type Design} from '../document'
import {Failure,sameOwner,sessionInfo,type Session} from './api'
import type {Media} from './media'
export const inlineLimit=100*1024*1024
export type Envelope={version:2,kind:'folio-backup',document:Design,files:Record<string,string>,segmented?:boolean,complete:boolean,missing:string[],omitted:string[]}
export async function owner(session:Session){
 const active=await sessionInfo()
 if(!sameOwner(session,active))throw new Failure(403,'Return to the account that opened this operation.')
 return active
}
export const extension=(a:Asset)=>a.type==='image/jpeg'?'jpg':a.type.split('/')[1]
export function download(blob:Blob,name:string){
 const a=document.createElement('a'),url=URL.createObjectURL(blob)
 a.href=url;a.download=name;a.click()
 window.setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export async function verify(blob:Blob,asset:Asset){
 if(blob.size!==asset.bytes||blob.size>10*1024*1024)throw Error('Media size does not match the manifest.')
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('')
 if(digest!==asset.digest)throw Error('Media digest does not match the manifest.')
 return blob
}
export async function original(id:string,media:Media,asset:Asset){
 let blob=media.blob(id)
 if(!blob){
  const response=await fetch('/api/assets/'+encodeURIComponent(id)+'?source=1',{cache:'no-store',redirect:'error'})
  if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw Error('Original unavailable. Reconnect with the owning account.')
  blob=await response.blob()
 }
 return verify(blob,asset)
}
export function portable(doc:Design,includePrivate:boolean){
 const document=structuredClone(doc),ids=new Map<string,string>(),omitted:string[]=[]
 if(!includePrivate&&Object.keys(document.private).length){document.private={};omitted.push('Private notes and instructions')}
 document.assets={}
 for(const [id,asset] of Object.entries(doc.assets)){
  if(asset.purpose==='reference'&&!includePrivate){omitted.push('Private reference');continue}
  const key='asset-'+(ids.size+1);ids.set(id,key);document.assets[key]=asset
 }
 for(const n of [...Object.values(document.nodes),...Object.values(document.records)])if(n.assetId)n.assetId=ids.get(n.assetId)
 for(const item of Object.values(document.private))if(item.references)item.references=item.references.map(id=>ids.get(id)!).filter(Boolean)
 return {document,ids,omitted}
}
export async function readBackup(file:File):Promise<Envelope>{
 if(!file.size||file.size>inlineLimit)throw Error('Choose a Folio backup up to 100 MiB. Larger recovery sets use a manifest and separate media.')
 const data=JSON.parse(await file.text())
 if(data.version!==2||data.kind!=='folio-backup')throw Error('Choose a version 2 Folio backup. Legacy import is unavailable.')
 const document=parse(data.document)
 if(new TextEncoder().encode(JSON.stringify(document)).length>2*1024*1024)throw Error('The design manifest exceeds 2 MiB.')
 if(Object.keys(document.assets).some(key=>!/^asset-[1-9][0-9]*$/.test(key)))throw Error('Invalid portable media key.')
 if(typeof data.complete!=='boolean'||!Array.isArray(data.missing)||!Array.isArray(data.omitted)||!data.files||typeof data.files!=='object')throw Error('Invalid recovery manifest.')
 const keys=Object.keys(document.assets)
 if(keys.length>1000||Object.values(document.assets).reduce((sum,a)=>sum+a.bytes,0)>250*1024*1024)throw Error('This recovery set exceeds the media limit.')
 for(const [key,value] of Object.entries(data.files)){
  if(!document.assets[key]||typeof value!=='string'||value.length>Math.ceil(10*1024*1024/3)*4+4)throw Error('Invalid embedded media.')
 }
 const absent=data.segmented===true?[]:keys.filter(key=>!Object.hasOwn(data.files,key))
 return {version:2,kind:'folio-backup',document,files:data.files,segmented:data.segmented===true,complete:data.complete&&!absent.length,missing:[...new Set([...data.missing.map(String),...absent])] as string[],omitted:data.omitted.map(String)}
}
export function embedded(value:string,asset:Asset){
 const decoded=atob(value),bytes=new Uint8Array(decoded.length)
 for(let i=0;i<decoded.length;i++)bytes[i]=decoded.charCodeAt(i)
 return new Blob([bytes],{type:asset.type})
}
