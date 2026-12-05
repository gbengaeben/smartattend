import { useState } from 'react'
import { useData } from '../../hooks/useData'
import { todayISO } from '../../utils/date'
import { hasErrors, validateSessionForm } from '../../utils/validation'
import Notice from '../ui/Notice'

function buildInitialForm(staff) {
  return {
    title: '',
    code: '',
    facilitatorId: staff[0]?.id ?? '',
    location: '',
    date: todayISO(),
    startTime: '09:00',
    endTime: '10:00'
  }
}

export default function SessionForm({ onClose }) {
  const { data, createSession } = useData()
  const [form, setForm] = useState(() => buildInitialForm(data.staff))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const noFacilitators = data.staff.length === 0

  function handleChange(event) {
    const { name, value } = event.target
    setForm(previous => ({ ...previous, [name]: value }))
    setErrors(previous => ({ ...previous, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const nextErrors = validateSessionForm(form, data.sessions)
    if (hasErrors(nextErrors)) {
      setErrors(nextErrors)
      return
    }

    setSaving(true)
    setSubmitError('')

    try {
      await createSession(form)
      onClose()
    } catch (error) {
      setSubmitError(error.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {noFacilitators ? (
        <Notice tone="warning">
          Add a facilitator under Roster → Staff before creating a session.
        </Notice>
      ) : null}

      <div className="form-grid">
        <div className={`field ${errors.title ? 'field--error' : ''}`}>
          <label htmlFor="session-title">Session title</label>
          <input
            id="session-title"
            name="title"
            placeholder="e.g. Monthly Safety Briefing"
            value={form.title}
            onChange={handleChange}
            aria-invalid={Boolean(errors.title)}
          />
          {errors.title ? <span className="field__error">{errors.title}</span> : null}
        </div>

        <div className={`field ${errors.code ? 'field--error' : ''}`}>
          <label htmlFor="session-code">Course / session code</label>
          <input
            id="session-code"
            name="code"
            placeholder="e.g. ORG-SAF-01"
            value={form.code}
            onChange={handleChange}
            aria-invalid={Boolean(errors.code)}
          />
          {errors.code ? <span className="field__error">{errors.code}</span> : null}
        </div>

        <div className="field">
          <label htmlFor="session-facilitator">Facilitator</label>
          <select
            id="session-facilitator"
            name="facilitatorId"
            value={form.facilitatorId}
            onChange={handleChange}
            disabled={noFacilitators}
          >
            {noFacilitators ? <option value="">No facilitators available</option> : null}
            {data.staff.map(person => (
              <option key={person.id} value={person.id}>{person.name}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="session-location">Location</label>
          <input
            id="session-location"
            name="location"
            placeholder="e.g. Hall A"
            value={form.location}
            onChange={handleChange}
          />
        </div>

        <div className={`field ${errors.date ? 'field--error' : ''}`}>
          <label htmlFor="session-date">Date</label>
          <input
            id="session-date"
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            aria-invalid={Boolean(errors.date)}
          />
          {errors.date ? <span className="field__error">{errors.date}</span> : null}
        </div>

        <div className="form-grid form-grid--inline">
          <div className={`field ${errors.startTime ? 'field--error' : ''}`}>
            <label htmlFor="session-start">Start time</label>
            <input
              id="session-start"
              type="time"
              name="startTime"
              value={form.startTime}
              onChange={handleChange}
              aria-invalid={Boolean(errors.startTime)}
            />
            {errors.startTime ? <span className="field__error">{errors.startTime}</span> : null}
          </div>

          <div className={`field ${errors.endTime ? 'field--error' : ''}`}>
            <label htmlFor="session-end">End time</label>
            <input
              id="session-end"
              type="time"
              name="endTime"
              value={form.endTime}
              onChange={handleChange}
              aria-invalid={Boolean(errors.endTime)}
            />
            {errors.endTime ? <span className="field__error">{errors.endTime}</span> : null}
          </div>
        </div>
      </div>

      <Notice tone="danger">{submitError}</Notice>

      <div className="modal__actions">
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary" disabled={saving || noFacilitators}>
          {saving ? 'Creating…' : 'Create session'}
        </button>
      </div>
    </form>
  )
}
