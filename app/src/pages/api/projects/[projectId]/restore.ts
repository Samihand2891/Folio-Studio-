import type {APIRoute} from 'astro'
import {readJson,restore} from '../../../../server'
export const POST:APIRoute=async({locals,params,request})=>
 Response.json(await restore(locals.bindings,locals.session,params.projectId!,await readJson(request,2048)))
