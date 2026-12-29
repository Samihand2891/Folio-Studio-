import type {APIRoute} from 'astro'
import {backup,readJson} from '../../../../server'
export const POST:APIRoute=async({locals:l,params,request})=>
 backup(l.bindings,l.session,params.projectId!,await readJson(request,1024))
