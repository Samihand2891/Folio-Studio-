import type {APIRoute} from 'astro'
import {confirmImport,readJson} from '../../../../server'
export const POST:APIRoute=async({locals:l,params,request})=>
 Response.json(await confirmImport(l.bindings,l.session,params.id!,await readJson(request,1024)))
