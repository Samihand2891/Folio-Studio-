import type {APIRoute} from 'astro'
import {getReview} from '../../../../../../server'
export const GET:APIRoute=async({locals:l,params})=>
 Response.json(await getReview(l.bindings,l.session,params.projectId!,params.id!))
