import type {APIRoute} from 'astro'
import {readImage} from '../../../server'
export const GET:APIRoute=async({locals,params,url})=>{
 const source=url.searchParams.get('source')==='1'
 const image=await readImage(locals.bindings,locals.session,params.id!,source)
 return new Response(image.body,{headers:{
  'Content-Type':image.type,'Content-Length':String(image.bytes),
  'Content-Disposition':source?'attachment':'inline'
 }})
}
