import type {APIRoute} from 'astro'
import {readJson,createProject,listProjects} from '../../../server'
export const GET:APIRoute=async({locals:l})=>Response.json(await listProjects(l.bindings,l.session))
export const POST:APIRoute=async({locals:l,request})=>Response.json(await createProject(l.bindings,l.session,await readJson(request)))
