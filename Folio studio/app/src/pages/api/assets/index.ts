import type {APIRoute} from 'astro'
import {readJson,reserveImage} from '../../../server'
export const POST:APIRoute=async({locals,request})=>
 Response.json(await reserveImage(locals.bindings,locals.session,await readJson(request,1024)))
