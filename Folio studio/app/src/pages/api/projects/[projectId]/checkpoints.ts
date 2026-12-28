import type {APIRoute} from 'astro'
import {readJson,nameCheckpoint} from '../../../../server'
export const POST:APIRoute=async({locals,params,request})=>
 Response.json(await nameCheckpoint(locals.bindings,locals.session,params.projectId!,await readJson(request,2048)))
