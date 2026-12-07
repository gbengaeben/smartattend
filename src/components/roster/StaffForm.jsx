import { useState } from 'react'
import { useData } from '../../hooks/useData'
import { readPhotoFile } from '../../utils/photo'
import { hasErrors, validateStaffForm } from '../../utils/validation'
import Avatar from '../ui/Avatar'
import Notice from '../ui/Notice'

const INITIAL_FORM = { name: '', email: '', title: '', department: '', photo: '' }

export default function StaffForm({ onClose }) {
  const { data, addStaff } = useData()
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
      setSubmitError('')
    } catch (error) {
      setSubmitError(error.message)
    } finally {
      event.target.value = ''
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const nextErrors = validateStaffForm(form, data.staff)
    if (hasErrors(nextErrors)) {
      setErrors(nextErrors)
      return
    }

    setSaving(true)
    setSubmitError('')

    try {
      await addStaff(form)
      onClose()
    } catch (error) {
      setSubmitError(error.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="photo-editor photo-editor--form">
        <Avatar name={form.name || 'New staff'} photo={form.photo} size="lg" />
        <div className="photo-editor__actions">
          <label className="btn btn--ghost btn--small photo-upload-btn">
            Upload photo
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhoto} />
          </label>
          {form.photo ? (
            <button type="button" className="btn btn--ghost btn--small" onClick={() => setForm(p => ({ ...p, photo: '' }))}>
              Remove photo
            </button>
          ) : null}
          <span className="muted small-note">Optional. JPG/PNG/WebP, resized automatically.</span>
        </div>
      </div>

      <div className="form-grid">
        <div className={`field ${errors.name ? 'field--error' : ''}`}>
          <label htmlFor="staff-name">Full name</label>
          <input
            id="staff-name"
            name="name"
            placeholder="e.g. Daniel Mensah"
            value={form.name}
            onChange={handleChange}
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name ? <span className="field__error">{errors.name}</span> : null}
        </div>

        <div className={`field ${errors.email ? 'field--error' : ''}`}>
          <label htmlFor="staff-email">Email address</label>
          <input
            id="staff-email"
            type="email"
            name="email"
            placeholder="name@company.com"
            value={form.email}
            onChange={handleChange}
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email ? <span className="field__error">{errors.email}</span> : null}
        </div>

        <div className={`field ${errors.title ? 'field--error' : ''}`}>
          <label htmlFor="staff-title">Job title</label>
          <input
            id="staff-title"
            name="title"
            placeholder="e.g. People Operations Facilitator"
            value={form.title}
            onChange={handleChange}
            aria-invalid={Boolean(errors.title)}
          />
          {errors.title ? <span className="field__error">{errors.title}</span> : null}
        </div>

        <div className={`field ${errors.department ? 'field--error' : ''}`}>
          <label htmlFor="staff-department">Department</label>
          <input
            id="staff-department"
            name="department"
            placeholder="e.g. People Operations"
            value={form.department}
            onChange={handleChange}
            aria-invalid={Boolean(errors.department)}
          />
          {errors.department ? <span className="field__error">{errors.department}</span> : null}
        </div>
      </div>

      <Notice tone="danger">{submitError}</Notice>

      <div className="modal__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Saving…' : 'Add staff'}
        </button>
      </div>
    </form>
  )
}
