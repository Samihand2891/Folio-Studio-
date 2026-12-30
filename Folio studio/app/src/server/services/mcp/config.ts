import type {Bindings} from '../session'

export const resource='http://127.0.0.1:8791/mcp'
export type LocalBindings=Bindings & {MCP_ENABLED?:string,MCP_PROPOSALS?:string}
export const proposalsEnabled=(b:LocalBindings)=>b.LOCAL_FIXTURES==='on'&&b.MCP_ENABLED==='on'&&
  b.MCP_PROPOSALS==='on'&&!b.STUDIO_ORIGIN
