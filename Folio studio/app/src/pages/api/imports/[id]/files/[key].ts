import type {APIRoute} from 'astro'
import {importFile} from '../../../../../server'
export const PUT:APIRoute=async({locals:l,params,request})=>
 Response.json(await importFile(l.bindings,l.session,params.id!,params.key!,request))
