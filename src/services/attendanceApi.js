import { createSeed } from '../data/seed.js'
import {
  addMember,
  addStaff,
  checkIn,
  closeSession,
  createSession,
  deleteMember,
  deleteSession,
  deleteStaff,
  importSession,
  setAttendanceStatus,
  startSession,
  updateMember,
  updateSession,
  updateStaff
} from './attendanceCore.js'
import { readStore, writeStore } from './storage.js'

const KEYS = {
  members: 'members',
  staff: 'staff',
  sessions: 'sessions',
  attendance: 'attendance',
  seeded: 'seeded'
}

function ensureSeeded() {
  if (readStore(KEYS.seeded, false)) return

  const seed = createSeed()
  writeStore(KEYS.members, seed.members)
  writeStore(KEYS.staff, seed.staff)
  writeStore(KEYS.sessions, seed.sessions)
  writeStore(KEYS.attendance, seed.attendance)
  writeStore(KEYS.seeded, true)
}

function snapshot() {
  return {
    members: readStore(KEYS.members, []),
    staff: readStore(KEYS.staff, []),
    sessions: readStore(KEYS.sessions, []),
    attendance: readStore(KEYS.attendance, [])
  }
}

function persist(data) {
  writeStore(KEYS.members, data.members)
  writeStore(KEYS.staff, data.staff)
  writeStore(KEYS.sessions, data.sessions)
  writeStore(KEYS.attendance, data.attendance)
}

function run(mutator, ...args) {
  ensureSeeded()
  const current = snapshot()
  const { data: next, value } = mutator(current, ...args)

  if (next !== current) {
    persist(next)
  }

  return value
}

export const attendanceApi = {
  async loadAll() {
    ensureSeeded()
    return snapshot()
  },

  async addMember(input) {
    return run(addMember, input)
  },

  async updateMember(id, patch) {
    return run(updateMember, id, patch)
  },

  async deleteMember(id) {
    return run(deleteMember, id)
  },

  async addStaff(input) {
    return run(addStaff, input)
  },

  async updateStaff(id, patch) {
    return run(updateStaff, id, patch)
  },

  async deleteStaff(id) {
    return run(deleteStaff, id)
  },

  async createSession(input) {
    return run(createSession, input)
  },

  async importSession(input) {
    return run(importSession, input)
  },

  async updateSession(id, patch) {
    return run(updateSession, id, patch)
  },

  async startSession(id) {
    return run(startSession, id)
  },

  async closeSession(id) {
    return run(closeSession, id)
  },

  async deleteSession(id) {
    return run(deleteSession, id)
  },

  async checkIn(payload) {
    return run(checkIn, payload)
  },

  async setAttendanceStatus(payload) {
    return run(setAttendanceStatus, payload)
  }
}
