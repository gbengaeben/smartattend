import { useState } from 'react'
import { DEMO_USERS, ROLE_LABELS } from '../../constants/app'
import { useAuth } from '../../hooks/useAuth'
import { isEmail } from '../../utils/validation'
import Badge from '../ui/Badge'

const ROLE_TONES = {
  admin: 'primary',
  facilitator: 'info',
  member: 'neutral'
}

export default function SignIn() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')

  function handleEmailSubmit(event) {
    event.preventDefault()
    const normalized = email.trim().toLowerCase()

    if (!normalized) {
      setError('Enter your email address to continue.')
      return
    }

    if (!isEmail(normalized)) {
      setError('Enter a valid email address.')
      return
    }

    const account = DEMO_USERS.find(user => user.email.toLowerCase() === normalized)
    if (!account) {
      setError('No demo account matches that email. Pick one of the demo accounts below.')
      return
    }

    setError('')
    signIn(account)
  }

  return (
    <div className="signin">
      <section className="signin__brand">
        <div className="brand-mark" aria-hidden="true">SA</div>
        <h1>SmartAttend</h1>
        <p className="signin__tagline">
          Session check-in, roster management, and attendance reporting for modern organizations.
        </p>

        <ul className="signin__features">
          <li><span aria-hidden="true">◷</span> Start sessions and share a live QR check-in code</li>
          <li><span aria-hidden="true">☰</span> Keep members and facilitators in one roster</li>
          <li><span aria-hidden="true">▤</span> Export attendance logs as CSV in seconds</li>
        </ul>

        <p className="signin__footnote">
          Demo build · data is stored locally in your browser. No server or secrets required.
        </p>
      </section>

      <section className="signin__panel">
        <div className="signin__card">
          <header>
            <h2>Sign in</h2>
            <p>Choose a demo role or continue with a seeded email address.</p>
          </header>

          <div className="signin__accounts">
            {DEMO_USERS.map(account => (
              <button
                key={account.id}
                type="button"
                className="demo-account"
                onClick={() => signIn(account)}
              >
                <span className="avatar" aria-hidden="true">
                  {account.name.split(' ').map(part => part[0]).slice(0, 2).join('')}
                </span>
                <span className="demo-account__meta">
                  <strong>{account.name}</strong>
                  <small>{account.title}</small>
                </span>
                <Badge tone={ROLE_TONES[account.role]}>{ROLE_LABELS[account.role]}</Badge>
              </button>
            ))}
          </div>

          <div className="signin__divider"><span>or sign in with email</span></div>

          <form onSubmit={handleEmailSubmit} noValidate>
            <div className="field">
              <label htmlFor="signin-email">Email address</label>
              <input
                id="signin-email"
                type="email"
                placeholder="name@smartattend.app"
                value={email}
                onChange={event => {
                  setEmail(event.target.value)
                  if (error) setError('')
                }}
                autoComplete="email"
              />
            </div>

            {error ? <p className="form-error" role="alert">{error}</p> : null}

            <button type="submit" className="btn btn--primary btn--block">
              Continue
            </button>
          </form>

          <p className="signin__hint">
            Demo accounts use no password. Role permissions are enforced in the UI.
          </p>
        </div>
      </section>
    </div>
  )
}
