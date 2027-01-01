import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import '../styles/pages/people.css';
import { enrollmentService } from '../services/enrollmentService';
import { ArrowLeft, Save, Phone, Mail, MapPin, CheckCircle2, ClipboardList } from 'lucide-react';

function formatDate(dateStr) {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return dateStr;
  }
}

export default function EnrollmentDetailPage() {
  const { id } = useParams();
  const [enrollment, setEnrollment] = useState(null);
  const [status, setStatus] = useState('New');
  const [internalNotes, setInternalNotes] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    enrollmentService.getEnrollmentById(id).then((item) => {
      if (item) {
        setEnrollment(item);
        setStatus(item.status || 'New');
        setInternalNotes(item.internalNotes || '');
      }
    }).catch(() => {});
  }, [id]);

  if (!enrollment) {
    return (
      <AdminLayout title="Enrollment not found">
        <EmptyState
          icon={ClipboardList}
          title="This enrollment could not be found"
          description="It may have been deleted, or the link is wrong."
          action={<Link to="/admin/enrollments" className="admin-btn"><ArrowLeft size={16} /> Back to enrollments</Link>}
        />
      </AdminLayout>
    );
  }

  const handleSave = async () => {
    await enrollmentService.updateEnrollmentStatus(enrollment.id, status, internalNotes);
    setEnrollment((prev) => ({ ...prev, status, internalNotes }));
    setToastMessage('Saved.');
    setTimeout(() => setToastMessage(''), 3000);
  };

  const dirty = status !== (enrollment.status || 'New') || internalNotes !== (enrollment.internalNotes || '');

  return (
    <AdminLayout
      title={enrollment.fullName || 'Enrollment'}
      subtitle={`${enrollment.id} · received ${formatDate(enrollment.submittedAt)}`}
      action={<StatusBadge status={status} />}
    >
      {toastMessage && (
        <div
          role="status"
          style={{
            position: 'fixed', top: 68, right: 24, zIndex: 1300,
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 14px', borderRadius: 10,
            background: 'var(--admin-navy-dark)', color: '#fff',
            fontSize: 13.5, fontWeight: 600, boxShadow: 'var(--admin-shadow-lg)'
          }}
        >
          <CheckCircle2 size={17} color="#75E0A7" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="people-detail-grid">
        <div className="admin-stack">
          <section className="admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Enquiry</h2>
              <span className="admin-chip">{enrollment.type || enrollment.sourceType || 'Workshop'}</span>
            </div>
            <div className="admin-card__body">
              <dl className="people-facts">
                <div className="people-facts--wide">
                  <dt>Program / event</dt>
                  <dd style={{ fontWeight: 600 }}>{enrollment.interest || enrollment.program || '—'}</dd>
                </div>
                {Number(enrollment.amount) > 0 && (
                  <>
                    <div>
                      <dt>Amount</dt>
                      <dd>₹{enrollment.amount}</dd>
                    </div>
                    <div>
                      <dt>Payment</dt>
                      <dd style={{ color: enrollment.paymentStatus === 'Paid' ? 'var(--admin-green)' : 'var(--admin-amber)', fontWeight: 600 }}>
                        {enrollment.paymentStatus || '—'}
                      </dd>
                    </div>
                  </>
                )}
                {enrollment.attendeesCount > 1 && (
                  <div>
                    <dt>Attendees</dt>
                    <dd>{enrollment.attendeesCount}</dd>
                  </div>
                )}
              </dl>
              {enrollment.message && (
                <div style={{ marginTop: 16 }}>
                  <h3 className="people-section-label">Message</h3>
                  <p className="people-message">{enrollment.message}</p>
                </div>
              )}
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Contact</h2>
              <div className="people-quick-contact">
                {enrollment.phone && (
                  <a href={`tel:${enrollment.phone}`} className="admin-btn admin-btn--sm"><Phone size={14} /> Call</a>
                )}
                {enrollment.email && (
                  <a href={`mailto:${enrollment.email}`} className="admin-btn admin-btn--sm"><Mail size={14} /> Email</a>
                )}
              </div>
            </div>
            <div className="admin-card__body">
              <dl className="people-facts">
                <div>
                  <dt>Phone</dt>
                  <dd>{enrollment.phone || '—'}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{enrollment.email || '—'}</dd>
                </div>
                <div>
                  <dt>City</dt>
                  <dd><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><MapPin size={14} color="var(--admin-text-faint)" />{enrollment.city || '—'}</span></dd>
                </div>
              </dl>
            </div>
          </section>
        </div>

        <section className="admin-card" style={{ position: 'sticky', top: 72 }}>
          <div className="admin-card__header">
            <h2 className="admin-card__title">Follow-up</h2>
          </div>
          <div className="admin-card__body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="admin-form-group">
              <label className="admin-label" htmlFor="enr-status">Status</label>
              <select
                id="enr-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="admin-select"
              >
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Follow-Up">Follow-Up</option>
                <option value="Enrolled">Enrolled</option>
                <option value="Closed">Closed</option>
              </select>
            </div>

            <div className="admin-form-group">
              <label className="admin-label" htmlFor="enr-notes">Internal notes</label>
              <textarea
                id="enr-notes"
                rows={6}
                placeholder="Calls, replies, next follow-up date…"
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                className="admin-textarea"
              />
              <span className="admin-hint">Only admins see these notes.</span>
            </div>

            <button type="button" className="admin-btn admin-btn--primary" onClick={handleSave} disabled={!dirty}>
              <Save size={16} /> Save changes
            </button>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
