import type {APIRoute} from 'astro'
import {uploadPart} from '../../../../../server'
export const PUT:APIRoute=async({locals,params,request})=>
 Response.json(await uploadPart(locals.bindings,locals.session,params.id!,params.part!,request))
