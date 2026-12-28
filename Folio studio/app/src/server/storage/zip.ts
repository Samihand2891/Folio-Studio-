import {createHash} from 'node:crypto'
import {Zip,ZipPassThrough} from 'fflate'

export type ZipInput={
 path:string, size:number, expectedDigest?:string,
 open:()=>Promise<ReadableStream<Uint8Array>>
}
const invalidName=/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i
const encoder=new TextEncoder()
export function zipLength(entries:ZipInput[]){
 const used=new Set<string>()
 let total=22
 for(const {path,size} of entries){
  if(!Number.isSafeInteger(size)||size<0)throw Error('Invalid archive entry size')
  if(used.has(path.toLowerCase())||path.split('/').some(part=>!/^[a-z0-9][a-z0-9._-]*$/.test(part)||invalidName.test(part)))
   throw Error('Invalid or duplicate archive path')
  used.add(path.toLowerCase())
  // Local header, data descriptor, central directory and both UTF-8 names.
  total+=30+16+46+2*encoder.encode(path).length+size
 }
 if(entries.length>1000||total>300*1024*1024)throw Error('Archive exceeds limits')
 return total
}

export async function storeZip(bucket:R2Bucket,key:string,entries:ZipInput[],check:()=>Promise<void>,onEntry?:()=>Promise<void>){
 const length=zipLength(entries)
 const {readable,writable}=new FixedLengthStream(length)
 const writer=writable.getWriter()
 const archiveHash=createHash('sha256')
 let segments:Uint8Array[]=[]
 let zipError:Error|null=null
 const zip=new Zip((error,chunk)=>{
   if(error)zipError=error
   else if(chunk?.length)segments.push(chunk)
 })
 const object=bucket.put(key,readable,{httpMetadata:{contentType:'application/zip'}})
 void object.catch(()=>{})
 const drain=async()=>{
   if(zipError)throw zipError
   for(const segment of segments){
     archiveHash.update(segment)
     await writer.write(segment)
   }
   segments=[]
 }
 try{
   for(const entry of entries){
     await check()
     const file=new ZipPassThrough(entry.path)
     file.mtime=new Date('2026-01-01T12:00:00Z')
     zip.add(file)
     const reader=(await entry.open()).getReader()
     const hash=entry.expectedDigest?createHash('sha256'):null
     let size=0
     try{
       for(;;){
         const {done,value}=await reader.read()
         if(done)break
         size+=value.byteLength
         if(size>entry.size)throw Error('Archive entry exceeded its manifest size')
         hash?.update(value)
         file.push(value)
         await drain()
       }
     }finally{await reader.cancel()}
     if(size!==entry.size||(hash&&hash.digest('hex')!==entry.expectedDigest))throw Error('Archive entry digest mismatch')
     file.push(new Uint8Array(),true)
     await drain()
     await onEntry?.()
   }
   zip.end()
   await drain()
   await writer.close()
   const stored=await object
   if(!stored||stored.size!==length)throw Error('Incomplete archive')
   return {bytes:length,digest:archiveHash.digest('hex')}
 }catch(error){
   zip.terminate()
   await writer.abort(error).catch(()=>{})
   await object.catch(()=>{})
   throw error
 }
}

// Read the staged bytes back in bounded chunks before the archive is offered.
// This catches a truncated or changed R2 object without buffering the package.
export async function verifyStoredZip(bucket:R2Bucket,key:string,bytes:number,digest:string){
 const object=await bucket.get(key)
 if(!object||object.size!==bytes)throw Error('Stored archive is missing')
 const reader=object.body.getReader(), hash=createHash('sha256')
 let seen=0
 try{
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   seen+=value.byteLength
   if(seen>bytes){await reader.cancel();throw Error('Stored archive exceeds its manifest')}
   hash.update(value)
  }
 }finally{await reader.cancel().catch(()=>{})}
 if(seen!==bytes||hash.digest('hex')!==digest)throw Error('Stored archive verification failed')
}
