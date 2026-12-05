import { useMemo, useState } from 'react'
import { useData } from '../../hooks/useData'
import { formatDate, timeRange } from '../../utils/date'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import Modal from '../ui/Modal'
import Notice from '../ui/Notice'
import SessionDetail from './SessionDetail'
import SessionForm from './SessionForm'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Live' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'closed', label: 'Closed' }
]

export default function SessionsPage() {
  const { data, status, startSession, closeSession } = useData()
  const [selectedId, setSelectedId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState('')
  const [notice, setNotice] = useState(null)

  const staffById = useMemo(
    () => new Map(data.staff.map(person => [person.id, person])),
    [data.staff]
  )

  const checkInCounts = useMemo(() => {
    const counts = new Map()

    data.attendance.forEach(record => {
      if (record.status !== 'present' && record.status !== 'late') return
      counts.set(record.sessionId, (counts.get(record.sessionId) ?? 0) + 1)
    })

    return counts
  }, [data.attendance])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()

    return [...data.sessions]
      .filter(session => (filter === 'all' ? true : session.status === filter))
      .filter(session => {
        if (!term) return true
        const facilitator = staffById.get(session.facilitatorId)
        return `${session.title} ${session.code} ${session.location} ${facilitator?.name ?? ''}`
          .toLowerCase()
          .includes(term)
      })
      .sort((a, b) => `${b.date}${b.startTime}`.localeCompare(`${a.date}${a.startTime}`))
  }, [data.sessions, filter, search, staffById])

  const counts = useMemo(
    () => ({
      total: data.sessions.length,
      active: data.sessions.filter(session => session.status === 'active').length,
      scheduled: data.sessions.filter(session => session.status === 'scheduled').length,
      closed: data.sessions.filter(session => session.status === 'closed').length
    }),
    [data.sessions]
  )

  async function quickAction(session, action) {
    setBusyId(session.id)
    setNotice(null)

    try {
      if (action === 'start') {
        await startSession(session.id)
        setNotice({ tone: 'success', message: `${session.title} is now live.` })
      } else {
        await closeSession(session.id)
        setNotice({ tone: 'success', message: `${session.title} has been closed.` })
      }
    } catch (error) {
      setNotice({ tone: 'danger', message: error.message })
    } finally {
      setBusyId('')
    }
  }

  if (status === 'loading') {
    return <p className="page-loading">Loading sessions…</p>
  }

  if (selectedId) {
    return <SessionDetail sessionId={selectedId} onBack={() => setSelectedId('')} />
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="eyebrow">Session control</p>
          <h2>Plan, open, and close attendance sessions.</h2>
          <p>Each session gets a unique check-in code that members can use while it is live.</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => setShowForm(true)}>
          + New session
        </button>
      </section>

      <Notice tone={notice?.tone}>{notice?.message}</Notice>

      <section className="stat-grid stat-grid--compact">
        <div className="mini-stat"><span>Total</span><strong>{counts.total}</strong></div>
        <div className="mini-stat"><span>Live</span><strong>{counts.active}</strong></div>
        <div className="mini-stat"><span>Scheduled</span><strong>{counts.scheduled}</strong></div>
        <div className="mini-stat"><span>Closed</span><strong>{counts.closed}</strong></div>
      </section>

      <section className="panel">
        <header className="panel__header panel__header--stack">
          <div className="filter-tabs" role="tablist" aria-label="Filter sessions">
            {FILTERS.map(option => (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={filter === option.value}
                className={filter === option.value ? 'filter-tab is-active' : 'filter-tab'}
                onClick={() => setFilter(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            className="search-input"
            placeholder="Search by title, code, location, or facilitator…"
            value={search}
            onChange={event => setSearch(event.target.value)}
            aria-label="Search sessions"
          />
        </header>

        {filtered.length === 0 ? (
          <EmptyState
            icon="◷"
            title={data.sessions.length ? 'No sessions match this view' : 'No sessions yet'}
            message={
              data.sessions.length
                ? 'Change the filter or clear your search to see more sessions.'
                : 'Create your first session to generate a check-in code.'
            }
            action={
              <button type="button" className="btn btn--primary btn--small" onClick={() => setShowForm(true)}>
                Create session
              </button>
            }
          />
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Session</th>
                  <th>Schedule</th>
                  <th>Facilitator</th>
                  <th>Status</th>
                  <th>Check-ins</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.map(session => {
                  const facilitator = staffById.get(session.facilitatorId)
                  const isBusy = busyId === session.id

                  return (
                    <tr key={session.id}>
                      <td>
                        <div className="cell-stack">
                          <button
                            type="button"
                            className="link-button"
                            onClick={() => setSelectedId(session.id)}
                          >
                            {session.title}
                          </button>
                          <span className="muted">{session.code} · {session.location || 'No location'}</span>
                        </div>
                      </td>
                      <td>
                        <div className="cell-stack">
                          <span>{formatDate(session.date)}</span>
                          <span className="muted">{timeRange(session.startTime, session.endTime)}</span>
                        </div>
                      </td>
                      <td>{facilitator?.name ?? 'Unassigned'}</td>
                      <td><Badge value={session.status} /></td>
                      <td>{checkInCounts.get(session.id) ?? 0}</td>
                      <td>
                        <div className="inline-actions">
                          <button
                            type="button"
                            className="btn btn--ghost btn--small"
                            onClick={() => setSelectedId(session.id)}
                          >
                            Open
                          </button>
                          {session.status === 'active' ? (
                            <button
                              type="button"
                              className="btn btn--danger btn--small"
                              onClick={() => quickAction(session, 'close')}
                              disabled={isBusy}
                            >
                              {isBusy ? 'Closing…' : 'Close'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn--primary btn--small"
                              onClick={() => quickAction(session, 'start')}
                              disabled={isBusy}
                            >
                              {isBusy ? 'Starting…' : session.status === 'closed' ? 'Reopen' : 'Start'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showForm ? (
        <Modal
          title="Create a session"
          subtitle="A unique check-in code is generated automatically."
          onClose={() => setShowForm(false)}
        >
          <SessionForm onClose={() => setShowForm(false)} />
        </Modal>
      ) : null}
    </div>
  )
}
