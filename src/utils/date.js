export function todayISO() {
  return new Date().toLocaleDateString('en-CA')
}

export function addDaysISO(days, from = new Date()) {
  const date = new Date(from)
  date.setDate(date.getDate() + days)
  return date.toLocaleDateString('en-CA')
}

export function nowISOString() {
  return new Date().toISOString()
}

export function formatDate(value) {
  if (!value) return '—'

  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

export function formatDateTime(value) {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit'
  })
}

export function formatTime(value) {
  if (!value) return '—'

  const [hours, minutes] = String(value).split(':').map(Number)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value

  const date = new Date()
  date.setHours(hours, minutes, 0, 0)

  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit'
  })
}

export function timeRange(start, end) {
  if (!start && !end) return '—'
  return `${formatTime(start)} – ${formatTime(end)}`
}

export function formatClock(value) {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit'
  })
}
