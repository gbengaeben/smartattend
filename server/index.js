import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApiMiddleware } from './apiHandler.js'
import { createStore } from './store.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(
  process.env.SMARTATTEND_DIST_DIR || path.join(here, '..', 'dist')
)
const port = Number.parseInt(process.env.PORT || '8787', 10) || 8787
const host = process.env.HOST || '0.0.0.0'

const authUser = process.env.SMARTATTEND_BASIC_USER || ''
const authPassword = process.env.SMARTATTEND_BASIC_PASSWORD || ''
const authRequired = Boolean(authUser && authPassword)
const expectedAuth = authRequired
  ? `Basic ${Buffer.from(`${authUser}:${authPassword}`).toString('base64')}`
  : ''

const corsSetting = process.env.CORS_ORIGIN || ''
const corsEntries = corsSetting
  .split(',')
  .map(entry => entry.trim())
  .filter(Boolean)
const corsWildcard = corsEntries.includes('*')
const corsOrigins = new Set()
const corsConfigErrors = []

for (const entry of corsEntries) {
  if (entry === '*') continue

  try {
    const url = new URL(entry)

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('must start with http:// or https://')
    }

    if (url.pathname !== '/' || url.search || url.hash) {
      throw new Error('must be an origin only (no path, query, or hash)')
    }

    corsOrigins.add(url.origin)
  } catch (error) {
    corsConfigErrors.push(`Ignoring CORS_ORIGIN entry "${entry}": ${error.message}`)
  }
}

const corsMisconfigured =
  Boolean(corsSetting) && !corsWildcard && corsOrigins.size === 0

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.otf': 'font/otf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
}

function pathnameOf(req) {
  try {
    return new URL(req.url || '/', 'http://localhost').pathname
  } catch {
    return '/'
  }
}

function isAuthorized(req) {
  if (!authRequired) return true

  const provided = req.headers.authorization || ''
  const providedBuffer = Buffer.from(provided)
  const expectedBuffer = Buffer.from(expectedAuth)

  return (
    providedBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(providedBuffer, expectedBuffer)
  )
}

function sendUnauthorized(res) {
  res.statusCode = 401
  res.setHeader('WWW-Authenticate', 'Basic realm="SmartAttend", charset="UTF-8"')
  res.setHeader('Cache-Control', 'no-store')
  res.end('Authentication required.')
}

function requestOrigin(req) {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
  const forwardedHost = String(req.headers['x-forwarded-host'] || '')
    .split(',')[0]
    .trim()
  const protocol = forwardedProto || (req.socket.encrypted ? 'https' : 'http')
  const host = forwardedHost || req.headers.host || ''

  return host ? `${protocol}://${host}` : ''
}

function applyCors(req, res) {
  const origin = req.headers.origin
  res.setHeader('Vary', 'Origin')

  if (!origin) return { allowed: true }

  const sameOrigin = origin === requestOrigin(req)
  const allowHeaders = 'Content-Type, Authorization, Accept'

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', allowHeaders)
  res.setHeader('Access-Control-Max-Age', '600')

  if (corsWildcard) {
    res.setHeader('Access-Control-Allow-Origin', '*')
    return { allowed: true }
  }

  if (sameOrigin || corsOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    return { allowed: true }
  }

  return {
    allowed: false,
    origin,
    misconfigured: corsMisconfigured
  }
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload)
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(body)
}

function sendCorsError(res, result) {
  if (result.misconfigured) {
    sendJson(res, 500, {
      message:
        'CORS is misconfigured on the API server. Set CORS_ORIGIN to a comma-separated list of frontend origins, for example https://smartattend.vercel.app.'
    })
    return
  }

  sendJson(res, 403, {
    message: `Origin "${result.origin}" is not allowed. Add it to CORS_ORIGIN on the API server.`
  })
}

function statFile(file) {
  try {
    const stat = fs.statSync(file)
    return stat.isFile() ? stat : null
  } catch {
    return null
  }
}

function sendText(res, statusCode, message) {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.end(message)
}

