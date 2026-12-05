import { useState } from 'react'
import { AuthContext } from './AuthContext'
import { readStore, removeStore, writeStore } from '../services/storage'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = readStore('auth', null)
    return stored && stored.role ? stored : null
  })

  function signIn(account) {
    if (!account || !account.role) return
    setUser(account)
    writeStore('auth', account)
  }

  function signOut() {
    setUser(null)
    removeStore('auth')
  }

  return (
    <AuthContext.Provider value={{ user, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}
