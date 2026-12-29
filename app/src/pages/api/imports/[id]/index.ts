import type {APIRoute} from 'astro'
import {inspectImport,cancelImport} from '../../../../server'
export const GET:APIRoute=async({locals:l,params})=>Response.json(await inspectImport(l.bindings,l.session,params.id!))
export const DELETE:APIRoute=async({locals:l,params})=>Response.json(await cancelImport(l.bindings,l.session,params.id!))
