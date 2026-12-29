import type {APIRoute} from 'astro'
import {readJson,completeImage} from '../../../../server'
export const POST:APIRoute=async({locals,params,request})=>
 Response.json(await completeImage(locals.bindings,locals.session,params.id!,await readJson(request,1024)))
