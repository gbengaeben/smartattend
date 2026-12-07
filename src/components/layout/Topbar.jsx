import { useState } from 'react'
import { ROLE_LABELS } from '../../constants/app'
import { useAuth } from '../../hooks/useAuth'
import { useData } from '../../hooks/useData'
import { useNow } from '../../hooks/useNow'
import { readPhotoFile } from '../../utils/photo'
import Avatar from '../ui/Avatar'
import Badge from '../ui/Badge'
import Modal from '../ui/Modal'
import Notice from '../ui/Notice'

const ROLE_TONES = {
  admin: 'primary',
  facilitator: 'info',
  member: 'neutral'
}

export default function Topbar({ user, title, onSignOut }) {
  const { todayLabel } = useNow()
  const { updateUser } = useAuth()
  const { updateMember, updateStaff } = useData()
  const [open, setOpen] = useState(false)
  const [photo, setPhoto] = useState(user.photo || '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function openModal() {
    setPhoto(user.photo || '')
    setError('')
    setOpen(true)
  }

  async function handleFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setError('')
    try {
      const next = await readPhotoFile(file)
      setPhoto(next)
    } catch (err) {
      setError(err.message)
    } finally {
      event.target.value = ''
    }
  }

  async function handleSave() {
    if (user.role === 'member' && !photo) {
      setError('A profile photo is required for certification.')
      return
    }

    setSaving(true)
    setError('')
    try {
      if (user.memberId) await updateMember(user.memberId, { photo })
      if (user.staffId) await updateStaff(user.staffId, { photo })
      updateUser({ photo })
      setOpen(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar__heading">
          <h1>{title}</h1>
          <p>{todayLabel}</p>
        </div>

        <div className="topbar__user">
          <button type="button" className="profile-trigger" onClick={openModal} aria-label="Edit profile photo">
            <Avatar name={user.name} photo={user.photo} size="small" />
            <div className="topbar__identity">
              <strong>{user.name}</strong>
              <Badge tone={ROLE_TONES[user.role]}>{ROLE_LABELS[user.role]}</Badge>
            </div>
          </button>
          <button type="button" className="btn btn--ghost btn--small" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </header>

      {open ? (
        <Modal
          title="Profile photo"
          subtitle="Upload a photo for your account. It will be shown across the app."
          onClose={() => setOpen(false)}
        >
          <div className="photo-editor">
            <Avatar name={user.name} photo={photo} size="lg" />
            <div className="photo-editor__actions">
              <label className="btn btn--ghost btn--small photo-upload-btn">
                Upload photo
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} />
              </label>
              {photo && user.role !== 'member' ? (
                <button type="button" className="btn btn--ghost btn--small" onClick={() => setPhoto('')}>
                  Remove photo
                </button>
              ) : null}
            </div>
          </div>
          <Notice tone="danger">{error}</Notice>
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button type="button" className="btn btn--primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save photo'}
            </button>
          </div>
        </Modal>
      ) : null}
    </>
  )
}
