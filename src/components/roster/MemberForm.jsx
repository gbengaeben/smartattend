import { useState } from 'react'
import { useData } from '../../hooks/useData'
import { readPhotoFile } from '../../utils/photo'
import { hasErrors, validateMemberForm } from '../../utils/validation'
import Avatar from '../ui/Avatar'
import Notice from '../ui/Notice'

const INITIAL_FORM = { name: '', email: '', department: '', status: 'active', photo: '' }

export default function MemberForm({ onClose }) {
  const { data, addMember } = useData()
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setForm(previous => ({ ...previous, [name]: value }))
    setErrors(previous => ({ ...previous, [name]: undefined }))
  }

  async function handlePhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const photo = await readPhotoFile(file)
      setForm(previous => ({ ...previous, photo }))
      setErrors(previous => ({ ...previous, photo: undefined }))
      setSubmitError('')
    } catch (error) {
      setSubmitError(error.message)
    } finally {
      event.target.value = ''
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const nextErrors = validateMemberForm(form, data.members)
    if (hasErrors(nextErrors)) {
      setErrors(nextErrors)
      return
    }

    setSaving(true)
    setSubmitError('')

    try {
      await addMember(form)
      onClose()
    } catch (error) {
      setSubmitError(error.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className={`photo-editor photo-editor--form ${errors.photo ? 'photo-editor--error' : ''}`}>
        <Avatar name={form.name || 'New member'} photo={form.photo} size="lg" />
        <div className="photo-editor__actions">
          <label className="btn btn--ghost btn--small photo-upload-btn">
            Upload photo *
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhoto} />
          </label>
          {form.photo ? (
            <button type="button" className="btn btn--ghost btn--small" onClick={() => setForm(p => ({ ...p, photo: '' }))}>
              Remove photo
            </button>
          ) : null}
          <span className="muted small-note">Required. Used for the member&apos;s certification.</span>
          {errors.photo ? <span className="field__error">{errors.photo}</span> : null}
        </div>
      </div>

      <div className="form-grid">
        <div className={`field ${errors.name ? 'field--error' : ''}`}>
          <label htmlFor="member-name">Full name</label>
          <input
            id="member-name"
            name="name"
            placeholder="e.g. Grace Bello"
            value={form.name}
            onChange={handleChange}
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name ? <span className="field__error">{errors.name}</span> : null}
        </div>

        <div className={`field ${errors.email ? 'field--error' : ''}`}>
          <label htmlFor="member-email">Email address</label>
          <input
            id="member-email"
            type="email"
            name="email"
            placeholder="name@company.com"
            value={form.email}
            onChange={handleChange}
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email ? <span className="field__error">{errors.email}</span> : null}
        </div>

        <div className={`field ${errors.department ? 'field--error' : ''}`}>
          <label htmlFor="member-department">Department / team</label>
          <input
            id="member-department"
            name="department"
            placeholder="e.g. Operations"
            value={form.department}
            onChange={handleChange}
            aria-invalid={Boolean(errors.department)}
          />
          {errors.department ? <span className="field__error">{errors.department}</span> : null}
        </div>

        <div className="field">
          <label htmlFor="member-status">Status</label>
          <select id="member-status" name="status" value={form.status} onChange={handleChange}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <Notice tone="danger">{submitError}</Notice>

      <div className="modal__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Saving…' : 'Add member'}
        </button>
      </div>
    </form>
  )
}
