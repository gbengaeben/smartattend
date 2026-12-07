import { useEffect, useState } from 'react'
import { DataContext } from './DataContext'
import { dataApi } from '../services/dataApi'

const EMPTY_DATA = { members: [], staff: [], sessions: [], attendance: [] }

export default function DataProvider({ children }) {
  const [data, setData] = useState(EMPTY_DATA)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [source, setSource] = useState('local')

  useEffect(() => {
    let active = true

    dataApi
      .loadAll()
      .then(async next => {
        const resolvedSource = await dataApi.getSource()
        if (!active) return
        setData(next)
        setSource(resolvedSource)
        setStatus('ready')
      })
      .catch(loadError => {
        if (!active) return
        setError(loadError?.message || 'Could not load attendance data.')
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (source !== 'api') return undefined

    let active = true
    let inFlight = false

    async function sync() {
      if (inFlight) return
      inFlight = true

      try {
        const next = await dataApi.loadAll()
        if (active) setData(next)
      } catch {
        // Keep the last known data; a later poll or user action can recover.
      } finally {
        inFlight = false
      }
    }

    const interval = setInterval(sync, 10000)

    function onFocus() {
      sync()
    }

    function onVisibility() {
      if (document.visibilityState === 'visible') sync()
    }

    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      active = false
      clearInterval(interval)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [source])

  async function refresh() {
    const next = await dataApi.loadAll()
    const resolvedSource = await dataApi.getSource()
    setData(next)
    setSource(resolvedSource)
    setStatus('ready')
    return next
  }

  async function run(action) {
    const result = await action()
    await refresh()
    return result
  }

  const value = {
    data,
    status,
    error,
    source,
    refresh,
    addMember: input => run(() => dataApi.addMember(input)),
    updateMember: (id, patch) => run(() => dataApi.updateMember(id, patch)),
    deleteMember: id => run(() => dataApi.deleteMember(id)),
    addStaff: input => run(() => dataApi.addStaff(input)),
    updateStaff: (id, patch) => run(() => dataApi.updateStaff(id, patch)),
    deleteStaff: id => run(() => dataApi.deleteStaff(id)),
    createSession: input => run(() => dataApi.createSession(input)),
    importSession: input => run(() => dataApi.importSession(input)),
    updateSession: (id, patch) => run(() => dataApi.updateSession(id, patch)),
    startSession: id => run(() => dataApi.startSession(id)),
    closeSession: id => run(() => dataApi.closeSession(id)),
    deleteSession: id => run(() => dataApi.deleteSession(id)),
    checkIn: payload => run(() => dataApi.checkIn(payload)),
    setAttendanceStatus: payload => run(() => dataApi.setAttendanceStatus(payload))
  }

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}
