export function extractCheckInCode(value) {
  const text = String(value ?? '').trim()
  if (!text) return ''

  try {
    const url = new URL(text)
    return (url.searchParams.get('code') ?? '').trim().toUpperCase()
  } catch {
    // Not a URL; fall through to payload formats.
  }

  const parts = text.split('|')
  if (parts[0] === 'SMARTATTEND' && parts[1]) {
    return parts[1].trim().toUpperCase()
  }

  return text.toUpperCase()
}

export function parseCheckInDetails(value) {
  const details = {
    checkInCode: extractCheckInCode(value),
    id: '',
    title: '',
    date: '',
    startTime: '',
    endTime: '',
    location: ''
  }

  try {
    const url = new URL(String(value ?? ''))
    details.id = url.searchParams.get('sid') ?? ''
    details.title = url.searchParams.get('title') ?? ''
    details.date = url.searchParams.get('date') ?? ''
    details.startTime = url.searchParams.get('start') ?? ''
    details.endTime = url.searchParams.get('end') ?? ''
    details.location = url.searchParams.get('loc') ?? ''
  } catch {
    // Raw code or legacy payload: only the check-in code is available.
  }

  return details
}

export function resolveCheckInBaseUrl() {
  if (typeof window === 'undefined') return ''

  const { protocol, hostname, port, origin } = window.location
  const isLoopback =
    hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1'
  const lanHost = typeof __SMARTATTEND_LAN_HOST__ === 'string' ? __SMARTATTEND_LAN_HOST__ : ''

  if (isLoopback && lanHost) {
    return `${protocol}//${lanHost}${port ? `:${port}` : ''}/checkin`
  }

  return `${origin}/checkin`
}

export function buildCheckInLink(session, baseUrl) {
  try {
    const url = new URL(baseUrl)
    url.search = ''
    url.hash = ''
    url.searchParams.set('code', session.checkInCode)
    url.searchParams.set('sid', session.id)

    if (session.title) url.searchParams.set('title', session.title)
    if (session.date) url.searchParams.set('date', session.date)
    if (session.startTime) url.searchParams.set('start', session.startTime)
    if (session.endTime) url.searchParams.set('end', session.endTime)
    if (session.location) url.searchParams.set('loc', session.location)

    return url.toString()
  } catch {
    return session.checkInCode
  }
}
