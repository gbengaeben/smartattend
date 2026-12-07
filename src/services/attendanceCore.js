import { ATTENDANCE_METHOD, ATTENDANCE_STATUS } from '../constants/app.js'
import { makeCheckInCode, makeId, makeMemberCode, makeStaffCode } from '../utils/id.js'
import { nowISOString, todayISO } from '../utils/date.js'
import {
  isEmail,
  isNonEmpty,
  validateMemberForm,
  validateSessionForm,
  validateStaffForm
} from '../utils/validation.js'

export class AttendanceError extends Error {
  constructor(message) {
    super(message)
    this.name = 'AttendanceError'
  }
}

export function emptyData() {
  return { members: [], staff: [], sessions: [], attendance: [] }
}

export function normalizeData(data = {}) {
  return {
    members: Array.isArray(data.members) ? data.members : [],
    staff: Array.isArray(data.staff) ? data.staff : [],
    sessions: Array.isArray(data.sessions) ? data.sessions : [],
    attendance: Array.isArray(data.attendance) ? data.attendance : []
  }
}

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase()
}

function normalizeName(value) {
  return String(value ?? '').trim()
}

function firstError(errors) {
  return Object.values(errors)[0]
}

function uniqueCheckInCode(sessions) {
  const taken = new Set(sessions.map(session => session.checkInCode))
  let code = makeCheckInCode()

  while (taken.has(code)) {
    code = makeCheckInCode()
  }

  return code
}

function isValidStatus(status) {
  return Object.values(ATTENDANCE_STATUS).includes(status)
}

function normalizePhoto(value) {
  const photo = String(value ?? '').trim()
  if (!photo) return ''
  if (!photo.startsWith('data:image/')) {
    throw new AttendanceError('Profile photo must be a valid image.')
  }
  if (photo.length > 700000) {
    throw new AttendanceError('Profile photo is too large. Choose a smaller image.')
  }
  return photo
}

export function addMember(data, input) {
  const members = data.members
  const form = {
    name: normalizeName(input.name),
    email: normalizeEmail(input.email),
    department: normalizeName(input.department)
  }

  const errors = validateMemberForm(form, members)
  if (firstError(errors)) throw new AttendanceError(firstError(errors))

  const photo = normalizePhoto(input.photo)
  if (!photo) throw new AttendanceError('Profile photo is required for certification.')

  const member = {
    id: makeId('mem'),
    code: makeMemberCode(members),
    name: form.name,
    email: form.email,
    department: form.department,
    photo,
    status: input.status === 'inactive' ? 'inactive' : 'active',
    createdAt: nowISOString()
  }

  return { data: { ...data, members: [member, ...members] }, value: member }
}

export function updateMember(data, id, patch = {}) {
  const members = data.members
  const existing = members.find(member => member.id === id)

  if (!existing) throw new AttendanceError('Member not found.')
  if (patch.email && !isEmail(patch.email)) throw new AttendanceError('Enter a valid email address.')

  const others = members.filter(member => member.id !== id)
  const nextEmail = normalizeEmail(patch.email ?? existing.email)

  if (others.some(member => normalizeEmail(member.email) === nextEmail)) {
    throw new AttendanceError('A member with this email already exists.')
  }

  const updated = {
    ...existing,
    ...patch,
    id: existing.id,
    email: nextEmail,
    name: normalizeName(patch.name ?? existing.name),
    department: normalizeName(patch.department ?? existing.department),
    photo: patch.photo === undefined ? (existing.photo || '') : normalizePhoto(patch.photo)
  }

  return {
    data: { ...data, members: members.map(member => (member.id === id ? updated : member)) },
    value: updated
  }
}

export function deleteMember(data, id) {
  return {
    data: {
      ...data,
      members: data.members.filter(member => member.id !== id),
      attendance: data.attendance.filter(record => record.memberId !== id)
    },
    value: true
  }
}

export function addStaff(data, input) {
  const staff = data.staff
  const form = {
    name: normalizeName(input.name),
    email: normalizeEmail(input.email),
    title: normalizeName(input.title),
    department: normalizeName(input.department)
  }

  const errors = validateStaffForm(form, staff)
  if (firstError(errors)) throw new AttendanceError(firstError(errors))

  const person = {
    id: makeId('stf'),
    code: makeStaffCode(staff),
    name: form.name,
    email: form.email,
    title: form.title,
    department: form.department,
    photo: normalizePhoto(input.photo),
    createdAt: nowISOString()
  }

  return { data: { ...data, staff: [person, ...staff] }, value: person }
}

