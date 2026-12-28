import type {APIRoute} from 'astro'
import {cancelExport,downloadExport,getExport} from '../../../../../server'

export const GET:APIRoute=async({locals:l,params,request})=>{
 if(new URL(request.url).searchParams.get('download')==='1')
  return downloadExport(l.bindings,l.session,params.projectId!,params.id!)
 return Response.json(await getExport(l.bindings,l.session,params.projectId!,params.id!))
}

export const DELETE:APIRoute=async({locals:l,params})=>
 Response.json(await cancelExport(l.bindings,l.session,params.projectId!,params.id!))
