import { APP_CONFIG } from '../constants/config.js'

function apiBase() {
  const configured = String(APP_CONFIG.apiBaseUrl || '')
    .trim()
    .replace(/\/+$/, '')
  return configured || '/api'
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let response

  try {
    response = await fetchWithTimeout(`${apiBase()}${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    })
  } catch {
    throw new Error('Could not reach the sync server. Check the connection and try again.')
  }

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(payload?.message || `Request failed (${response.status}).`)
  }

  return payload
}

export const apiClient = {
  async health() {
    try {
      const response = await fetchWithTimeout(`${apiBase()}/health`, { cache: 'no-store' }, 2500)
      if (!response.ok) return false
      const payload = await response.json().catch(() => null)
      return payload?.ok === true
    } catch {
      return false
    }
  },

  loadAll() {
    return request('/state')
  },

  addMember(input) {
    return request('/members', { method: 'POST', body: input })
  },

  updateMember(id, patch) {
    return request(`/members/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch })
  },

  async deleteMember(id) {
    await request(`/members/${encodeURIComponent(id)}`, { method: 'DELETE' })
    return true
  },

  addStaff(input) {
    return request('/staff', { method: 'POST', body: input })
  },

  updateStaff(id, patch) {
    return request(`/staff/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch })
  },

  async deleteStaff(id) {
    await request(`/staff/${encodeURIComponent(id)}`, { method: 'DELETE' })
    return true
  },

  createSession(input) {
    return request('/sessions', { method: 'POST', body: input })
  },

  importSession(input) {
    return request('/sessions/import', { method: 'POST', body: input })
  },

  updateSession(id, patch) {
    return request(`/sessions/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch })
  },

  startSession(id) {
    return request(`/sessions/${encodeURIComponent(id)}/start`, { method: 'POST' })
  },

  closeSession(id) {
    return request(`/sessions/${encodeURIComponent(id)}/close`, { method: 'POST' })
  },

  async deleteSession(id) {
    await request(`/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' })
    return true
  },

  checkIn(payload) {
    return request('/check-ins', { method: 'POST', body: payload })
  },

  setAttendanceStatus(payload) {
    return request('/attendance', { method: 'POST', body: payload })
  }
}
