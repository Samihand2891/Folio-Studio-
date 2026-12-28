import type {APIRoute} from 'astro'
import {beginImport,readJson} from '../../../server'
export const POST:APIRoute=async({locals:l,request})=>
 Response.json(await beginImport(l.bindings,l.session,await readJson(request)))
