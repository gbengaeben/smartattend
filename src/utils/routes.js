import { navItemsForRole, ROLES } from '../constants/app'

const PAGE_TO_PATH = {
  dashboard: '/dashboard',
  sessions: '/sessions',
  roster: '/roster',
  reports: '/reports',
  checkin: '/checkin'
}

const PATH_TO_PAGE = Object.fromEntries(
  Object.entries(PAGE_TO_PATH).map(([page, path]) => [path, page])
)

export function pathForPage(page) {
  return PAGE_TO_PATH[page] || '/dashboard'
}

export function pageForPath(pathname) {
  return PATH_TO_PAGE[pathname] || null
}

export function getDefaultRoute(role) {
  const items = navItemsForRole(role)
  if (items.some(item => item.key === 'dashboard')) return '/dashboard'
  if (items.some(item => item.key === 'checkin')) return '/checkin'
  return pathForPage(items[0]?.key || 'dashboard')
}

export function routeAllowedForRole(pathname, role) {
  const page = pageForPath(pathname)
  if (!page) return false
  return navItemsForRole(role).some(item => item.key === page)
}

export function normalizeRoute(raw, role) {
  const fallback = getDefaultRoute(role || ROLES.MEMBER)

  let url
  try {
    url = new URL(raw || fallback, window.location.origin)
  } catch {
    url = new URL(fallback, window.location.origin)
  }

  let pathname = url.pathname || '/'
  if (pathname !== '/' && pathname.endsWith('/')) pathname = pathname.slice(0, -1)

  // Legacy QR links land on "/" with ?code=...
  if (pathname === '/' && url.searchParams.get('code')) {
    return { pathname: '/checkin', search: url.search }
  }

  if (pathname === '/' || pathname === '/signin') {
    return { pathname: fallback, search: pathname === '/signin' ? '' : url.search }
  }

  if (!routeAllowedForRole(pathname, role)) {
    return { pathname: fallback, search: '' }
  }

  return { pathname, search: url.search }
}
