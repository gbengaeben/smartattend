import { useEffect, useState } from 'react'

const REFRESH_MS = 60 * 1000

export function useNow() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), REFRESH_MS)
    return () => clearInterval(timer)
  }, [])

  return {
    now,
    today: now.toLocaleDateString('en-CA'),
    todayLabel: now.toLocaleDateString(undefined, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }
}
