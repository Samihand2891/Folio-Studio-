import type {APIRoute} from 'astro'
import {getProject} from '../../../server'
export const GET:APIRoute=async({locals:l,params})=>Response.json(await getProject(l.bindings,l.session,params.projectId!))
