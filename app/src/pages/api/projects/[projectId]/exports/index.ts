import type {APIRoute} from 'astro'
import {packageExport,readJson,startExport} from '../../../../../server'

export const POST:APIRoute=async({locals:l,params,request})=>{
 const {job,created}=await startExport(l.bindings,l.session,params.projectId!,await readJson(request))
 if(created){
  const task=packageExport(l.bindings,l.session,params.projectId!,job.id)
  if(l.cfContext)l.cfContext.waitUntil(task)
  else await task
 }
 return Response.json(job,{status:created?202:200})
}
