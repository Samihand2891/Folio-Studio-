// The only HTML shells contain bundled application code. Creator documents
// load separately via JSON and never enter this transformation.
export function secureResponse(response:Response, path:string, id:string, dev:boolean){
 const shell=(path==='/'||path==='/local'||path==='/mcp/consent'||path==='/login') && response.status===200 &&
   response.headers.get('content-type')?.startsWith('text/html')
 const nonce=crypto.randomUUID().replaceAll('-','')
 const result=shell ? new HTMLRewriter().on('script:not([src])',{
    element(el){el.setAttribute('nonce',nonce)}
 }).transform(response) : response
 const h=result.headers
 h.set('Cache-Control','private, no-store')
 h.set('X-Request-Id',id)
 h.set('X-Content-Type-Options','nosniff')
 h.set('Referrer-Policy','no-referrer')
 h.set('Permissions-Policy','camera=(), microphone=(), geolocation=()')
 h.set('Content-Security-Policy',[
  "default-src 'none'", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'none'",
  "form-action 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' blob: data:",
  "font-src 'self'", "frame-src 'self' blob:", "worker-src 'self' blob:",
  "connect-src 'self'"+(dev?" ws://127.0.0.1:4321":''),
  shell ? "script-src 'self' 'nonce-"+nonce+"'" : "script-src 'none'"
 ].join('; '))
 return result
}
