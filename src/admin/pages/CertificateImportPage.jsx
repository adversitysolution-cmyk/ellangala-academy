import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import { certificateService } from '../services/certificateService';
import { UploadCloud, ArrowLeft, ArrowRight, CheckCircle2, AlertTriangle, Check } from 'lucide-react';
import '../styles/pages/events.css';
const APP_FIELDS = [
  { key: 'name', label: 'Participant Name', required: true },
  { key: 'email', label: 'Email', required: true },
  { key: 'phone', label: 'Phone', required: false }
];
const STATUS_COLORS = {
  READY: '#067647', INVALID: '#B42318', DUPLICATE: '#B54708',
  UNMATCHED: '#5925DC', ALREADY_CERTIFIED: '#175CD3', EXCLUDED: '#667085'
};
const STATUS_TONE = {
  READY: 'status-published', INVALID: 'status-cancelled', DUPLICATE: 'status-new',
  UNMATCHED: 'status-scheduled', ALREADY_CERTIFIED: 'status-completed', EXCLUDED: 'status-draft'
};
const STEPS = [['upload', 'Upload'], ['map', 'Map columns'], ['review', 'Review & generate']];
const prettyStatus = (s) => s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export default function CertificateImportPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [step, setStep] = useState('upload'); // upload | map | review | done
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [uploadInfo, setUploadInfo] = useState(null);
  const [mapping, setMapping] = useState({ name: '', email: '', phone: '' });
  const [phoneRequired, setPhoneRequired] = useState(false);
  const [review, setReview] = useState(null); // { batch, counts, participants }
  const [showConfirm, setShowConfirm] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    setError(''); setBusy(true);
    try {
      const info = await certificateService.uploadSpreadsheet(id, file);
      setUploadInfo(info);
      setMapping({ name: info.autoMapping.name || '', email: info.autoMapping.email || '', phone: info.autoMapping.phone || '' });
      setStep('map');
    } catch (e) { setError(e.message); }
    setBusy(false);
  };

  const applyMapping = async () => {
    setError('');
    if (!mapping.name) return setError('Please map the Participant Name column.');
    if (!mapping.email) return setError('Please map the Email column.');
    setBusy(true);
    try {
      const res = await certificateService.setColumnMapping(uploadInfo.batch.id, mapping, phoneRequired);
      setReview(res);
      setStep('review');
    } catch (e) { setError(e.message); }
    setBusy(false);
  };

  const toggleExclude = async (p) => {
    try {
      const updated = await certificateService.updateParticipant(p.id, {
        action: p.status === 'EXCLUDED' ? 'approve' : 'exclude'
      });
      setReview((r) => ({ ...r, participants: r.participants.map((x) => (x.id === p.id ? updated : x)) }));
    } catch (e) { setError(e.message); }
  };

  const editField = async (p, field, value) => {
    try {
      const updated = await certificateService.updateParticipant(p.id, { [field]: value });
      setReview((r) => ({ ...r, participants: r.participants.map((x) => (x.id === p.id ? updated : x)) }));
    } catch (e) { setError(e.message); }
  };

  const generate = async () => {
    setBusy(true); setError('');
    try {
      const res = await certificateService.generate(uploadInfo.batch.id);
      if (!res.created) {
        setError('No new certificates were created: everyone in this sheet already has a certificate for this event.');
        setBusy(false); setShowConfirm(false);
        return;
      }
      navigate(`/admin/events/${id}/certificates/batches/${res.batchId}`);
    } catch (e) { setError(e.message); setBusy(false); setShowConfirm(false); }
  };

  const counts = review?.participants?.reduce((acc, p) => {
    acc[p.status] = (acc[p.status] || 0) + 1;
    return acc;
  }, {}) || {};
  const eligibleCount = review?.participants?.filter((p) => p.eligible && p.status === 'READY').length || 0;

  const stepIndex = STEPS.findIndex(([k]) => k === step);

  return (
    <AdminLayout
      title="Upload attendance sheet"
      subtitle="Google Form → Google Sheet → download as XLSX or CSV → upload here."
      action={<Link to={`/admin/events/${id}/certificates`} className="admin-btn"><ArrowLeft size={15} /> Certificates</Link>}
    >
      <div className="admin-stack">
        <ol className="cti-steps" aria-label="Progress">
          {STEPS.map(([k, label], i) => (
            <li key={k} className={i === stepIndex ? 'is-current' : i < stepIndex ? 'is-done' : ''} aria-current={i === stepIndex ? 'step' : undefined}>
              <span className="cti-steps__num">{i < stepIndex ? <Check size={13} /> : i + 1}</span>
              <span>{label}</span>
            </li>
          ))}
        </ol>

        {error && <div className="evc-alert evc-alert--error" role="alert" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><AlertTriangle size={16} />{error}</div>}

        {step === 'upload' && (
          <label className={`cti-drop${busy ? ' is-busy' : ''}`}>
            <span className="cti-drop__icon"><UploadCloud size={26} /></span>
            <span className="cti-drop__title">{busy ? 'Uploading…' : 'Choose a .csv, .xlsx or .xls file'}</span>
            <span className="admin-hint">Up to 5 MB. Usually has Full name, Email and Phone columns.</span>
            <input type="file" accept=".csv,.xlsx,.xls" hidden disabled={busy}
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; handleFile(f); }} />
          </label>
        )}

        {step === 'map' && uploadInfo && (
          <section className="admin-card">
            <div className="admin-card__header">
              <div>
                <h2 className="admin-card__title">Match your columns</h2>
                <div className="admin-card__sub">{uploadInfo.totalRows} rows found in <strong>{uploadInfo.batch.fileName}</strong>.</div>
              </div>
            </div>
            <div className="admin-card__body evf-fields">
              <div className="cti-map">
                {APP_FIELDS.map((f) => (
                  <div key={f.key} className="cti-map__row">
                    <label className="admin-label" htmlFor={`cti-${f.key}`}>
                      {f.label}{f.required || (f.key === 'phone' && phoneRequired) ? <span className="evf-req"> *</span> : ''}
                    </label>
                    <ArrowRight size={14} className="cti-map__arrow" aria-hidden="true" />
                    <select id={`cti-${f.key}`} className="admin-select"
                      value={mapping[f.key]} onChange={(e) => setMapping({ ...mapping, [f.key]: e.target.value })}>
                      <option value="">{f.key === 'phone' ? 'Ignore' : 'Select a column'}</option>
                      {uploadInfo.headers.map((h) => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                ))}
              </div>
              <label className="evf-check" style={{ alignSelf: 'flex-start' }}>
                <input type="checkbox" checked={phoneRequired} onChange={(e) => setPhoneRequired(e.target.checked)} />
                <span>Phone is required</span>
              </label>
              <div>
                <div className="admin-label" style={{ marginBottom: 6 }}>First rows of the sheet</div>
                <div className="admin-table-wrap cti-sample">
                  <table className="admin-table">
                    <thead><tr>{uploadInfo.headers.map((h) => <th key={h}>{h}</th>)}</tr></thead>
                    <tbody>
                      {uploadInfo.sampleRows.map((row, i) => (
                        <tr key={i}>{uploadInfo.headers.map((h) => <td key={h} className="cell-nowrap">{row[h]}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="admin-card__footer" style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="admin-btn admin-btn--primary" onClick={applyMapping} disabled={busy}>
                {busy ? 'Validating…' : 'Validate & preview'} <ArrowRight size={15} />
              </button>
            </div>
          </section>
        )}

        {step === 'review' && review && (
          <>
            <div className="admin-stats-grid cti-counts" style={{ marginBottom: 0 }}>
              {['READY', 'UNMATCHED', 'INVALID', 'DUPLICATE', 'ALREADY_CERTIFIED', 'EXCLUDED'].map((st) => (
                <div key={st} className="admin-stat-card">
                  <span className="admin-stat-card__text">
                    <span className="admin-stat-card__lbl">{prettyStatus(st)}</span>
                    <span className="admin-stat-card__val" style={{ color: STATUS_COLORS[st] }}>{counts[st] || 0}</span>
                  </span>
                </div>
              ))}
            </div>

            <section className="admin-card">
              <div className="admin-table-wrap">
                <table className="admin-table admin-table--actions admin-table--cards evt-table">
                  <thead>
                    <tr><th>Name</th><th>Email</th><th>Phone</th><th>Registration</th><th>Status</th><th><span className="visually-hidden">Include or exclude</span></th></tr>
                  </thead>
                  <tbody>
                    {review.participants.map((p) => (
                      <tr key={p.id} className={p.status === 'EXCLUDED' ? 'cti-excluded' : undefined}>
                        <td><input className="admin-input admin-btn--sm" style={{ minWidth: 150, height: 34 }} aria-label="Name" defaultValue={p.name} onBlur={(e) => e.target.value !== p.name && editField(p, 'name', e.target.value)} /></td>
                        <td data-label="Email"><input className="admin-input" style={{ minWidth: 190, height: 34 }} aria-label="Email" defaultValue={p.email} onBlur={(e) => e.target.value !== p.email && editField(p, 'email', e.target.value)} /></td>
                        <td data-label="Phone"><input className="admin-input" style={{ minWidth: 120, height: 34 }} aria-label="Phone" defaultValue={p.phone} onBlur={(e) => e.target.value !== p.phone && editField(p, 'phone', e.target.value)} /></td>
                        <td data-label="Registration" className="cell-muted">{p.registrationId || (p.status === 'UNMATCHED' ? 'Not registered' : '—')}</td>
                        <td data-label="Status">
                          <span className={`status-badge ${STATUS_TONE[p.status] || 'status-draft'}`}><span className="status-badge__dot" />{prettyStatus(p.status)}</span>
                          {p.validationErrors?.length > 0 && <div className="cell-sub" style={{ color: 'var(--admin-red)' }}>{p.validationErrors.join(', ')}</div>}
                        </td>
                        <td>
                          <div className="admin-row-actions">
                            <button type="button" className="admin-btn admin-btn--sm" onClick={() => toggleExclude(p)}>
                              {p.status === 'EXCLUDED' ? 'Include' : 'Exclude'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="admin-savebar" style={{ marginTop: 0 }}>
              <span className="admin-savebar__note">
                {eligibleCount === 0 ? <span style={{ color: 'var(--admin-red)' }}>No eligible participants found.</span> : `${eligibleCount} ready for a certificate`}
              </span>
              <button type="button" className="admin-btn" onClick={() => setStep('map')}><ArrowLeft size={15} /> Back to mapping</button>
              <button type="button" className="admin-btn admin-btn--primary" disabled={eligibleCount === 0} onClick={() => setShowConfirm(true)}>
                Generate {eligibleCount} certificate{eligibleCount === 1 ? '' : 's'}
              </button>
            </div>
          </>
        )}
      </div>

      {showConfirm && (
        <div className="admin-modal-backdrop" onClick={() => !busy && setShowConfirm(false)}>
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="cti-confirm-title" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal__head evm-head">
              <span className="evm-icon" style={{ background: 'var(--admin-gold-light)', color: 'var(--admin-gold-hover)' }}><CheckCircle2 size={20} /></span>
              <h2 className="evm-title" id="cti-confirm-title">Generate certificates?</h2>
            </div>
            <div className="admin-modal__body evf-fields">
              <p className="evm-text" style={{ color: 'var(--admin-text-main)' }}>
                Certificates for <strong>{eligibleCount} participant{eligibleCount === 1 ? '' : 's'}</strong> of <strong>{uploadInfo?.event?.title}</strong>.
              </p>
              <p className="evm-text">Anyone who already has a certificate won’t get a duplicate. This runs in the background.</p>
            </div>
            <div className="admin-modal__foot">
              <button type="button" className="admin-btn" onClick={() => setShowConfirm(false)} disabled={busy}>Cancel</button>
              <button type="button" className="admin-btn admin-btn--primary" onClick={generate} disabled={busy}>
                {busy ? 'Starting…' : `Generate ${eligibleCount}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
