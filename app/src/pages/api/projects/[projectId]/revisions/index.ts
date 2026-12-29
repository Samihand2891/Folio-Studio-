import type {APIRoute} from 'astro'
import {listRevisions,readJson,saveRevision} from '../../../../../server'

export const GET:APIRoute=async({locals,params})=>
 Response.json(await listRevisions(locals.bindings,locals.session,params.projectId!))

export const PUT:APIRoute=async({locals,params,request})=>
 Response.json(await saveRevision(locals.bindings,locals.session,params.projectId!,await readJson(request)))
