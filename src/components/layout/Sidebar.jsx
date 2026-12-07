import { navItemsForRole } from '../../constants/app'
import Avatar from '../ui/Avatar'

export default function Sidebar({ user, page, onNavigate, source }) {
  const items = navItemsForRole(user.role)

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <div className="brand-mark brand-mark--small" aria-hidden="true">SA</div>
        <div>
          <strong>SmartAttend</strong>
          <span>Attendance control</span>
        </div>
      </div>

      <div className="sidebar__profile">
        <Avatar name={user.name} photo={user.photo} size="md" />
        <div>
          <strong>{user.name}</strong>
          <span>{user.title || user.email}</span>
        </div>
      </div>

      <nav className="sidebar__nav" aria-label="Primary">
        {items.map(item => (
          <button
            key={`${item.key}-${item.label}`}
            type="button"
            className={page === item.key ? 'sidebar__link is-active' : 'sidebar__link'}
            onClick={() => onNavigate(item.key)}
          >
            <span className="sidebar__icon" aria-hidden="true">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar__footer">
        <p>{source === 'api' ? 'Remote API' : 'Demo workspace'}</p>
        <span>
          {source === 'api'
            ? 'Synced · auto-refresh'
            : 'Local storage · this browser'}
        </span>
      </div>
    </aside>
  )
}
