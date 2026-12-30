import type {APIRoute} from 'astro'
import {createWebsiteCandidate,readJson} from '../../../../server'

export const POST:APIRoute=async({locals:l,params,request})=>
  Response.json(await createWebsiteCandidate(l.bindings,l.session,params.projectId!,await readJson(request,512*1024),request.signal))
