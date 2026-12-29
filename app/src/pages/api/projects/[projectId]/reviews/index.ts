import type {APIRoute} from 'astro'
import {createReview,readJson} from '../../../../../server'
export const POST:APIRoute=async({locals:l,params,request})=>
 Response.json(await createReview(l.bindings,l.session,params.projectId!,await readJson(request)))
