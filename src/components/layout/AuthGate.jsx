import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import SignIn from '../auth/SignIn'
import AppShell from './AppShell'
import { getDefaultRoute, normalizeRoute, routeAllowedForRole } from '../../utils/routes'

function readLocation() {
  return `${window.location.pathname}${window.location.search}`
}

export default function AuthGate() {
  const { user } = useAuth()
  const [, setLocation] = useState(readLocation)

  useEffect(() => {
    function sync() {
      setLocation(readLocation())
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('smartattend:route', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('smartattend:route', sync)
    }
  }, [])

  useEffect(() => {
    const { pathname, search } = window.location

    if (!user) {
      if (pathname !== '/signin') {
        const next = encodeURIComponent(`${pathname}${search}`)
        window.history.replaceState(null, '', `/signin?next=${next}`)
        window.dispatchEvent(new Event('smartattend:route'))
      }
      return
    }

    const params = new URLSearchParams(search)
    const requested = params.get('next')
    const target = normalizeRoute(requested || `${pathname}${search}`, user.role)

    if (!routeAllowedForRole(target.pathname, user.role) || pathname === '/signin' || pathname === '/') {
      const desired = `${target.pathname}${target.search}`
      const current = `${pathname}${search}`
      if (current !== desired) {
        window.history.replaceState(null, '', desired)
        window.dispatchEvent(new Event('smartattend:route'))
      }
      return
    }

    const normalized = `${pathname}${search}`
    const desired = `${target.pathname}${target.search}`
    if (normalized !== desired) {
      window.history.replaceState(null, '', desired)
      window.dispatchEvent(new Event('smartattend:route'))
    }
  }, [user])

  if (!user) {
    const params = new URLSearchParams(window.location.search)
    const redirectTo = params.get('next') || ''
    return <SignIn redirectTo={redirectTo} onSignedIn={path => {
      window.history.replaceState(null, '', path)
      window.dispatchEvent(new Event('smartattend:route'))
    }} />
  }

  // Ensure post-login render sees a valid route.
  const current = normalizeRoute(`${window.location.pathname}${window.location.search}`, user.role)
  if (window.location.pathname === '/signin' || window.location.pathname === '/') {
    const fallback = getDefaultRoute(user.role)
    window.history.replaceState(null, '', `${fallback}${current.search}`)
    window.dispatchEvent(new Event('smartattend:route'))
  }

  return <AppShell />
}
