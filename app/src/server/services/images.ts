import {ApiError} from '../http'

const invalid=()=>new ApiError(422,'image','Choose a static PNG, JPEG or WebP that decodes successfully.')
export const maxBytes=10*1024*1024

// Reject animation and identifying metadata on output, including unknown chunks.
// The Images decoder handles image data, orientation and color conversion.
function inspectWebp(view:DataView,output:boolean){
 if(view.byteLength<20 || view.getUint32(0)!==0x52494646 || view.getUint32(8)!==0x57454250 ||
    view.getUint32(4,true)!==view.byteLength-8)throw invalid()
 let position=12
 while(position<view.byteLength){
  if(position+8>view.byteLength)throw invalid()
  const chunk=view.getUint32(position),size=view.getUint32(position+4,true)
  if(chunk===0x414e494d || chunk===0x414e4d46)throw invalid()
  if(output&&![0x56503820,0x5650384c,0x56503858,0x414c5048].includes(chunk))throw invalid()
  position+=8+size+(size%2)
 }
 if(position!==view.byteLength)throw invalid()
}

function inspect(bytes:ArrayBuffer,type:string){
 const view=new DataView(bytes)
 if(view.byteLength<12)throw invalid()
 if(type==='image/webp')return inspectWebp(view,false)
 if(type==='image/jpeg'){
  if(view.getUint16(0)!==0xffd8||view.getUint8(2)!==0xff)throw invalid()
  return
 }
 if(view.getUint32(0)!==0x89504e47||view.getUint32(4)!==0x0d0a1a0a)throw invalid()
 let offset=8
 while(offset<view.byteLength){
  if(offset+12>view.byteLength||view.getUint32(offset+4)===0x6163544c)throw invalid()
  offset+=12+view.getUint32(offset)
 }
 if(offset!==view.byteLength)throw invalid()
}

export async function boundedBytes(stream:ReadableStream<Uint8Array>,limit:number){
 const reader=stream.getReader()
 const blocks:Uint8Array[]=[]
 let size=0
 for(;;){
  const {value,done}=await reader.read()
  if(done)break
  if((size+=value.byteLength)>limit){
   await reader.cancel()
   throw new ApiError(413,'size','Choose a smaller image or check the part size.')
  }
  blocks.push(value)
 }
 const bytes=new Uint8Array(size)
 let offset=0
 for(const block of blocks){bytes.set(block,offset);offset+=block.byteLength}
 return bytes.buffer
}

export async function decode(images:ImagesBinding,bytes:ArrayBuffer,type:string){
 inspect(bytes,type)
 if(!images)throw new Error('Missing Images binding')
 try{
  const info=await images.info(new Response(bytes).body!)
  if(info.format!==type||!('width' in info))throw invalid()
  if(info.width*info.height>20000000)throw new ApiError(413,'pixels','Choose an image with at most 20 million pixels.')
  const decoded=await images.input(new Response(bytes).body!).output({format:'image/webp',quality:90,anim:false})
  const output=await boundedBytes(decoded.image(),maxBytes)
  inspectWebp(new DataView(output),true)
  const clean=await images.info(new Response(output).body!)
  if(clean.format!=='image/webp'||!('width' in clean)||!clean.width||!clean.height||
   clean.width*clean.height!==info.width*info.height)throw invalid()
  return {width:clean.width,height:clean.height,output}
 }catch(e){
  if(e instanceof ApiError)throw e
  if(e instanceof Error&&'code' in e&&[9401,9402,9412,9520,9523].includes(Number(e.code)))throw invalid()
  throw e
 }
}
