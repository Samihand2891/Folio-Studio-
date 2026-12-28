import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import react from '@astrojs/react'
export default defineConfig({
  output: 'server',
  devToolbar: { enabled: false },
  adapter: cloudflare(),
  integrations: [react()],
  server: { host: '127.0.0.1', port: 4321 }
})
