const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

export function isEmail(value) {
  return EMAIL_PATTERN.test(String(value).trim())
}

export function isNonEmpty(value) {
  return String(value ?? '').trim().length > 0
}

export function isTime(value) {
  return TIME_PATTERN.test(String(value).trim())
}

export function validateMemberForm(form, members = []) {
  const errors = {}
  const name = String(form.name ?? '').trim()
  const email = String(form.email ?? '').trim().toLowerCase()
  const department = String(form.department ?? '').trim()
  const photo = String(form.photo ?? '').trim()

  if (!name) errors.name = 'Full name is required.'
  else if (name.length < 2) errors.name = 'Name must be at least 2 characters.'

  if (!email) errors.email = 'Email address is required.'
  else if (!isEmail(email)) errors.email = 'Enter a valid email address.'
  else if (members.some(member => String(member.email).toLowerCase() === email)) {
    errors.email = 'A member with this email already exists.'
  }

  if (!department) errors.department = 'Department or team is required.'
  if (!photo) errors.photo = 'Profile photo is required for certification.'

  return errors
}

export function validateStaffForm(form, staff = []) {
  const errors = {}
  const name = String(form.name ?? '').trim()
  const email = String(form.email ?? '').trim().toLowerCase()
  const title = String(form.title ?? '').trim()
  const department = String(form.department ?? '').trim()

  if (!name) errors.name = 'Full name is required.'
  else if (name.length < 2) errors.name = 'Name must be at least 2 characters.'

  if (!email) errors.email = 'Email address is required.'
  else if (!isEmail(email)) errors.email = 'Enter a valid email address.'
  else if (staff.some(person => String(person.email).toLowerCase() === email)) {
    errors.email = 'A staff record with this email already exists.'
  }

  if (!title) errors.title = 'Job title is required.'
  if (!department) errors.department = 'Department is required.'

  return errors
}

export function validateSessionForm(form, sessions = []) {
  const errors = {}
  const title = String(form.title ?? '').trim()
  const code = String(form.code ?? '').trim().toUpperCase()
  const date = String(form.date ?? '').trim()
  const startTime = String(form.startTime ?? '').trim()
  const endTime = String(form.endTime ?? '').trim()

  if (!title) errors.title = 'Session title is required.'
  if (!code) errors.code = 'Session code is required.'
  else if (
    sessions.some(
      session =>
        String(session.code).toUpperCase() === code &&
        session.date === date &&
        session.id !== form.id
    )
  ) {
    errors.code = 'A session with this code already exists on that date.'
  }

  if (!date) errors.date = 'Date is required.'
  if (!startTime) errors.startTime = 'Start time is required.'
  else if (!isTime(startTime)) errors.startTime = 'Use a valid HH:MM time.'

  if (!endTime) errors.endTime = 'End time is required.'
  else if (!isTime(endTime)) errors.endTime = 'Use a valid HH:MM time.'

  if (isTime(startTime) && isTime(endTime) && startTime >= endTime) {
    errors.endTime = 'End time must be after start time.'
  }

  return errors
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0
}