export function updateStaff(data, id, patch = {}) {
  const staff = data.staff
  const existing = staff.find(person => person.id === id)

  if (!existing) throw new AttendanceError('Staff member not found.')
  if (patch.email && !isEmail(patch.email)) throw new AttendanceError('Enter a valid email address.')

  const others = staff.filter(person => person.id !== id)
  const nextEmail = normalizeEmail(patch.email ?? existing.email)

  if (others.some(person => normalizeEmail(person.email) === nextEmail)) {
    throw new AttendanceError('A staff member with this email already exists.')
  }

  const updated = {
    ...existing,
    ...patch,
    id: existing.id,
    code: existing.code,
    email: nextEmail,
    name: normalizeName(patch.name ?? existing.name),
    title: normalizeName(patch.title ?? existing.title),
    department: normalizeName(patch.department ?? existing.department),
    photo: patch.photo === undefined ? (existing.photo || '') : normalizePhoto(patch.photo)
  }

  if (!isNonEmpty(updated.name)) throw new AttendanceError('Staff name is required.')
  if (!isNonEmpty(updated.title)) throw new AttendanceError('Job title is required.')
  if (!isNonEmpty(updated.department)) throw new AttendanceError('Department is required.')

  return {
    data: { ...data, staff: staff.map(person => (person.id === id ? updated : person)) },
    value: updated
  }
}

export function deleteStaff(data, id) {
  if (data.sessions.some(session => session.facilitatorId === id)) {
    throw new AttendanceError('This facilitator is assigned to sessions and cannot be removed.')
  }

  return {
    data: { ...data, staff: data.staff.filter(person => person.id !== id) },
    value: true
  }
}

export function createSession(data, input) {
  const sessions = data.sessions
  const form = {
    title: normalizeName(input.title),
    code: String(input.code ?? '').trim().toUpperCase(),
    facilitatorId: input.facilitatorId || '',
    location: normalizeName(input.location),
    date: String(input.date ?? '').trim(),
    startTime: String(input.startTime ?? '').trim(),
    endTime: String(input.endTime ?? '').trim()
  }

  if (!isNonEmpty(form.facilitatorId)) throw new AttendanceError('Select a facilitator for the session.')

  const errors = validateSessionForm(form, sessions)
  if (firstError(errors)) throw new AttendanceError(firstError(errors))

  const session = {
    id: makeId('ses'),
    ...form,
    status: 'scheduled',
    checkInCode: uniqueCheckInCode(sessions),
    createdAt: nowISOString(),
    closedAt: null
  }

  return { data: { ...data, sessions: [session, ...sessions] }, value: session }
}

export function importSession(data, input = {}) {
  const code = String(input?.checkInCode ?? '').trim().toUpperCase()

  if (!code) throw new AttendanceError('A check-in code is required to import a session.')

  const existing = data.sessions.find(
    session => session.checkInCode === code || (input?.id && session.id === input.id)
  )

  if (existing) return { data, value: existing }

  const session = {
    id: input.id || makeId('ses'),
    title: normalizeName(input.title) || 'Shared check-in session',
    code: input.code ? String(input.code).trim().toUpperCase() : 'SHARED',
    facilitatorId: '',
    location: normalizeName(input.location),
    date: input.date || todayISO(),
    startTime: input.startTime || '00:00',
    endTime: input.endTime || '23:59',
    status: 'active',
    checkInCode: code,
    createdAt: nowISOString(),
    closedAt: null
  }

  return { data: { ...data, sessions: [session, ...data.sessions] }, value: session }
}

export function updateSession(data, id, patch = {}) {
  const existing = data.sessions.find(session => session.id === id)

  if (!existing) throw new AttendanceError('Session not found.')

  const updated = { ...existing, ...patch, id: existing.id }

  return {
    data: {
      ...data,
      sessions: data.sessions.map(session => (session.id === id ? updated : session))
    },
    value: updated
  }
}

