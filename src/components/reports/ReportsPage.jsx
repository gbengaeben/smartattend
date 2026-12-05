import { useMemo, useState } from 'react'
import { useData } from '../../hooks/useData'
import { downloadCsv, timestampedFilename, toCsv } from '../../utils/csv'
import { formatDate, formatDateTime } from '../../utils/date'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'present', label: 'Present' },
  { value: 'late', label: 'Late' },
  { value: 'absent', label: 'Absent' },
  { value: 'excused', label: 'Excused' }
]

const CSV_COLUMNS = [
  { key: 'sessionDate', label: 'Date' },
  { key: 'sessionCode', label: 'Session code' },
  { key: 'sessionTitle', label: 'Session' },
  { key: 'memberCode', label: 'Member code' },
  { key: 'memberName', label: 'Member' },
  { key: 'department', label: 'Department' },
  { key: 'status', label: 'Status' },
  { key: 'method', label: 'Method' },
  { key: 'checkedInAt', label: 'Checked in at' },
  { key: 'markedBy', label: 'Marked by' }
]

export default function ReportsPage({ scopeToMemberId = '' }) {
  const { data, status } = useData()
  const [sessionId, setSessionId] = useState('')
  const [memberId, setMemberId] = useState('')
  const [attendanceStatus, setAttendanceStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const scoped = Boolean(scopeToMemberId)

  const sessionById = useMemo(
    () => new Map(data.sessions.map(session => [session.id, session])),
    [data.sessions]
  )

  const memberById = useMemo(
    () => new Map(data.members.map(member => [member.id, member])),
    [data.members]
  )

  const rows = useMemo(() => {
    return data.attendance
      .map(record => {
        const session = sessionById.get(record.sessionId)
        const member = memberById.get(record.memberId)

        return {
          ...record,
          sessionDate: session?.date ?? '',
          sessionCode: session?.code ?? '',
          sessionTitle: session?.title ?? 'Unknown session',
          memberName: member?.name ?? 'Unknown member',
          memberCode: member?.code ?? '—',
          department: member?.department ?? '—'
        }
      })
      .filter(row => {
        if (scopeToMemberId && row.memberId !== scopeToMemberId) return false
        if (sessionId && row.sessionId !== sessionId) return false
        if (memberId && row.memberId !== memberId) return false
        if (attendanceStatus && row.status !== attendanceStatus) return false
        if (from && row.sessionDate < from) return false
        if (to && row.sessionDate > to) return false
        return true
      })
      .sort((a, b) => String(b.checkedInAt).localeCompare(String(a.checkedInAt)))
  }, [data.attendance, sessionById, memberById, scopeToMemberId, sessionId, memberId, attendanceStatus, from, to])

  const presentCount = rows.filter(row => row.status === 'present' || row.status === 'late').length
  const absentCount = rows.filter(row => row.status === 'absent').length
  const rate = rows.length ? Math.round((presentCount / rows.length) * 100) : 0

  const hasFilters = Boolean(sessionId || memberId || attendanceStatus || from || to)

  function resetFilters() {
    setSessionId('')
    setMemberId('')
    setAttendanceStatus('')
    setFrom('')
    setTo('')
  }

  function exportCsv() {
    if (rows.length === 0) return
    const csv = toCsv(rows, CSV_COLUMNS)
    downloadCsv(timestampedFilename(scoped ? 'my-attendance' : 'attendance-report'), csv)
  }

  if (status === 'loading') {
    return <p className="page-loading">Loading attendance records…</p>
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="eyebrow">{scoped ? 'My attendance' : 'Reports'}</p>
          <h2>{scoped ? 'Your attendance history.' : 'Filter, review, and export attendance logs.'}</h2>
          <p>
            {scoped
              ? 'Every session you have attended, with status and check-in source.'
              : 'Combine session, member, status, and date filters, then export the result as CSV.'}
          </p>
        </div>
        <button
          type="button"
          className="btn btn--primary"
          onClick={exportCsv}
          disabled={rows.length === 0}
        >
          Export CSV
        </button>
      </section>

      <section className="stat-grid stat-grid--compact">
        <div className="mini-stat"><span>Records</span><strong>{rows.length}</strong></div>
        <div className="mini-stat"><span>Present / late</span><strong>{presentCount}</strong></div>
        <div className="mini-stat"><span>Absent</span><strong>{absentCount}</strong></div>
        <div className="mini-stat"><span>Attendance rate</span><strong>{rate}%</strong></div>
      </section>

      <section className="panel">
        <header className="panel__header panel__header--stack">
          <div>
            <h2>Filters</h2>
            <p>Narrow the log before exporting.</p>
          </div>
          {hasFilters ? (
            <button type="button" className="btn btn--ghost btn--small" onClick={resetFilters}>
              Reset filters
            </button>
          ) : null}
        </header>

        <div className="filter-grid">
          <div className="field">
            <label htmlFor="report-session">Session</label>
            <select id="report-session" value={sessionId} onChange={event => setSessionId(event.target.value)}>
              <option value="">All sessions</option>
              {data.sessions.map(session => (
                <option key={session.id} value={session.id}>
                  {formatDate(session.date)} · {session.title}
                </option>
              ))}
            </select>
          </div>

          {!scoped ? (
            <div className="field">
              <label htmlFor="report-member">Member</label>
              <select id="report-member" value={memberId} onChange={event => setMemberId(event.target.value)}>
                <option value="">All members</option>
                {data.members.map(member => (
                  <option key={member.id} value={member.id}>
                    {member.name} · {member.code}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="field">
            <label htmlFor="report-status">Status</label>
            <select
              id="report-status"
              value={attendanceStatus}
              onChange={event => setAttendanceStatus(event.target.value)}
            >
              {STATUS_OPTIONS.map(option => (
                <option key={option.value || 'all'} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="report-from">From date</label>
            <input id="report-from" type="date" value={from} onChange={event => setFrom(event.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="report-to">To date</label>
            <input id="report-to" type="date" value={to} onChange={event => setTo(event.target.value)} />
          </div>
        </div>
      </section>

      <section className="panel">
        <header className="panel__header">
          <div>
            <h2>Attendance log</h2>
            <p>{rows.length} record{rows.length === 1 ? '' : 's'} match the current filters.</p>
          </div>
        </header>

        {rows.length === 0 ? (
          <EmptyState
            icon="▤"
            title="No records match"
            message={hasFilters ? 'Adjust or reset the filters to see attendance records.' : 'Attendance will appear here once check-ins are recorded.'}
            action={
              hasFilters ? (
                <button type="button" className="btn btn--ghost btn--small" onClick={resetFilters}>
                  Reset filters
                </button>
              ) : null
            }
          />
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Session</th>
                  {!scoped ? <th>Member</th> : null}
                  <th>Department</th>
                  <th>Status</th>
                  <th>Source</th>
                  <th>Checked in</th>
                  <th>Marked by</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(row => (
                  <tr key={row.id}>
                    <td>{formatDate(row.sessionDate)}</td>
                    <td>
                      <div className="cell-stack">
                        <strong>{row.sessionTitle}</strong>
                        <span className="muted">{row.sessionCode}</span>
                      </div>
                    </td>
                    {!scoped ? (
                      <td>
                        <div className="cell-stack">
                          <strong>{row.memberName}</strong>
                          <span className="muted">{row.memberCode}</span>
                        </div>
                      </td>
                    ) : null}
                    <td>{row.department}</td>
                    <td><Badge value={row.status} /></td>
                    <td><Badge value={row.method} /></td>
                    <td>{formatDateTime(row.checkedInAt)}</td>
                    <td>{row.markedBy || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
