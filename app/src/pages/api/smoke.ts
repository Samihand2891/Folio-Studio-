import type { APIRoute } from "astro"
export const GET: APIRoute = ({ url }) =>
  import.meta.env.DEV && url.hostname === '127.0.0.1' && navigator.userAgent === 'Cloudflare-Workers'
    ? Response.json({ build: "folio-m1-local" })
    : new Response(null, {status:404})
