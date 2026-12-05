const PREFIX = 'smartattend:v1:'

export function isStorageAvailable() {
  try {
    const probe = `${PREFIX}probe`
    localStorage.setItem(probe, '1')
    localStorage.removeItem(probe)
    return true
  } catch {
    return false
  }
}

export function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(`${PREFIX}${key}`)
    if (raw === null) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writeStore(key, value) {
  try {
    localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeStore(key) {
  try {
    localStorage.removeItem(`${PREFIX}${key}`)
    return true
  } catch {
    return false
  }
}

export function clearStore() {
  try {
    Object.keys(localStorage)
      .filter(key => key.startsWith(PREFIX))
      .forEach(key => localStorage.removeItem(key))
    return true
  } catch {
    return false
  }
}
