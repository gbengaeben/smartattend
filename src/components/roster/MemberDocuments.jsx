import { useRef } from 'react'
import Modal from '../ui/Modal'

function today() {
  return new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

export default function MemberDocuments({ member, type, onClose }) {
  const ref = useRef(null)
  const isAcceptance = type === 'acceptance'
  const title = isAcceptance ? 'Acceptance Letter' : 'Membership Application Form'

  function handlePrint() {
    const content = ref.current
    if (!content) return
    const win = window.open('', '_blank', 'width=900,height=700')
    if (!win) return
    win.document.write(`<!doctype html><html><head><title>${title}</title>
      <style>
        body{font-family:Georgia,'Times New Roman',serif;margin:40px;color:#111;line-height:1.6}
        .letterhead{border-bottom:2px solid #1a3a6b;padding-bottom:16px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:flex-start;gap:20px}
        .brand{font-size:28px;font-weight:700;color:#1a3a6b;margin:0}.sub{color:#555;margin:4px 0 0;font-size:13px}
        .doc-title{text-align:center;font-size:20px;font-weight:700;margin:24px 0;text-transform:uppercase;letter-spacing:.04em}
        .meta{margin:18px 0}.meta p{margin:4px 0}
        .body p{margin:12px 0}
        .photo{width:110px;height:110px;object-fit:cover;border:1px solid #ccc;border-radius:6px}
        .photo-placeholder{width:110px;height:110px;border:1px solid #ccc;border-radius:6px;display:grid;place-items:center;color:#777;font-size:12px;text-align:center}
        .sig-row{display:flex;justify-content:space-between;gap:40px;margin-top:48px}
        .sig{width:45%}.sig-line{border-top:1px solid #333;margin-top:48px;padding-top:6px;font-size:13px}
        .field-line{display:inline-block;min-width:220px;border-bottom:1px solid #555}
        table.details{width:100%;border-collapse:collapse;margin:16px 0} table.details td{padding:8px 6px;border-bottom:1px solid #ddd;vertical-align:top}
        table.details td:first-child{width:180px;font-weight:700;color:#333}
        .muted{color:#555;font-size:13px}
        @media print{body{margin:20mm}}
      </style></head><body>${content.innerHTML}</body></html>`)
    win.document.close()
    win.focus()
    win.print()
  }

  return (
    <Modal title={title} subtitle={isAcceptance ? 'Print or save this acceptance letter for the member.' : 'Print or save this application form for the member.'} onClose={onClose}>
      <div className="doc-actions">
        <button type="button" className="btn btn--primary btn--small" onClick={handlePrint}>Print / Save PDF</button>
      </div>
      <div className="document-preview" ref={ref}>
        <div className="letterhead">
          <div>
            <p className="brand">SmartAttend</p>
            <p className="sub">Attendance & Certification Program</p>
            <p className="sub">admin@smartattend.app</p>
          </div>
          {member.photo ? (
            <img className="photo" src={member.photo} alt={`${member.name} profile`} />
          ) : (
            <div className="photo-placeholder">Photo required</div>
          )}
        </div>

        <p className="doc-title">{title}</p>
        <p className="meta"><strong>Date:</strong> {today()}</p>
        <p className="meta"><strong>Reference:</strong> {member.code}</p>

        {isAcceptance ? (
          <div className="body">
            <p>Dear <strong>{member.name}</strong>,</p>
            <p>
              We are pleased to inform you that your application to participate in the SmartAttend
              program has been <strong>accepted</strong>. Your membership has been recorded and you are
              eligible to attend scheduled sessions and receive certification upon meeting the program
              attendance requirements.
            </p>
            <table className="details">
              <tbody>
                <tr><td>Member Name</td><td>{member.name}</td></tr>
                <tr><td>Member ID</td><td>{member.code}</td></tr>
                <tr><td>Email</td><td>{member.email}</td></tr>
                <tr><td>Department / Team</td><td>{member.department}</td></tr>
                <tr><td>Status</td><td>{member.status === 'active' ? 'Active' : member.status}</td></tr>
              </tbody>
            </table>
            <p>
              Please keep this letter for your records. Your profile photo on file will be used for
              identification and certification. If any details are incorrect, contact the administrator.
            </p>
            <p>Sincerely,</p>
            <p><strong>Program Administrator</strong><br />SmartAttend</p>
          </div>
        ) : (
          <div className="body">
            <p className="muted">Complete this form to apply for membership. All fields marked * are required.</p>
            <table className="details">
              <tbody>
                <tr><td>Full Name *</td><td>{member.name || <span className="field-line" />}</td></tr>
                <tr><td>Member ID</td><td>{member.code || <span className="field-line" />}</td></tr>
                <tr><td>Email Address *</td><td>{member.email || <span className="field-line" />}</td></tr>
                <tr><td>Phone Number *</td><td><span className="field-line" /></td></tr>
                <tr><td>Department / Team *</td><td>{member.department || <span className="field-line" />}</td></tr>
                <tr><td>Address</td><td><span className="field-line" /></td></tr>
                <tr><td>Profile Photo *</td><td>{member.photo ? 'Provided (attached)' : 'To be attached (required for certification)'}</td></tr>
              </tbody>
            </table>
            <p>
              <strong>Declaration:</strong> I confirm that the information provided is accurate and I agree
              to comply with the program attendance and conduct requirements. I understand that my profile
              photo will be used for my certification.
            </p>
            <div className="sig-row">
              <div className="sig"><div className="sig-line">Applicant Signature</div></div>
              <div className="sig"><div className="sig-line">Date</div></div>
            </div>
            <div className="sig-row">
              <div className="sig"><div className="sig-line">Administrator Approval</div></div>
              <div className="sig"><div className="sig-line">Date</div></div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
