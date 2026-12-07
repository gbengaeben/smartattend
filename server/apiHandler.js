import * as core from '../src/services/attendanceCore.js'
import { createStore } from './store.js'

const MAX_BODY_BYTES = 1024 * 1024

class HttpError extends Error {
  constructor(statusCode, message) {
    super(message)
    this.statusCode = statusCode
  }
}

async function readJsonBody(req) {
  const declared = Number(req.headers['content-length'] || 0)

  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    throw new HttpError(413, 'Request body is too large.')
  }

  const chunks = []
  let size = 0

  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) {
      throw new HttpError(413, 'Request body is too large.')
    }
    chunks.push(chunk)
  }

  if (!chunks.length) return {}

  const raw = Buffer.concat(chunks).toString('utf8')

  try {
    return JSON.parse(raw)
  } catch {
    throw new HttpError(400, 'Request body must be valid JSON.')
  }
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload)
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(body)
}

function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '))
  sendJson(res, 405, { message: 'Method not allowed.' })
}

function decodeId(value) {
  try {
    return decodeURIComponent(value)
  } catch {
    throw new HttpError(400, 'Invalid resource identifier.')
  }
}

export function createApiMiddleware({ store = createStore() } = {}) {
  return async function smartattendApi(req, res, next) {
    const url = new URL(req.url || '/', 'http://localhost')

    if (!url.pathname.startsWith('/api')) {
      next()
      return
    }

    const relative = url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '')
    const segments = relative ? relative.split('/') : []

    try {
      if (!segments.length) {
        sendJson(res, 200, { name: 'SmartAttend API', storage: 'file' })
        return
      }

      if (segments[0] === 'health') {
        if (req.method !== 'GET') return methodNotAllowed(res, ['GET'])
        sendJson(res, 200, { ok: true, storage: 'file' })
        return
      }

      if (segments[0] === 'state') {
        if (req.method !== 'GET') return methodNotAllowed(res, ['GET'])
        sendJson(res, 200, store.load())
        return
      }

      if (segments[0] === 'members') {
        if (segments.length === 1) {
          if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])
          sendJson(res, 200, store.run(core.addMember, await readJsonBody(req)))
          return
        }

        if (segments.length === 2) {
          const id = decodeId(segments[1])

          if (req.method === 'PATCH') {
            sendJson(res, 200, store.run(core.updateMember, id, await readJsonBody(req)))
            return
          }

          if (req.method === 'DELETE') {
            store.run(core.deleteMember, id)
            sendJson(res, 200, { ok: true })
            return
          }

          return methodNotAllowed(res, ['PATCH', 'DELETE'])
        }
      }

      if (segments[0] === 'staff') {
        if (segments.length === 1) {
          if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])
          sendJson(res, 200, store.run(core.addStaff, await readJsonBody(req)))
          return
        }

        if (segments.length === 2) {
          const id = decodeId(segments[1])

          if (req.method === 'PATCH') {
            sendJson(res, 200, store.run(core.updateStaff, id, await readJsonBody(req)))
            return
          }

          if (req.method === 'DELETE') {
            store.run(core.deleteStaff, id)
            sendJson(res, 200, { ok: true })
            return
          }

          return methodNotAllowed(res, ['PATCH', 'DELETE'])
        }
      }

      if (segments[0] === 'sessions') {
        if (segments.length === 1) {
          if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])
          sendJson(res, 200, store.run(core.createSession, await readJsonBody(req)))
          return
        }

        if (segments.length === 2 && segments[1] === 'import') {
          if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])
          sendJson(res, 200, store.run(core.importSession, await readJsonBody(req)))
          return
        }

        if (segments.length === 2) {
          const id = decodeId(segments[1])

          if (req.method === 'PATCH') {
            sendJson(res, 200, store.run(core.updateSession, id, await readJsonBody(req)))
            return
          }

          if (req.method === 'DELETE') {
            store.run(core.deleteSession, id)
            sendJson(res, 200, { ok: true })
            return
          }

          return methodNotAllowed(res, ['PATCH', 'DELETE'])
        }

        if (segments.length === 3) {
          const id = decodeId(segments[1])
          const action = segments[2]

          if (action === 'start') {
            if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])
            sendJson(res, 200, store.run(core.startSession, id))
            return
          }

          if (action === 'close') {
            if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])
            sendJson(res, 200, store.run(core.closeSession, id))
            return
          }
        }
      }

      if (segments[0] === 'check-ins') {
        if (segments.length !== 1) throw new HttpError(404, 'Not found.')
        if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])
        sendJson(res, 200, store.run(core.checkIn, await readJsonBody(req)))
        return
      }

      if (segments[0] === 'attendance') {
        if (segments.length !== 1) throw new HttpError(404, 'Not found.')
        if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])
        sendJson(res, 200, store.run(core.setAttendanceStatus, await readJsonBody(req)))
        return
      }

      throw new HttpError(404, 'Not found.')
    } catch (error) {
      if (error?.statusCode) {
        sendJson(res, error.statusCode, {
          message: error.message || 'The request could not be completed.'
        })
        return
      }

      if (error?.name === 'AttendanceError') {
        sendJson(res, 400, { message: error.message })
        return
      }

      console.error('[smartattend] API request failed:', error)
      sendJson(res, 500, { message: 'The request could not be completed.' })
    }
  }
}
