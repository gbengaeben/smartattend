const LABELS = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  excused: 'Excused',
  scheduled: 'Scheduled',
  active: 'Live',
  closed: 'Closed',
  inactive: 'Inactive',
  'not-marked': 'Not marked',
  qr: 'QR check-in',
  manual: 'Manual entry'
}

const TONES = {
  present: 'success',
  active: 'success',
  absent: 'danger',
  late: 'warning',
  excused: 'info',
  scheduled: 'info',
  closed: 'muted',
  inactive: 'muted',
  'not-marked': 'muted',
  qr: 'info',
  manual: 'neutral'
}

export default function Badge({ value, tone, children }) {
  const label = children ?? LABELS[value] ?? value
  const resolvedTone = tone ?? TONES[value] ?? 'neutral'

  return <span className={`badge badge--${resolvedTone}`}>{label}</span>
}
