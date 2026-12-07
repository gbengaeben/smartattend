import { useEffect, useState } from 'react'
import { navItemsForRole } from '../../constants/app'
import { useAuth } from '../../hooks/useAuth'
import { useData } from '../../hooks/useData'
import { parseCheckInDetails } from '../../utils/checkin'
import { getDefaultRoute, normalizeRoute, pageForPath, pathForPage } from '../../utils/routes'
import CheckInPage from '../checkin/CheckInPage'
import DashboardPage from '../dashboard/DashboardPage'
import ReportsPage from '../reports/ReportsPage'
import RosterPage from '../roster/RosterPage'
import SessionsPage from '../sessions/SessionsPage'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

function readRoute(role) {
  return normalizeRoute(`${window.location.pathname}${window.location.search}`, role)
}

export default function AppShell() {
  const { user, signOut } = useAuth()
  const { source } = useData()
  const items = navItemsForRole(user.role)
  const [route, setRoute] = useState(() => readRoute(user.role))

  useEffect(() => {
    function syncRoute() {
      const next = readRoute(user.role)
      const desired = `${next.pathname}${next.search}`
      const current = `${window.location.pathname}${window.location.search}`
      if (current !== desired) {
        window.history.replaceState(null, '', desired)
      }
      setRoute(next)
    }

    syncRoute()
    window.addEventListener('popstate', syncRoute)
    window.addEventListener('smartattend:route', syncRoute)
    return () => {
      window.removeEventListener('popstate', syncRoute)
      window.removeEventListener('smartattend:route', syncRoute)
    }
  }, [user.role])

  const currentPage = pageForPath(route.pathname) || pageForPath(getDefaultRoute(user.role))
  const title = items.find(item => item.key === currentPage)?.label ?? 'SmartAttend'

  function navigate(page) {
    const next = normalizeRoute(pathForPage(page), user.role)
    const desired = `${next.pathname}${next.search}`
    const current = `${window.location.pathname}${window.location.search}`
    if (desired !== current) {
      window.history.pushState(null, '', desired)
    }
    window.dispatchEvent(new Event('smartattend:route'))
  }

  function handleSignOut() {
    signOut()
    window.history.replaceState(null, '', '/signin')
    window.dispatchEvent(new Event('popstate'))
  }

  function renderPage() {
    switch (currentPage) {
      case 'sessions':
        return <SessionsPage />
      case 'roster':
        return <RosterPage />
      case 'reports':
        return (
          <ReportsPage
            scopeToMemberId={user.role === 'member' ? user.memberId || '__unlinked__' : ''}
          />
        )
      case 'checkin':
        return <CheckInPage initialDetails={parseCheckInDetails(window.location.href)} />
      case 'dashboard':
      default:
        return <DashboardPage onNavigate={navigate} />
    }
  }

  return (
    <div className="app-shell">
      <Sidebar user={user} page={currentPage} onNavigate={navigate} source={source} />
      <div className="app-main">
        <Topbar user={user} title={title} onSignOut={handleSignOut} />
        <main className="page">{renderPage()}</main>
      </div>
    </div>
  )
}
