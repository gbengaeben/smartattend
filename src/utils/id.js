const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function randomInt(max) {
  return Math.floor(Math.random() * max)
}

export function makeId(prefix) {
  const time = Date.now().toString(36)
  const random = Math.random().toString(36).slice(2, 6)
  return `${prefix}-${time}${random}`
}

export function makeCheckInCode(length = 6) {
  let code = ''

  for (let index = 0; index < length; index += 1) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
  }

  return code
}

export function makeMemberCode(members = []) {
  const numbers = members
    .map(member => Number.parseInt(String(member.code).replace(/\D/g, ''), 10))
    .filter(number => Number.isFinite(number))

  const next = (numbers.length ? Math.max(...numbers) : 0) + 1
  return `MEM-${String(next).padStart(4, '0')}`
}

export function makeStaffCode(staff = []) {
  const numbers = staff
    .map(person => Number.parseInt(String(person.code).replace(/\D/g, ''), 10))
    .filter(number => Number.isFinite(number))

  const next = (numbers.length ? Math.max(...numbers) : 0) + 1
  return `STF-${String(next).padStart(4, '0')}`
}
