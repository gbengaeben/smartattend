export const APP_CONFIG = {
  storageDriver: import.meta.env.VITE_STORAGE_DRIVER || 'auto',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || ''
}
