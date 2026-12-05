import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { buildCheckInLink, resolveCheckInBaseUrl } from '../../utils/checkin'

export default function QrPanel({ session }) {
  const [image, setImage] = useState('')
  const [copied, setCopied] = useState(false)
  const payload = buildCheckInLink(session, resolveCheckInBaseUrl())

  useEffect(() => {
    let active = true

    QRCode.toDataURL(payload, {
      width: 240,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then(url => {
        if (active) setImage(url)
      })
      .catch(() => {
        if (active) setImage('')
      })

    return () => {
      active = false
    }
  }, [payload])

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(session.checkInCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="qr-panel">
      <header>
        <p className="eyebrow">Check-in code</p>
        <h2>{session.checkInCode}</h2>
        <p className="muted">
          {session.status === 'active'
            ? 'Members scan the QR code or enter this code to check in.'
            : 'Activate the session to accept QR check-ins.'}
        </p>
      </header>

      <div className={`qr-frame ${session.status !== 'active' ? 'qr-frame--locked' : ''}`}>
        {image ? (
          <img src={image} alt={`QR check-in code for ${session.title}`} />
        ) : (
          <span className="qr-loading">Generating code…</span>
        )}
      </div>

      <div className="qr-actions">
        <button type="button" className="btn btn--ghost btn--small" onClick={copyCode}>
          {copied ? 'Copied!' : 'Copy code'}
        </button>
        <BadgeInline status={session.status} />
      </div>

      <p className="qr-payload">
        <span>Scanning opens</span>
        <code>{payload}</code>
      </p>
    </div>
  )
}

function BadgeInline({ status }) {
  const label = status === 'active' ? 'Accepting check-ins' : status === 'closed' ? 'Closed' : 'Not started'

  return <span className={`qr-status qr-status--${status}`}>{label}</span>
}
