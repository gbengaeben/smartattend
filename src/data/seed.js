import { addDaysISO, nowISOString, todayISO } from '../utils/date.js'

export function createSeed() {
  const today = todayISO()
  const yesterday = addDaysISO(-1)
  const tomorrow = addDaysISO(1)
  const now = nowISOString()

  const staff = [
    {
      id: 'stf-001',
      code: 'STF-0001',
      name: 'Daniel Mensah',
      email: 'daniel.mensah@smartattend.app',
      title: 'People Operations Facilitator',
      department: 'People Operations',
      createdAt: now
    },
    {
      id: 'stf-002',
      code: 'STF-0002',
      name: 'Chioma Eze',
      email: 'chioma.eze@smartattend.app',
      title: 'HR Manager',
      department: 'Human Resources',
      createdAt: now
    }
  ]

  const members = [
    { id: 'mem-001', code: 'MEM-0001', name: 'Grace Bello', email: 'grace.bello@smartattend.app', department: 'Finance', status: 'active' },
    { id: 'mem-002', code: 'MEM-0002', name: 'Tunde Adeyemi', email: 'tunde.adeyemi@smartattend.app', department: 'Engineering', status: 'active' },
    { id: 'mem-003', code: 'MEM-0003', name: 'Nadia Hassan', email: 'nadia.hassan@smartattend.app', department: 'Marketing', status: 'active' },
    { id: 'mem-004', code: 'MEM-0004', name: 'Kwame Owusu', email: 'kwame.owusu@smartattend.app', department: 'Operations', status: 'active' },
    { id: 'mem-005', code: 'MEM-0005', name: 'Lerato Nkosi', email: 'lerato.nkosi@smartattend.app', department: 'Customer Success', status: 'active' },
    { id: 'mem-006', code: 'MEM-0006', name: 'Femi Balogun', email: 'femi.balogun@smartattend.app', department: 'Engineering', status: 'active' },
    { id: 'mem-007', code: 'MEM-0007', name: 'Aisha Bello', email: 'aisha.bello@smartattend.app', department: 'Legal', status: 'inactive' },
    { id: 'mem-008', code: 'MEM-0008', name: 'Josiah Kimani', email: 'josiah.kimani@smartattend.app', department: 'Finance', status: 'active' }
  ].map(member => ({ ...member, createdAt: now }))

  const sessions = [
    {
      id: 'ses-001',
      title: 'Monthly Safety Briefing',
      code: 'ORG-SAF-01',
      facilitatorId: 'stf-001',
      location: 'Hall A',
      date: today,
      startTime: '09:00',
      endTime: '10:00',
      status: 'active',
      checkInCode: 'A7K2Q9',
      createdAt: now,
      closedAt: null
    },
    {
      id: 'ses-002',
      title: 'Onboarding Workshop',
      code: 'ORG-ONB-02',
      facilitatorId: 'stf-002',
      location: 'Training Room 2',
      date: today,
      startTime: '13:00',
      endTime: '15:00',
      status: 'closed',
      checkInCode: 'B4M8R2',
      createdAt: now,
      closedAt: now
    },
    {
      id: 'ses-003',
      title: 'Quarterly Town Hall',
      code: 'ORG-TWN-03',
      facilitatorId: 'stf-001',
      location: 'Main Auditorium',
      date: tomorrow,
      startTime: '10:00',
      endTime: '11:30',
      status: 'scheduled',
      checkInCode: 'C9T3W5',
      createdAt: now,
      closedAt: null
    },
    {
      id: 'ses-004',
      title: 'Compliance Training',
      code: 'ORG-CMP-04',
      facilitatorId: 'stf-002',
      location: 'Training Room 1',
      date: yesterday,
      startTime: '11:00',
      endTime: '12:00',
      status: 'closed',
      checkInCode: 'D6P1L8',
      createdAt: now,
      closedAt: now
    }
  ]

  const attendanceSeed = [
    ['ses-001', 'mem-001', 'present', 'qr'],
    ['ses-001', 'mem-002', 'present', 'qr'],
    ['ses-001', 'mem-004', 'late', 'manual'],
    ['ses-001', 'mem-006', 'present', 'qr'],
    ['ses-002', 'mem-001', 'present', 'qr'],
    ['ses-002', 'mem-003', 'present', 'manual'],
    ['ses-002', 'mem-005', 'absent', 'manual'],
    ['ses-002', 'mem-006', 'present', 'qr'],
    ['ses-004', 'mem-001', 'present', 'qr'],
    ['ses-004', 'mem-002', 'present', 'qr'],
    ['ses-004', 'mem-003', 'absent', 'manual']
  ]

  const attendance = attendanceSeed.map(([sessionId, memberId, status, method], index) => ({
    id: `att-${String(index + 1).padStart(4, '0')}`,
    sessionId,
    memberId,
    status,
    method,
    checkedInAt: now,
    markedBy: method === 'qr' ? 'Self check-in' : 'Daniel Mensah'
  }))

  return { members, staff, sessions, attendance }
}
