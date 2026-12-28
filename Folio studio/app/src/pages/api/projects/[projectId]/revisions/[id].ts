import type {APIRoute} from 'astro'
import {getRevision} from '../../../../../server'

export const GET:APIRoute=async({locals,params})=>
 Response.json(await getRevision(locals.bindings,locals.session,params.projectId!,params.id!))
