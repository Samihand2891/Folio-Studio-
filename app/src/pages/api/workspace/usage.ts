import type {APIRoute} from 'astro'
import {workspaceUsage} from '../../../server'
export const GET:APIRoute=async({locals:l})=>Response.json(await workspaceUsage(l.bindings,l.session))
