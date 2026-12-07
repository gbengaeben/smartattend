import { useState } from 'react'
import { DEMO_USERS } from '../../constants/app'
import { useAuth } from '../../hooks/useAuth'
import { isEmail } from '../../utils/validation'

const DEMO_PASSWORD = 'demo1234'

const ROLE_HOME = {
  admin: '/dashboard',
  facilitator: '/dashboard',
  member: '/checkin'
}

export default function SignIn({ redirectTo = '', onSignedIn }) {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const normalizedEmail = email.trim().toLowerCase()
    const normalizedPassword = password.trim()

    if (!normalizedEmail || !normalizedPassword) {
      setError('Enter your email and password to continue.')
      return
    }

    if (!isEmail(normalizedEmail)) {
      setError('Enter a valid email address.')
      return
    }

    const account = DEMO_USERS.find(user => user.email.toLowerCase() === normalizedEmail)
    if (!account || normalizedPassword !== DEMO_PASSWORD) {
      setError('Invalid credentials. Use a demo account email and the demo password.')
      return
    }

    setError('')
    signIn(account)
    onSignedIn(redirectTo || ROLE_HOME[account.role] || '/dashboard')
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
          Demo build · data is stored locally in your browser.
        </p>
      </section>

      <section className="signin__panel">
        <div className="signin__card">
          <header>
            <h2>Sign in</h2>
            <p>Use your SmartAttend credentials to continue.</p>
          </header>

          <form onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="signin-email">Email address</label>
              <input
                id="signin-email"
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={event => {
                  setEmail(event.target.value)
                  if (error) setError('')
                }}
                autoComplete="email"
              />
            </div>

            <div className="field">
              <label htmlFor="signin-password">Password</label>
              <input
                id="signin-password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={event => {
                  setPassword(event.target.value)
                  if (error) setError('')
                }}
                autoComplete="current-password"
              />
            </div>

            {error ? <p className="form-error" role="alert">{error}</p> : null}

            <button type="submit" className="btn btn--primary btn--block">
              Sign in
            </button>
          </form>

          <p className="signin__hint">
            Demo access: use a seeded demo email with password <code>{DEMO_PASSWORD}</code>.
          </p>
        </div>
      </section>
    </div>
  )
}
