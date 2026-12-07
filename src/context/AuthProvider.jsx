import { useState } from 'react'
import { AuthContext } from './AuthContext'
import { readStore, removeStore, writeStore } from '../services/storage'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = readStore('auth', null)
    return stored && stored.role ? { ...stored, photo: stored.photo || '' } : null
  })

  function signIn(account) {
    if (!account || !account.role) return
    const stored = readStore('auth', null)
    const preservedPhoto =
      stored && stored.email === account.email && stored.photo ? stored.photo : ''
    const next = { ...account, photo: account.photo || preservedPhoto || '' }
    setUser(next)
    writeStore('auth', next)
  }

  function updateUser(patch) {
    setUser(previous => {
      if (!previous) return previous
      const next = { ...previous, ...patch }
      writeStore('auth', next)
      return next
    })
  }

  function signOut() {
    setUser(null)
    removeStore('auth')
  }

  return (
    <AuthContext.Provider value={{ user, signIn, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}
