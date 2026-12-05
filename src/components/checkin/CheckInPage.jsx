import { useMemo, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useData } from '../../hooks/useData'
import { useNow } from '../../hooks/useNow'
import { formatClock, formatDate, formatDateTime, timeRange } from '../../utils/date'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import Notice from '../ui/Notice'

export default function CheckInPage({ initialDetails = null }) {
  const { data, status, checkIn, importSession } = useData()
  const { user } = useAuth()
  const { today } = useNow()
  const isMember = user.role === 'member'
  const ownMemberId = user.memberId ?? ''
  const initialCode = initialDetails?.checkInCode ?? ''

  const [code, setCode] = useState(() => initialCode)
  const [selectedMemberId, setSelectedMemberId] = useState('')
  const [notice, setNotice] = useState(() =>
    initialCode
      ? { tone: 'info', message: 'Check-in code loaded from your link. Confirm and tap Check in.' }
      : null
  )
  const [busyId, setBusyId] = useState('')

  const activeSessions = useMemo(
    () =>
      data.sessions
        .filter(session => session.status === 'active' && session.date === today)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [data.sessions, today]
  )

  const memberById = useMemo(
    () => new Map(data.members.map(member => [member.id, member])),
    [data.members]
  )

  const staffById = useMemo(
    () => new Map(data.staff.map(person => [person.id, person])),
    [data.staff]
  )

  const recordFor = (sessionId, memberId) =>
    data.attendance.find(
      record => record.sessionId === sessionId && record.memberId === memberId
    )

  const activeMemberId = isMember ? ownMemberId : selectedMemberId
  const activeMember = memberById.get(activeMemberId)

  const todaysSessions = useMemo(
    () => new Set(data.sessions.filter(session => session.date === today).map(session => session.id)),
    [data.sessions, today]
  )

  const recentCheckIns = useMemo(
    () =>
      [...data.attendance]
        .filter(record => {
          if (!todaysSessions.has(record.sessionId)) return false
          if (record.status !== 'present' && record.status !== 'late') return false
          if (isMember && record.memberId !== ownMemberId) return false
          return true
        })
        .sort((a, b) => String(b.checkedInAt).localeCompare(String(a.checkedInAt)))
        .slice(0, 6),
    [data.attendance, todaysSessions, isMember, ownMemberId]
  )

  async function performCheckIn(session, memberId) {
    if (!memberId) {
      setNotice({ tone: 'danger', message: 'Select a member before checking in.' })
      return
    }

    setBusyId(session.id)
    setNotice(null)

    try {
      const result = await checkIn({
        sessionId: session.id,
        memberId,
        status: 'present',
        method: 'qr',
        markedBy: isMember ? 'Self check-in' : user.name
      })

      if (!result?.ok) {
        setNotice({
          tone: result?.reason === 'duplicate' ? 'info' : 'danger',
          message: result?.message || 'Check-in could not be completed.'
        })
      } else if (result.unchanged) {
        setNotice({ tone: 'info', message: 'You are already checked in for this session.' })
      } else {
        setNotice({ tone: 'success', message: `Checked in for "${session.title}" successfully.` })
        setCode('')
      }
    } catch (error) {
      setNotice({ tone: 'danger', message: error.message })
    } finally {
      setBusyId('')
    }
  }

  async function handleCodeSubmit(event) {
    event.preventDefault()
    const normalized = code.trim().toUpperCase()

    if (!normalized) {
      setNotice({ tone: 'danger', message: 'Enter the check-in code shown by your facilitator.' })
      return
    }

    let session = data.sessions.find(item => item.checkInCode.toUpperCase() === normalized)

    if (!session && initialDetails?.checkInCode === normalized) {
      try {
        session = await importSession({
          id: initialDetails.id,
          title: initialDetails.title,
          date: initialDetails.date,
          startTime: initialDetails.startTime,
          endTime: initialDetails.endTime,
          location: initialDetails.location,
          checkInCode: normalized
        })
        setNotice({
          tone: 'info',
          message: 'Session loaded from the scanned QR. Attendance is saved on this device.'
        })
      } catch (error) {
        setNotice({ tone: 'danger', message: error.message })
        return
      }
    }

    if (!session) {
      setNotice({ tone: 'danger', message: 'That check-in code is not recognised on this device.' })
      return
    }

    if (session.status !== 'active') {
      setNotice({ tone: 'danger', message: 'This session is not accepting check-ins right now.' })
      return
    }

    await performCheckIn(session, activeMemberId)
  }

  if (status === 'loading') {
    return <p className="page-loading">Preparing check-in…</p>
  }

  if (isMember && !ownMemberId) {
    return (
      <EmptyState
        icon="!"
        title="No member profile linked"
        message="This demo account is not linked to a member record. Sign in as the member demo account."
      />
    )
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="eyebrow">{isMember ? 'My check-in' : 'Kiosk check-in'}</p>
          <h2>{isMember ? `Hello ${user.name.split(' ')[0]}, ready to check in?` : 'Check members in from the front desk.'}</h2>
          <p>{formatDate(today)} · {activeSessions.length} live session{activeSessions.length === 1 ? '' : 's'} accepting check-ins.</p>
        </div>
      </section>

      <Notice tone={notice?.tone}>{notice?.message}</Notice>

      <div className="checkin-grid">
        <section className="panel checkin-card">
          <header className="panel__header">
            <div>
              <h2>Enter a check-in code</h2>
              <p>Codes are case-insensitive. Ask your facilitator for today&apos;s code.</p>
            </div>
          </header>

          {!isMember ? (
            <div className="field">
              <label htmlFor="checkin-member">Member</label>
              <select
                id="checkin-member"
                value={selectedMemberId}
                onChange={event => setSelectedMemberId(event.target.value)}
              >
                <option value="">Select a member…</option>
                {data.members
                  .filter(member => member.status === 'active')
                  .map(member => (
                    <option key={member.id} value={member.id}>
                      {member.name} · {member.code}
                    </option>
                  ))}
              </select>
            </div>
          ) : (
            <div className="identity-card">
              <span className="avatar" aria-hidden="true">
                {user.name.split(' ').map(part => part[0]).slice(0, 2).join('')}
              </span>
              <div>
                <strong>{activeMember?.name ?? user.name}</strong>
                <span>{activeMember ? `${activeMember.code} · ${activeMember.department}` : user.email}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleCodeSubmit} className="checkin-form">
            <div className="field">
              <label htmlFor="checkin-code">Check-in code</label>
              <input
                id="checkin-code"
                className="code-input"
                placeholder="e.g. A7K2Q9"
                value={code}
                onChange={event => {
                  setCode(event.target.value.toUpperCase())
                  if (notice) setNotice(null)
                }}
                maxLength={12}
                autoCapitalize="characters"
                autoComplete="off"
              />
            </div>
            <button type="submit" className="btn btn--primary btn--block" disabled={Boolean(busyId)}>
              {busyId ? 'Checking in…' : 'Check in'}
            </button>
          </form>

          <p className="muted small-note">
            Scanning the QR with your phone camera opens this page with the code filled in. This
            demo stores data per browser, so keep the facilitator and member in the same browser.
          </p>
        </section>

        <section className="panel">
          <header className="panel__header">
            <div>
              <h2>Live sessions</h2>
              <p>Tap a session to check in without typing the code.</p>
            </div>
          </header>

          {activeSessions.length === 0 ? (
            <EmptyState
              icon="◷"
              title="No live sessions"
              message="Check-in opens as soon as a facilitator starts a session."
            />
          ) : (
            <div className="session-list">
              {activeSessions.map(session => {
                const record = activeMemberId ? recordFor(session.id, activeMemberId) : null
                const facilitator = staffById.get(session.facilitatorId)
                const busy = busyId === session.id

                return (
                  <article key={session.id} className="session-list__item">
                    <div className="session-list__body">
                      <div className="cell-stack">
                        <strong>{session.title}</strong>
                        <span className="muted">{session.code} · {timeRange(session.startTime, session.endTime)}</span>
                        <span className="muted">{session.location || 'No location'} · {facilitator?.name ?? 'Unassigned'}</span>
                      </div>
                      <div className="session-list__side">
                        <code className="code-chip">{session.checkInCode}</code>
                        {record ? <Badge value={record.status} /> : <Badge value="not-marked" />}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn--primary btn--small"
                      onClick={() => performCheckIn(session, activeMemberId)}
                      disabled={busy || Boolean(record)}
                    >
                      {busy ? 'Checking in…' : record ? 'Already recorded' : 'Check in'}
                    </button>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>

      <section className="panel">
        <header className="panel__header">
          <div>
            <h2>{isMember ? 'My recent activity' : 'Recent check-ins today'}</h2>
            <p>{isMember ? 'Your latest attendance records.' : 'Live feed of check-ins across today\'s sessions.'}</p>
          </div>
        </header>

        {recentCheckIns.length === 0 ? (
          <EmptyState icon="✓" title="No check-ins yet" message="Check-ins will appear here as members arrive." />
        ) : (
          <ul className="activity-list">
            {recentCheckIns.map(record => {
              const member = memberById.get(record.memberId)
              const session = data.sessions.find(item => item.id === record.sessionId)
              return (
                <li key={record.id} className="activity-list__item">
                  <span className="activity-list__dot" aria-hidden="true" />
                  <div>
                    <strong>{member?.name ?? 'Member'}</strong>
                    <span>{session?.title ?? 'Session'} · {formatClock(record.checkedInAt)}</span>
                  </div>
                  <Badge value={record.status} />
                </li>
              )
            })}
          </ul>
        )}
        <p className="muted small-note">
          Last updated {recentCheckIns[0] ? formatDateTime(recentCheckIns[0].checkedInAt) : '—'}
        </p>
      </section>
    </div>
  )
}
