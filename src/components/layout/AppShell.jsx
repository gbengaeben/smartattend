import { useState } from 'react'
import { navItemsForRole } from '../../constants/app'
import { useAuth } from '../../hooks/useAuth'
import { useData } from '../../hooks/useData'
import { parseCheckInDetails } from '../../utils/checkin'
import CheckInPage from '../checkin/CheckInPage'
import DashboardPage from '../dashboard/DashboardPage'
import ReportsPage from '../reports/ReportsPage'
import RosterPage from '../roster/RosterPage'
import SessionsPage from '../sessions/SessionsPage'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function AppShell() {
  const { user, signOut } = useAuth()
  const { source } = useData()
  const items = navItemsForRole(user.role)
  const [initialDetails] = useState(() => parseCheckInDetails(window.location.href))
  const hasInitialCode = Boolean(initialDetails.checkInCode)
  const defaultPage = (hasInitialCode || user.role === 'member') ? 'checkin' : 'dashboard'
  const [page, setPage] = useState(defaultPage)

  const allowedKeys = items.map(item => item.key)
  const currentPage = allowedKeys.includes(page) ? page : defaultPage
  const title = items.find(item => item.key === currentPage)?.label ?? 'SmartAttend'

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
        return <CheckInPage initialDetails={initialDetails} />
      case 'dashboard':
      default:
        return <DashboardPage onNavigate={setPage} />
    }
  }

  return (
    <div className="app-shell">
      <Sidebar user={user} page={currentPage} onNavigate={setPage} source={source} />
      <div className="app-main">
        <Topbar user={user} title={title} onSignOut={signOut} />
        <main className="page">{renderPage()}</main>
      </div>
    </div>
  )
}
