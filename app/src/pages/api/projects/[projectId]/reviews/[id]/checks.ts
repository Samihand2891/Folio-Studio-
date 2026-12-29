import type {APIRoute} from 'astro'
import {checkReview,readJson} from '../../../../../../server'
export const POST:APIRoute=async({locals:l,params,request})=>
 Response.json(await checkReview(l.bindings,l.session,params.projectId!,params.id!,await readJson(request)))
