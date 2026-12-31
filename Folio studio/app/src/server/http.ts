export class ApiError extends Error {
  constructor(public status:number,public code:string,message:string,public path?:string){super(message)}
}
export async function digest(input:string|ArrayBuffer){
 const data=typeof input==='string'?new TextEncoder().encode(input):input
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('')
}
export function failure(e:unknown){
 const error=e instanceof ApiError ? e : new ApiError(503,'unavailable','Try again shortly.')
 const {status,code,message,path}=error
 return Response.json({error:{code,message,path,retry:status===503||status===429}},{status})
}

export async function readJson(request:Request,max=2097152+4096):Promise<unknown>{
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')throw new ApiError(422,'json','Send a JSON body.')
 const data=await readBody(request,max)
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data))}
 catch{throw new ApiError(422,'json','Repair the JSON body.')}
}

export async function readBody(request:Request,max:number){
 const reader=request.body?.getReader()
 if(!reader)throw new ApiError(422,'body','Send a request body.')
 const chunks:Uint8Array[]=[]
 let bytes=0
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  if((bytes+=value.byteLength)>max){await reader.cancel();throw new ApiError(413,'size','Reduce the request size.')}
  chunks.push(value)
 }
 const data=new Uint8Array(bytes)
 let offset=0
 for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.length}
 return data
}
