import { useMemo, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useData } from '../../hooks/useData'
import Avatar from '../ui/Avatar'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import Modal from '../ui/Modal'
import Notice from '../ui/Notice'
import MemberDocuments from './MemberDocuments'
import MemberForm from './MemberForm'
import StaffForm from './StaffForm'

export default function RosterPage() {
  const { data, status, deleteMember, deleteStaff } = useData()
  const { user } = useAuth()
  const [tab, setTab] = useState('members')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState('')
  const [doc, setDoc] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busyId, setBusyId] = useState('')

  const isAdmin = user.role === 'admin'

  const checkInCounts = useMemo(() => {
    const counts = new Map()

    data.attendance.forEach(record => {
      if (record.status !== 'present' && record.status !== 'late') return
      counts.set(record.memberId, (counts.get(record.memberId) ?? 0) + 1)
    })

    return counts
  }, [data.attendance])

  const sessionCounts = useMemo(() => {
    const counts = new Map()

    data.sessions.forEach(session => {
      counts.set(session.facilitatorId, (counts.get(session.facilitatorId) ?? 0) + 1)
    })

    return counts
  }, [data.sessions])

  const term = search.trim().toLowerCase()

  const filteredMembers = data.members.filter(member =>
    `${member.name} ${member.code} ${member.email} ${member.department}`
      .toLowerCase()
      .includes(term)
  )

  const filteredStaff = data.staff.filter(person =>
    `${person.name} ${person.code} ${person.email} ${person.title} ${person.department}`
      .toLowerCase()
      .includes(term)
  )

  async function removeMember(member) {
    if (!window.confirm(`Remove ${member.name} and all of their attendance records?`)) return

    setBusyId(member.id)
    setNotice(null)

    try {
      await deleteMember(member.id)
      setNotice({ tone: 'success', message: `${member.name} was removed from the roster.` })
    } catch (error) {
      setNotice({ tone: 'danger', message: error.message })
    } finally {
      setBusyId('')
    }
  }

  async function removeStaff(person) {
    if (!window.confirm(`Remove ${person.name} from staff?`)) return

    setBusyId(person.id)
    setNotice(null)

    try {
      await deleteStaff(person.id)
      setNotice({ tone: 'success', message: `${person.name} was removed from staff.` })
    } catch (error) {
      setNotice({ tone: 'danger', message: error.message })
    } finally {
      setBusyId('')
    }
  }

  if (status === 'loading') {
    return <p className="page-loading">Loading roster…</p>
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="eyebrow">Roster</p>
          <h2>Members and facilitators in one place.</h2>
          <p>Add people who attend sessions and staff who facilitate them.</p>
        </div>
        <div className="inline-actions">
          <button type="button" className="btn btn--primary" onClick={() => setModal('member')}>
            + New member
          </button>
          {isAdmin ? (
            <button type="button" className="btn btn--ghost" onClick={() => setModal('staff')}>
              + New staff
            </button>
          ) : null}
        </div>
      </section>

      <Notice tone={notice?.tone}>{notice?.message}</Notice>

      <section className="panel">
        <header className="panel__header panel__header--stack">
          <div className="filter-tabs" role="tablist" aria-label="Roster type">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'members'}
              className={tab === 'members' ? 'filter-tab is-active' : 'filter-tab'}
              onClick={() => setTab('members')}
            >
              Members ({data.members.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'staff'}
              className={tab === 'staff' ? 'filter-tab is-active' : 'filter-tab'}
              onClick={() => setTab('staff')}
            >
              Staff ({data.staff.length})
            </button>
          </div>

          <input
            type="search"
            className="search-input"
            placeholder={tab === 'members' ? 'Search members…' : 'Search staff…'}
            value={search}
            onChange={event => setSearch(event.target.value)}
            aria-label="Search roster"
          />
        </header>

        {tab === 'members' ? (
          filteredMembers.length === 0 ? (
            <EmptyState
              icon="☰"
              title={data.members.length ? 'No members match your search' : 'No members yet'}
              message={
                data.members.length
                  ? 'Try a different name, code, or department.'
                  : 'Add your first member to start tracking attendance.'
              }
              action={
                <button type="button" className="btn btn--primary btn--small" onClick={() => setModal('member')}>
                  Add member
                </button>
              }
            />
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Check-ins</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map(member => (
                    <tr key={member.id}>
                      <td>
                        <div className="person-cell">
                          <Avatar name={member.name} photo={member.photo} size="sm" />
                          <div className="cell-stack">
                            <strong>{member.name}</strong>
                            <span className="muted">{member.code}</span>
                          </div>
                        </div>
                      </td>
                      <td>{member.email}</td>
                      <td>{member.department}</td>
                      <td><Badge value={member.status} /></td>
                      <td>{checkInCounts.get(member.id) ?? 0}</td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="btn btn--ghost btn--small" onClick={() => setDoc({ member, type: 'application' })}>
                            Application
                          </button>
                          <button type="button" className="btn btn--ghost btn--small" onClick={() => setDoc({ member, type: 'acceptance' })}>
                            Acceptance
                          </button>
                          {isAdmin ? (
                            <button
                              type="button"
                              className="btn btn--ghost btn--small btn--danger-text"
                              onClick={() => removeMember(member)}
                              disabled={busyId === member.id}
                            >
                              {busyId === member.id ? 'Removing…' : 'Remove'}
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredStaff.length === 0 ? (
          <EmptyState
            icon="☰"
            title={data.staff.length ? 'No staff match your search' : 'No staff yet'}
            message={
              data.staff.length
                ? 'Try a different name, code, or department.'
                : 'Add a facilitator so you can assign them to sessions.'
            }
            action={
              isAdmin ? (
                <button type="button" className="btn btn--primary btn--small" onClick={() => setModal('staff')}>
                  Add staff
                </button>
              ) : null
            }
          />
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Staff</th>
                  <th>Email</th>
                  <th>Title</th>
                  <th>Department</th>
                  <th>Sessions</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filteredStaff.map(person => (
                  <tr key={person.id}>
                    <td>
                      <div className="person-cell">
                        <Avatar name={person.name} photo={person.photo} size="sm" />
                        <div className="cell-stack">
                          <strong>{person.name}</strong>
                          <span className="muted">{person.code}</span>
                        </div>
                      </div>
                    </td>
                    <td>{person.email}</td>
                    <td>{person.title}</td>
                    <td>{person.department}</td>
                    <td>{sessionCounts.get(person.id) ?? 0}</td>
                    <td>
                      {isAdmin ? (
                        <button
                          type="button"
                          className="btn btn--ghost btn--small btn--danger-text"
                          onClick={() => removeStaff(person)}
                          disabled={busyId === person.id}
                        >
                          {busyId === person.id ? 'Removing…' : 'Remove'}
                        </button>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal === 'member' ? (
        <Modal
          title="Add a member"
          subtitle="Members appear in session registers and can check in with a code."
          onClose={() => setModal('')}
        >
          <MemberForm onClose={() => setModal('')} />
        </Modal>
      ) : null}

      {modal === 'staff' ? (
        <Modal
          title="Add a staff member"
          subtitle="Facilitators can be assigned to run sessions."
          onClose={() => setModal('')}
        >
          <StaffForm onClose={() => setModal('')} />
        </Modal>
      ) : null}

      {doc ? (
        <MemberDocuments
          member={doc.member}
          type={doc.type}
          onClose={() => setDoc(null)}
        />
      ) : null}
    </div>
  )
}