export function startSession(data, id) {
  const existing = data.sessions.find(session => session.id === id)

  if (!existing) throw new AttendanceError('Session not found.')

  const updated = { ...existing, status: 'active', closedAt: null }

  return {
    data: {
      ...data,
      sessions: data.sessions.map(session => (session.id === id ? updated : session))
    },
    value: updated
  }
}

export function closeSession(data, id) {
  const existing = data.sessions.find(session => session.id === id)

  if (!existing) throw new AttendanceError('Session not found.')

  const updated = { ...existing, status: 'closed', closedAt: nowISOString() }

  return {
    data: {
      ...data,
      sessions: data.sessions.map(session => (session.id === id ? updated : session))
    },
    value: updated
  }
}

export function deleteSession(data, id) {
  return {
    data: {
      ...data,
      sessions: data.sessions.filter(session => session.id !== id),
      attendance: data.attendance.filter(record => record.sessionId !== id)
    },
    value: true
  }
}

export function checkIn(
  data,
  {
    sessionId,
    memberId,
    status = ATTENDANCE_STATUS.PRESENT,
    method = ATTENDANCE_METHOD.QR,
    markedBy = 'Self check-in'
  } = {}
) {
  const session = data.sessions.find(item => item.id === sessionId)
  const member = data.members.find(item => item.id === memberId)

  if (!session) {
    return {
      data,
      value: { ok: false, reason: 'missing-session', message: 'Session not found.' }
    }
  }

  if (!member) {
    return {
      data,
      value: { ok: false, reason: 'missing-member', message: 'Member not found.' }
    }
  }

  if (method === ATTENDANCE_METHOD.QR && session.status !== 'active') {
    return {
      data,
      value: {
        ok: false,
        reason: 'inactive',
        message: 'This session is not accepting check-ins right now.'
      }
    }
  }

  const existing = data.attendance.find(
    record => record.sessionId === sessionId && record.memberId === memberId
  )

  if (existing) {
    if (method === ATTENDANCE_METHOD.QR) {
      return {
        data,
        value: {
          ok: false,
          reason: 'duplicate',
          record: existing,
          message: `${member.name} already has an attendance record for this session.`
        }
      }
    }

    if (existing.status === status && existing.method === method) {
      return { data, value: { ok: true, unchanged: true, record: existing } }
    }

    const updated = { ...existing, status, method }

    return {
      data: {
        ...data,
        attendance: data.attendance.map(record =>
          record.id === existing.id ? updated : record
        )
      },
      value: { ok: true, updated: true, record: updated }
    }
  }

  const record = {
    id: makeId('att'),
    sessionId,
    memberId,
    status,
    method,
    checkedInAt: nowISOString(),
    markedBy
  }

  return {
    data: { ...data, attendance: [record, ...data.attendance] },
    value: { ok: true, record }
  }
}

export function setAttendanceStatus(
  data,
  { sessionId, memberId, status, markedBy } = {}
) {
  if (!isValidStatus(status)) throw new AttendanceError('Invalid attendance status.')

  if (!data.sessions.some(session => session.id === sessionId)) {
    return {
      data,
      value: { ok: false, reason: 'missing-session', message: 'Session not found.' }
    }
  }

  if (!data.members.some(member => member.id === memberId)) {
    return {
      data,
      value: { ok: false, reason: 'missing-member', message: 'Member not found.' }
    }
  }

  const existing = data.attendance.find(
    record => record.sessionId === sessionId && record.memberId === memberId
  )

  if (existing) {
    if (existing.status === status && existing.method === ATTENDANCE_METHOD.MANUAL) {
      return { data, value: { ok: true, unchanged: true, record: existing } }
    }

    const updated = {
      ...existing,
      status,
      method: ATTENDANCE_METHOD.MANUAL,
      markedBy: markedBy || existing.markedBy
    }

    return {
      data: {
        ...data,
        attendance: data.attendance.map(record =>
          record.id === existing.id ? updated : record
        )
      },
      value: { ok: true, updated: true, record: updated }
    }
  }

  const record = {
    id: makeId('att'),
    sessionId,
    memberId,
    status,
    method: ATTENDANCE_METHOD.MANUAL,
    checkedInAt: nowISOString(),
    markedBy: markedBy || 'Manual entry'
  }

  return {
    data: { ...data, attendance: [record, ...data.attendance] },
    value: { ok: true, record }
  }
}
