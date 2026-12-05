import { useMemo, useState } from 'react'
import { useData } from '../../hooks/useData'
import { useNow } from '../../hooks/useNow'
import { formatDate, timeRange } from '../../utils/date'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import Modal from '../ui/Modal'
import StatCard from '../ui/StatCard'
import QrPanel from '../sessions/QrPanel'

export default function DashboardPage({ onNavigate }) {
  const { data, status, error } = useData()
  const { today } = useNow()
  const [search, setSearch] = useState('')
  const [qrSessionId, setQrSessionId] = useState('')

  const { sessions, attendance, members, staff } = data

  const staffById = useMemo(
    () => new Map(staff.map(person => [person.id, person])),
    [staff]
  )

  const todaySessions = useMemo(
    () =>
      sessions
        .filter(session => session.date === today)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [sessions, today]
  )

  const todaySessionIds = useMemo(
    () => new Set(todaySessions.map(session => session.id)),
    [todaySessions]
  )

  const todayRecords = useMemo(
    () => attendance.filter(record => todaySessionIds.has(record.sessionId)),
    [attendance, todaySessionIds]
  )

  const presentRecords = todayRecords.filter(
    record => record.status === 'present' || record.status === 'late'
  )

  const checkedInMembers = new Set(presentRecords.map(record => record.memberId)).size
  const attendanceRate = todayRecords.length
    ? Math.round((presentRecords.length / todayRecords.length) * 100)
    : 0
  const activeSessions = todaySessions.filter(session => session.status === 'active')
  const qrSession = sessions.find(session => session.id === qrSessionId) ?? null

  const filteredSessions = todaySessions.filter(session => {
    const facilitator = staffById.get(session.facilitatorId)
    return `${session.title} ${session.code} ${session.location} ${facilitator?.name ?? ''}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  })

  function checkInCount(sessionId) {
    return todayRecords.filter(
      record =>
        record.sessionId === sessionId &&
        (record.status === 'present' || record.status === 'late')
    ).length
  }

  if (status === 'loading') {
    return <p className="page-loading">Loading your dashboard…</p>
  }

  return (
    <div className="page-stack">
      {error ? <p className="notice notice--danger" role="alert">{error}</p> : null}

      <section className="hero-card">
        <div>
          <p className="eyebrow">Operations overview</p>
          <h2>Keep every session accounted for.</h2>
          <p>
            {activeSessions.length
              ? `${activeSessions.length} session${activeSessions.length > 1 ? 's are' : ' is'} live right now. Share the check-in code and watch attendance update in real time.`
              : 'No live sessions right now. Start a scheduled session to open QR check-in for your members.'}
          </p>
        </div>
        <div className="hero-card__actions">
          {activeSessions.length ? (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setQrSessionId(activeSessions[0].id)}
            >
              Show check-in QR
            </button>
          ) : null}
          <button
            type="button"
            className={activeSessions.length ? 'btn btn--ghost' : 'btn btn--primary'}
            onClick={() => onNavigate('sessions')}
          >
            {activeSessions.length ? 'Manage sessions' : 'Start a session'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => onNavigate('reports')}>
            View reports
          </button>
        </div>
      </section>

      <section className="stat-grid">
        <StatCard
          label="Attendance rate"
          value={`${attendanceRate}%`}
          hint={`${presentRecords.length} present of ${todayRecords.length} marked today`}
          icon="◔"
          tone="primary"
        />
        <StatCard
          label="Checked in today"
          value={checkedInMembers}
          hint={`${members.length} members on the roster`}
          icon="✓"
          tone="success"
        />
        <StatCard
          label="Tracked sessions"
          value={todaySessions.length}
          hint={`${activeSessions.length} live · ${todaySessions.length - activeSessions.length} closed or scheduled`}
          icon="◷"
          tone="info"
        />
        <StatCard
          label="Roster size"
          value={members.length}
          hint={`${members.filter(member => member.status === 'active').length} active members`}
          icon="☰"
          tone="neutral"
        />
      </section>

      <section className="panel">
        <header className="panel__header">
          <div>
            <h2>Today&apos;s sessions</h2>
            <p>{formatDate(today)} · {todaySessions.length} scheduled</p>
          </div>
          <input
            type="search"
            className="search-input"
            placeholder="Search by course code or title…"
            value={search}
            onChange={event => setSearch(event.target.value)}
            aria-label="Search today's sessions"
          />
        </header>

        {filteredSessions.length === 0 ? (
          <EmptyState
            icon="◷"
            title={todaySessions.length ? 'No sessions match your search' : 'No sessions today'}
            message={
              todaySessions.length
                ? 'Try a different course code, title, or facilitator name.'
                : 'Create a session to begin tracking attendance for today.'
            }
            action={
              <button type="button" className="btn btn--primary btn--small" onClick={() => onNavigate('sessions')}>
                Go to sessions
              </button>
            }
          />
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Session</th>
                  <th>Time</th>
                  <th>Facilitator</th>
                  <th>Status</th>
                  <th>Check-ins</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filteredSessions.map(session => {
                  const facilitator = staffById.get(session.facilitatorId)
                  const checkedIn = checkInCount(session.id)

                  return (
                    <tr key={session.id}>
                      <td>
                        <div className="cell-stack">
                          <strong>{session.title}</strong>
                          <span className="muted">{session.code} · {session.location || 'No location'}</span>
                        </div>
                      </td>
                      <td>{timeRange(session.startTime, session.endTime)}</td>
                      <td>{facilitator?.name ?? 'Unassigned'}</td>
                      <td><Badge value={session.status} /></td>
                      <td>
                        <div className="progress-cell">
                          <span>{checkedIn}/{members.length}</span>
                          <span className="progress-track" aria-hidden="true">
                            <span
                              className="progress-fill"
                              style={{ width: `${members.length ? Math.min(100, Math.round((checkedIn / members.length) * 100)) : 0}%` }}
                            />
                          </span>
                        </div>
                      </td>
                      <td className="cell-actions">
                        <div className="inline-actions inline-actions--end">
                          {session.status === 'active' ? (
                            <button
                              type="button"
                              className="btn btn--primary btn--small"
                              onClick={() => setQrSessionId(session.id)}
                            >
                              Show QR
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="btn btn--ghost btn--small"
                            onClick={() => onNavigate('sessions')}
                          >
                            Manage
                          </button>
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

      {activeSessions.length ? (
        <section className="live-strip">
          {activeSessions.map(session => (
            <div key={session.id} className="live-strip__item">
              <span className="live-dot" aria-hidden="true" />
              <div>
                <strong>{session.title}</strong>
                <span>{session.code} · check-in code</span>
              </div>
              <code className="code-chip">{session.checkInCode}</code>
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={() => setQrSessionId(session.id)}
              >
                Show QR
              </button>
            </div>
          ))}
        </section>
      ) : null}

      <p className="muted small-note">
        Aggregate of {todaySessions.length} session{todaySessions.length === 1 ? '' : 's'} on {formatDate(today)}.
      </p>

      {qrSession ? (
        <Modal
          title="Session check-in QR"
          subtitle={`${qrSession.title} · ${qrSession.code}`}
          onClose={() => setQrSessionId('')}
        >
          <QrPanel key={qrSession.id} session={qrSession} />
        </Modal>
      ) : null}
    </div>
  )
}
