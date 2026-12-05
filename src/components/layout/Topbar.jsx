import { ROLE_LABELS } from '../../constants/app'
import { useNow } from '../../hooks/useNow'
import Badge from '../ui/Badge'

const ROLE_TONES = {
  admin: 'primary',
  facilitator: 'info',
  member: 'neutral'
}

function initials(name) {
  return String(name)
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export default function Topbar({ user, title, onSignOut }) {
  const { todayLabel } = useNow()

  return (
    <header className="topbar">
      <div className="topbar__heading">
        <h1>{title}</h1>
        <p>{todayLabel}</p>
      </div>

      <div className="topbar__user">
        <span className="avatar avatar--small" aria-hidden="true">{initials(user.name)}</span>
        <div className="topbar__identity">
          <strong>{user.name}</strong>
          <Badge tone={ROLE_TONES[user.role]}>{ROLE_LABELS[user.role]}</Badge>
        </div>
        <button type="button" className="btn btn--ghost btn--small" onClick={onSignOut}>
          Sign out
        </button>
      </div>
    </header>
  )
}
