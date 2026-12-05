import os from 'node:os'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { createApiMiddleware } from './server/apiHandler.js'

function detectLanHost() {
  const candidates = []

  for (const [name, addresses] of Object.entries(os.networkInterfaces())) {
    for (const address of addresses ?? []) {
      if (address.family !== 'IPv4' || address.internal) continue
      if (address.address.startsWith('169.254.')) continue
      candidates.push({ name, address: address.address })
    }
  }

  const preferred = candidates.find(item => /^en\d/.test(item.name)) ?? candidates[0]
  return preferred?.address ?? ''
}

function injectLanHost(host) {
  const literal = JSON.stringify(host)

  return {
    name: 'smartattend-lan-host',
    transform(code) {
      if (!code.includes('__SMARTATTEND_LAN_HOST__')) return null
      return {
        code: code.replaceAll('__SMARTATTEND_LAN_HOST__', literal),
        map: null
      }
    }
  }
}

function smartattendApi() {
  const middleware = createApiMiddleware()

  return {
    name: 'smartattend-api',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    }
  }
}

// https://vite.dev/config/
export default defineConfig(({ command }) => {
  // Only bake the LAN address into dev/preview builds. Production output must
  // use the public origin from window.location instead of a private IP.
  const lanHost = command === 'serve' ? detectLanHost() : ''

  return {
    plugins: [react(), injectLanHost(lanHost), smartattendApi()],
    server: { host: true },
    preview: { host: true },
    define: {
      __SMARTATTEND_LAN_HOST__: JSON.stringify(lanHost)
    }
  }
})
