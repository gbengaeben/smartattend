import { useMemo, useState } from 'react'
import { ATTENDANCE_STATUS } from '../../constants/app'
import { useAuth } from '../../hooks/useAuth'
import { useData } from '../../hooks/useData'
import { formatDate, formatDateTime, timeRange } from '../../utils/date'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import Notice from '../ui/Notice'
import QrPanel from './QrPanel'

const STATUS_ACTIONS = [
  { value: ATTENDANCE_STATUS.PRESENT, label: 'Present' },
  { value: ATTENDANCE_STATUS.LATE, label: 'Late' },
  { value: ATTENDANCE_STATUS.ABSENT, label: 'Absent' },
  { value: ATTENDANCE_STATUS.EXCUSED, label: 'Excused' }
]

export default function SessionDetail({ sessionId, onBack }) {
  const { data, startSession, closeSession, deleteSession, setAttendanceStatus } = useData()
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState(null)
  const [busyMemberId, setBusyMemberId] = useState('')
  const [sessionBusy, setSessionBusy] = useState(false)

  const session = data.sessions.find(item => item.id === sessionId)
  const facilitator = session
    ? data.staff.find(person => person.id === session.facilitatorId)
    : null

  const records = useMemo(
    () => data.attendance.filter(record => record.sessionId === sessionId),
    [data.attendance, sessionId]
  )

  const recordByMember = useMemo(
    () => new Map(records.map(record => [record.memberId, record])),
    [records]
  )

  const filteredMembers = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return data.members

    return data.members.filter(member =>
      `${member.name} ${member.code} ${member.email} ${member.department}`
        .toLowerCase()
        .includes(term)
    )
  }, [data.members, search])

  const presentCount = records.filter(
    record => record.status === ATTENDANCE_STATUS.PRESENT || record.status === ATTENDANCE_STATUS.LATE
  ).length
  const absentCount = records.filter(record => record.status === ATTENDANCE_STATUS.ABSENT).length
  const notMarkedCount = Math.max(0, data.members.length - records.length)
  const canDelete = user.role === 'admin'

  if (!session) {
    return (
      <EmptyState
        icon="◷"
        title="Session not found"
        message="This session may have been removed."
        action={<button type="button" className="btn btn--primary btn--small" onClick={onBack}>Back to sessions</button>}
      />
    )
  }

  async function handleSessionAction(action) {
    setSessionBusy(true)
    setNotice(null)

    try {
      if (action === 'start') {
        await startSession(session.id)
        setNotice({ tone: 'success', message: 'Session is live. QR check-in is now open.' })
      } else {
        await closeSession(session.id)
        setNotice({ tone: 'success', message: 'Session closed. Attendance is now locked.' })
      }
    } catch (error) {
      setNotice({ tone: 'danger', message: error.message })
    } finally {
      setSessionBusy(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${session.title}" and all of its attendance records?`)) return

    try {
      await deleteSession(session.id)
      onBack()
    } catch (error) {
      setNotice({ tone: 'danger', message: error.message })
    }
  }

  async function markStatus(member, status) {
    setBusyMemberId(member.id)
    setNotice(null)

    try {
      const result = await setAttendanceStatus({
        sessionId: session.id,
        memberId: member.id,
        status,
        markedBy: user.name
      })

      if (!result?.ok) {
        setNotice({ tone: 'danger', message: result?.message || 'Could not update attendance.' })
      } else if (result.unchanged) {
        setNotice({ tone: 'info', message: `${member.name} is already marked ${status}.` })
      } else {
        setNotice({ tone: 'success', message: `${member.name} marked ${status}.` })
      }
    } catch (error) {
      setNotice({ tone: 'danger', message: error.message })
    } finally {
      setBusyMemberId('')
    }
  }

  async function markAllPresent() {
    const pending = data.members.filter(member => {
      const record = recordByMember.get(member.id)
      return !record || record.status !== ATTENDANCE_STATUS.PRESENT
    })

    if (pending.length === 0) {
      setNotice({ tone: 'info', message: 'Everyone on the roster is already marked present.' })
      return
    }

    setBusyMemberId('all')
    setNotice(null)

    try {
      for (const member of pending) {
        await setAttendanceStatus({
          sessionId: session.id,
          memberId: member.id,
          status: ATTENDANCE_STATUS.PRESENT,
          markedBy: user.name
        })
      }

      setNotice({ tone: 'success', message: `Marked ${pending.length} member${pending.length > 1 ? 's' : ''} present.` })
    } catch (error) {
      setNotice({ tone: 'danger', message: error.message })
    } finally {
      setBusyMemberId('')
    }
  }

  return (
    <div className="page-stack">
      <button type="button" className="link-back" onClick={onBack}>
        ← All sessions
      </button>

      <section className="session-hero">
        <div className="session-hero__main">
          <div className="session-hero__meta">
            <Badge value={session.status} />
            <span className="muted">{session.code}</span>
          </div>
          <h2>{session.title}</h2>
          <p>{formatDate(session.date)} · {timeRange(session.startTime, session.endTime)}</p>
          <p className="muted">
            {session.location || 'No location set'} · Facilitator: {facilitator?.name ?? 'Unassigned'}
          </p>
        </div>

        <div className="session-hero__actions">
          {session.status === 'active' ? (
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => handleSessionAction('close')}
              disabled={sessionBusy}
            >
              {sessionBusy ? 'Closing…' : 'Close session'}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => handleSessionAction('start')}
              disabled={sessionBusy}
            >
              {sessionBusy ? 'Starting…' : session.status === 'closed' ? 'Reopen session' : 'Start session'}
            </button>
          )}

          {canDelete ? (
            <button type="button" className="btn btn--ghost btn--danger-text" onClick={handleDelete}>
              Delete
            </button>
          ) : null}
        </div>
      </section>

      <Notice tone={notice?.tone}>{notice?.message}</Notice>

      <section className="stat-grid stat-grid--compact">
        <div className="mini-stat">
          <span>Checked in</span>
          <strong>{presentCount}</strong>
        </div>
        <div className="mini-stat">
          <span>Absent</span>
          <strong>{absentCount}</strong>
        </div>
        <div className="mini-stat">
          <span>Not marked</span>
          <strong>{notMarkedCount}</strong>
        </div>
        <div className="mini-stat">
          <span>Roster size</span>
          <strong>{data.members.length}</strong>
        </div>
      </section>

      <div className="session-detail__grid">
        <QrPanel key={session.id} session={session} />

        <section className="panel">
          <header className="panel__header panel__header--stack">
            <div>
              <h2>Attendance register</h2>
              <p>Manual override updates the record instantly.</p>
            </div>
            <div className="inline-actions">
              <input
                type="search"
                className="search-input"
                placeholder="Search members…"
                value={search}
                onChange={event => setSearch(event.target.value)}
                aria-label="Search members in this session"
              />
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={markAllPresent}
                disabled={busyMemberId === 'all' || data.members.length === 0}
              >
                {busyMemberId === 'all' ? 'Marking…' : 'Mark all present'}
              </button>
            </div>
          </header>

          {data.members.length === 0 ? (
            <EmptyState
              icon="☰"
              title="No members on the roster"
              message="Add members under Roster before taking attendance."
            />
          ) : filteredMembers.length === 0 ? (
            <EmptyState icon="◌" title="No members match your search" message="Try a name, code, or department." />
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Source</th>
                    <th>Mark attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map(member => {
                    const record = recordByMember.get(member.id)
                    const isBusy = busyMemberId === member.id

                    return (
                      <tr key={member.id}>
                        <td>
                          <div className="cell-stack">
                            <strong>{member.name}</strong>
                            <span className="muted">{member.code}</span>
                          </div>
                        </td>
                        <td>{member.department}</td>
                        <td>
                          <Badge value={record?.status ?? 'not-marked'} />
                          {record ? (
                            <span className="cell-time">{formatDateTime(record.checkedInAt)}</span>
                          ) : null}
                        </td>
                        <td>
                          {record ? <Badge value={record.method} /> : <span className="muted">—</span>}
                        </td>
                        <td>
                          <div className="status-actions">
                            {STATUS_ACTIONS.map(action => (
                              <button
                                key={action.value}
                                type="button"
                                className={`chip-button chip-button--${action.value} ${record?.status === action.value ? 'is-active' : ''}`}
                                onClick={() => markStatus(member, action.value)}
                                disabled={isBusy}
                              >
                                {action.label}
                              </button>
                            ))}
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
      </div>
    </div>
  )
}
