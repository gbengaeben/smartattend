import { useAuth } from '../../hooks/useAuth'
import SignIn from '../auth/SignIn'
import AppShell from './AppShell'

export default function AuthGate() {
  const { user } = useAuth()

  if (!user) return <SignIn />
  return <AppShell />
}
