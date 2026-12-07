export default function Avatar({ name = '', photo = '', size = 'md', className = '' }) {
  const initials = String(name)
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?'

  const classes = ['avatar', `avatar--${size}`, className].filter(Boolean).join(' ')

  if (photo) {
    return <img className={classes} src={photo} alt="" />
  }

  return <span className={classes} aria-hidden="true">{initials}</span>
}
