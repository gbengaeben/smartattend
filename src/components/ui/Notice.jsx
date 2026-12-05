export default function Notice({ tone = 'info', children }) {
  if (!children) return null

  return (
    <p className={`notice notice--${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      {children}
    </p>
  )
}
