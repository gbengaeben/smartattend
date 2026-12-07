import { APP_CONFIG } from '../constants/config.js'
import { apiClient } from './apiClient.js'
import { attendanceApi } from './attendanceApi.js'

let driverPromise = null

async function resolveDriver() {
  const requested = String(APP_CONFIG.storageDriver || 'auto').toLowerCase()

  if (requested === 'local') return { id: 'local', api: attendanceApi }
  if (requested === 'api') return { id: 'api', api: apiClient }

  const available = await apiClient.health()
  return available ? { id: 'api', api: apiClient } : { id: 'local', api: attendanceApi }
}

function getDriver() {
  if (!driverPromise) {
    driverPromise = resolveDriver()
  }

  return driverPromise
}

function call(method) {
  return async (...args) => {
    const { api } = await getDriver()
    return api[method](...args)
  }
}

export const dataApi = {
  async getSource() {
    const { id } = await getDriver()
    return id
  },

  loadAll: call('loadAll'),
  addMember: call('addMember'),
  updateMember: call('updateMember'),
  deleteMember: call('deleteMember'),
  addStaff: call('addStaff'),
  updateStaff: call('updateStaff'),
  deleteStaff: call('deleteStaff'),
  createSession: call('createSession'),
  importSession: call('importSession'),
  updateSession: call('updateSession'),
  startSession: call('startSession'),
  closeSession: call('closeSession'),
  deleteSession: call('deleteSession'),
  checkIn: call('checkIn'),
  setAttendanceStatus: call('setAttendanceStatus')
}
