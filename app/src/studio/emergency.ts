import type {Design} from '../document'
import type {Media} from './media'

function base64(blob:Blob):Promise<string>{
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(String(reader.result).split(',')[1])
  reader.onerror=()=>reject(reader.error)
  reader.readAsDataURL(blob)
 })
}

async function original(id:string,media:Media){
 const local=media.blob(id)
 if(local)return local
 const response=await fetch('/api/assets/'+id+'?source=1',{cache:'no-store',redirect:'error'})
 if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw Error('Unavailable')
 return response.blob()
}

export function privateItems(doc:Design){
 return Object.keys(doc.private).length+Object.values(doc.assets).filter(a=>a.purpose==='reference').length
}

// A recovery file never embeds identity, cookies, queue state or storage keys.
// T29 can reuse this envelope and split large media into separate files.
export async function emergencyCopy(doc:Design,media:Media,includePrivate:boolean){
 const document=structuredClone(doc)
 const missing:string[]=[]
 const omitted:string[]=[]
 const files:Record<string,string>={}
 const ids=new Map<string,string>()
 if(!includePrivate&&Object.keys(doc.private).length){
  document.private={}
  omitted.push('Private notes and instructions')
 }
 document.assets={}
 let budget=96*1024*1024
 for(const [id,asset] of Object.entries(doc.assets)){
  if(asset.purpose==='reference'&&!includePrivate){omitted.push('Private reference');continue}
  const key='asset-'+(ids.size+1)
  ids.set(id,key)
  document.assets[key]=asset
  try{
   if(Math.ceil(asset.bytes/3)*4>budget)throw Error('Large file')
   const blob=await original(id,media)
   if(blob.size!==asset.bytes)throw Error('Changed size')
   const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))
   if(Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('')!==asset.digest)throw Error('Changed image')
   files[key]=await base64(blob)
   budget-=files[key].length
  }catch{missing.push(key)}
 }
 for(const item of [...Object.values(document.nodes),...Object.values(document.records)])
  if(item.assetId)item.assetId=ids.get(item.assetId)
 for(const value of Object.values(document.private))
  if(value.references)value.references=value.references.map(id=>ids.get(id)!)
 const complete=!missing.length&&!omitted.length
 const data={version:2,kind:'folio-backup',document,files,missing,omitted,complete}
 return {blob:new Blob([JSON.stringify(data)],{type:'application/json'}),missing,omitted,complete}
}

export function downloadRecovery(file:Blob,complete:boolean){
 const anchor=document.createElement('a')
 anchor.href=URL.createObjectURL(file)
 anchor.download=complete?'private-recovery.folio.json':'incomplete-recovery.folio.json'
 anchor.click()
 window.setTimeout(()=>URL.revokeObjectURL(anchor.href),30000)
}