function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD')
    sendText(res, 405, 'Method not allowed.')
    return
  }

  let decoded

  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    sendText(res, 400, 'Bad request.')
    return
  }

  if (decoded.includes('\0')) {
    sendText(res, 400, 'Bad request.')
    return
  }

  const relative = decoded.replace(/^\/+/, '')
  const resolved = path.resolve(distDir, relative || 'index.html')

  if (resolved !== distDir && !resolved.startsWith(`${distDir}${path.sep}`)) {
    sendText(res, 403, 'Forbidden.')
    return
  }

  let file = resolved
  let stat = statFile(file)

  if (!stat) {
    if (path.extname(decoded)) {
      sendText(res, 404, 'Not found.')
      return
    }

    file = path.join(distDir, 'index.html')
    stat = statFile(file)
  }

  if (!stat) {
    sendText(res, 404, 'App build not found. Run "npm run build" first.')
    return
  }

  const extension = path.extname(file).toLowerCase()
  const isHashedAsset = file.startsWith(`${path.join(distDir, 'assets')}${path.sep}`)

  res.statusCode = 200
  res.setHeader('Content-Type', MIME_TYPES[extension] || 'application/octet-stream')
  res.setHeader('Content-Length', stat.size)
  res.setHeader('Cache-Control', isHashedAsset ? 'public, max-age=31536000, immutable' : 'no-cache')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')

  if (req.method === 'HEAD') {
    res.end()
    return
  }

  const stream = fs.createReadStream(file)

  stream.on('error', error => {
    console.error('[smartattend] Could not read static file:', error)
    if (!res.headersSent) {
      sendText(res, 500, 'Could not read the requested file.')
    } else {
      res.destroy()
    }
  })

  stream.pipe(res)
}

const store = createStore()
const api = createApiMiddleware({ store })

const server = http.createServer((req, res) => {
  const pathname = pathnameOf(req)
  const isApiRequest = pathname === '/api' || pathname.startsWith('/api/')
  const isHealthCheck = pathname === '/api/health'

  if (isApiRequest) {
    const cors = applyCors(req, res)

    if (!cors.allowed) {
      console.warn(
        `[smartattend] Blocked CORS origin "${cors.origin}" for ${req.method} ${pathname}`
      )
      sendCorsError(res, cors)
      return
    }

    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }
  }

  if (authRequired && !isHealthCheck && !isAuthorized(req)) {
    sendUnauthorized(res)
    return
  }

  api(req, res, () => serveStatic(req, res, pathname))
})

server.on('error', error => {
  console.error('[smartattend] Server failed:', error)
  process.exitCode = 1
})

server.listen(port, host, () => {
  console.log(`[smartattend] Listening on http://${host}:${port}`)
  console.log(`[smartattend] Serving app from ${distDir}`)
  console.log(`[smartattend] Shared data file: ${store.file}`)
  console.log(
    authRequired
      ? '[smartattend] Basic auth is enabled.'
      : '[smartattend] Basic auth is disabled. Set SMARTATTEND_BASIC_USER and SMARTATTEND_BASIC_PASSWORD for public deployments.'
  )

  if (corsWildcard) {
    console.log('[smartattend] CORS: allowing all origins (CORS_ORIGIN=*).')
  } else if (corsOrigins.size) {
    console.log(
      `[smartattend] CORS: allowing ${corsOrigins.size} origin(s): ${[...corsOrigins].join(', ')}`
    )
  } else {
    console.log(
      '[smartattend] CORS: same-origin only. Set CORS_ORIGIN to allow a separately hosted frontend.'
    )
  }

  for (const warning of corsConfigErrors) {
    console.warn(`[smartattend] ${warning}`)
  }

  if (corsMisconfigured) {
    console.error(
      '[smartattend] CORS_ORIGIN is set but contains no valid origins. Cross-origin requests will receive a JSON 500 until it is fixed.'
    )
  }
})

let shuttingDown = false

function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  console.log(`[smartattend] ${signal} received, shutting down.`)

  const forceExit = setTimeout(() => process.exit(1), 10000)
  forceExit.unref()

  server.close(error => {
    clearTimeout(forceExit)
    if (error) {
      console.error('[smartattend] Shutdown error:', error)
      process.exit(1)
    }
    process.exit(0)
  })
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
