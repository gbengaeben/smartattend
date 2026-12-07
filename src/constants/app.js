export const ROLES = {
  ADMIN: 'admin',
  FACILITATOR: 'facilitator',
  MEMBER: 'member'
}

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Administrator',
  [ROLES.FACILITATOR]: 'Facilitator',
  [ROLES.MEMBER]: 'Member'
}

export const SESSION_STATUS = {
  SCHEDULED: 'scheduled',
  ACTIVE: 'active',
  CLOSED: 'closed'
}

export const ATTENDANCE_STATUS = {
  PRESENT: 'present',
  ABSENT: 'absent',
  LATE: 'late',
  EXCUSED: 'excused'
}

export const ATTENDANCE_METHOD = {
  QR: 'qr',
  MANUAL: 'manual'
}

export const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: '▦', roles: [ROLES.ADMIN, ROLES.FACILITATOR] },
  { key: 'sessions', label: 'Sessions', icon: '◷', roles: [ROLES.ADMIN, ROLES.FACILITATOR] },
  { key: 'roster', label: 'Roster', icon: '☰', roles: [ROLES.ADMIN, ROLES.FACILITATOR] },
  { key: 'reports', label: 'Reports', icon: '▤', roles: [ROLES.ADMIN, ROLES.FACILITATOR] },
  { key: 'checkin', label: 'Check-In', icon: '✓', roles: [ROLES.MEMBER] },
  { key: 'reports', label: 'My History', icon: '▤', roles: [ROLES.MEMBER] }
]

export const DEMO_USERS = [
  {
    id: 'usr-admin',
    name: 'Fakiyesi Ebenezer Gbenga',
    email: 'admin@smartattend.app',
    role: ROLES.ADMIN,
    title: 'Operations Administrator'
  },
  {
    id: 'usr-facilitator',
    name: 'Daniel Mensah',
    email: 'facilitator@smartattend.app',
    role: ROLES.FACILITATOR,
    title: 'People Operations Facilitator',
    staffId: 'stf-001'
  },
  {
    id: 'usr-member',
    name: 'Grace Bello',
    email: 'member@smartattend.app',
    role: ROLES.MEMBER,
    title: 'Finance Team',
    memberId: 'mem-001'
  }
]

export function navItemsForRole(role) {
  const seen = new Set()
  return NAV_ITEMS.filter(item => {
    if (!item.roles.includes(role) || seen.has(item.key)) return false
    seen.add(item.key)
    return true
  })
}
