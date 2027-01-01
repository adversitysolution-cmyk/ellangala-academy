import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import ActionMenu from '../components/ActionMenu';
import EmptyState from '../components/EmptyState';
import { certificateService, downloadCertificatePdf } from '../services/certificateService';
import {
  Award, Users, UploadCloud, Mail, MailWarning, FileCheck2, RefreshCw,
  Eye, Download, Send, Ban, Save, ShieldCheck, Search, Loader2, AlertCircle
} from 'lucide-react';
import '../styles/pages/events.css';

// Accessible on/off switch (a real checkbox underneath).
function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="evc-toggle">
      <span className="evc-toggle__text">
        <span className="evc-toggle__label">{label}</span>
        {hint && <span className="admin-hint">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="evc-toggle__track" aria-hidden="true"><span /></span>
    </label>
  );
}

const FILTER_LABELS = { all: 'All', generated: 'Generated', email_sent: 'Emailed', email_failed: 'Email failed', revoked: 'Revoked' };

export default function EventCertificatesPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [cfg, setCfg] = useState(null);
  const [savingCfg, setSavingCfg] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [revokeFor, setRevokeFor] = useState(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await certificateService.listCertificates(id, { search, filter });
      setData(res);
      setCfg((prev) => prev || res.config);
    } catch (e) {
      setError(e.message);
    }
  }, [id, search, filter]);

  useEffect(() => { load(); }, [load]);

  const saveConfig = async () => {
    setSavingCfg(true);
    try {
      const { config } = await certificateService.updateSettings(id, {
        certificateEnabled: cfg.certificateEnabled,
        templateId: cfg.templateId,
        requireRegistrationMatch: cfg.requireRegistrationMatch,
        autoSendEmail: cfg.autoSendEmail,
        eligibilityMode: cfg.eligibilityMode,
        idFormat: cfg.idFormat,
        orgCode: cfg.orgCode,
        eventCode: cfg.eventCode
      });
      setCfg(config);
    } catch (e) { setError(e.message); }
    setSavingCfg(false);
  };

  const doRegenerate = async (certId) => {
    setBusy(certId);
    try { await certificateService.regenerate(certId); await load(); } catch (e) { setError(e.message); }
    setBusy('');
  };

  const doResend = async (certId) => {
    setBusy(certId);
    try { await certificateService.resend(certId); await load(); } catch (e) { setError(e.message); }
    setBusy('');
  };

  const doRevoke = async () => {
    try {
      await certificateService.revoke(revokeFor, revokeReason.trim());
      setRevokeFor(null); setRevokeReason('');
      await load();
    } catch (e) { setError(e.message); }
  };

  const retryEmails = async () => {
    setBusy('emails');
    try { await certificateService.retryFailedEmails(id); await load(); } catch (e) { setError(e.message); }
    setBusy('');
  };

  if (!data && !error) {
    return <AdminLayout title="Certificates"><EmptyState icon={Loader2} title="Loading certificates…" description="" /></AdminLayout>;
  }
  if (error && !data) {
    return (
      <AdminLayout title="Certificates">
        <EmptyState icon={AlertCircle} title="Couldn’t load certificates" description={error}
          action={<Link to="/admin/events" className="admin-btn">Back to events</Link>} />
      </AdminLayout>
    );
  }

  const { event, stats, templates = [], certificates = [], audit = [] } = data;
  const templateConfigured = templates.length > 0 && cfg?.templateId;

  return (
    <AdminLayout
      title="Certificates"
      subtitle={`${event.title} · ${event.eventDateText} · ${event.mode}${event.venue ? ' · ' + event.venue : ''}`}
      action={(
        <>
          {stats.emailsFailed > 0 && (
            <button type="button" className="admin-btn" onClick={retryEmails} disabled={busy === 'emails'}>
              <RefreshCw size={15} className={busy === 'emails' ? 'spin-animation' : undefined} /> Retry {stats.emailsFailed} failed email{stats.emailsFailed === 1 ? '' : 's'}
            </button>
          )}
          <Link to={`/admin/events/${id}/certificates/import`} className="admin-btn admin-btn--primary">
            <UploadCloud size={16} /> Upload attendance sheet
          </Link>
        </>
      )}
    >
      {error && <div className="evc-alert evc-alert--error" style={{ marginBottom: 16 }} role="alert">{error}</div>}

      <div className="admin-stats-grid evc-stats">
        <StatCard title="Registered" value={stats.registered} icon={Users} color="#175CD3" bgColor="#EFF8FF" />
        <StatCard title="Attendance" value={stats.attendanceUploaded} icon={UploadCloud} color="#5925DC" bgColor="#F4F3FF" />
        <StatCard title="Generated" value={stats.generated} icon={Award} color="#B0752D" bgColor="#FBF3E6" />
        <StatCard title="Processing" value={stats.processing} icon={FileCheck2} color="#0E7090" bgColor="#ECFDFF" />
        <StatCard title="Emails sent" value={stats.emailsSent} icon={Mail} color="#067647" bgColor="#ECFDF3" />
        <StatCard title="Emails failed" value={stats.emailsFailed} icon={MailWarning} color="#B42318" bgColor="#FEF3F2" />
      </div>

      <div className="admin-split evc-split">
        <section className="admin-card">
          <div className="admin-toolbar">
            <label className="admin-search">
              <Search size={16} />
              <input
                type="search"
                className="admin-input"
                placeholder="Search name, email or certificate ID"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search certificates"
              />
            </label>
            <div className="admin-segmented" role="group" aria-label="Filter certificates">
              {Object.keys(FILTER_LABELS).map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{FILTER_LABELS[f]}</button>
              ))}
            </div>
          </div>

          {certificates.length === 0 ? (
            <EmptyState
              bare
              icon={Award}
              title={filter === 'all' && !search ? 'No certificates yet' : 'Nothing matches'}
              description={filter === 'all' && !search
                ? 'Upload an attendance sheet, review the participants, then generate certificates.'
                : 'Try another filter or search.'}
            />
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table admin-table--actions admin-table--cards evt-table">
                <thead>
                  <tr>
                    <th>Participant</th>
                    <th>Certificate ID</th>
                    <th>PDF</th>
                    <th>Email</th>
                    <th>Issued</th>
                    <th><span className="visually-hidden">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {certificates.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div className="evr-person">{c.participantName}</div>
                        <div className="evr-contact admin-clamp-1" style={{ maxWidth: 200 }} title={c.participantEmail}>{c.participantEmail}</div>
                      </td>
                      <td data-label="Certificate ID"><code className="evc-code">{c.certificateNumber}</code></td>
                      <td data-label="PDF"><StatusBadge status={c.status === 'revoked' ? 'cancelled' : (c.pdfPath ? 'published' : 'processing')} /></td>
                      <td data-label="Email"><StatusBadge status={c.emailStatus === 'SENT' ? 'delivered' : c.emailStatus === 'FAILED' ? 'failed' : 'pending'} /></td>
                      <td data-label="Issued" className="cell-nowrap cell-muted">{(c.issuedAt || '').slice(0, 10) || '—'}</td>
                      <td>
                        <div className="admin-row-actions">
                          <button type="button" className="admin-action-btn admin-action-btn--gold" title="Download PDF" aria-label={`Download certificate for ${c.participantName}`}
                            onClick={() => downloadCertificatePdf(c.id, `${c.certificateNumber}.pdf`).catch((e) => setError(e.message))}>
                            <Download size={16} />
                          </button>
                          <ActionMenu
                            label={`More actions for ${c.participantName}`}
                            items={[
                              { label: 'View / verify', icon: Eye, to: `/verify-certificate?id=${encodeURIComponent(c.certificateNumber)}`, target: '_blank' },
                              { label: busy === c.id ? 'Sending…' : 'Resend email', icon: Send, onClick: () => doResend(c.id) },
                              ...(c.status === 'revoked' ? [] : [{ label: 'Regenerate PDF', icon: RefreshCw, onClick: () => doRegenerate(c.id) }]),
                              ...(c.status === 'revoked' ? [] : [{ divider: true }, { label: 'Revoke', icon: Ban, danger: true, onClick: () => setRevokeFor(c.id) }])
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="admin-stack">
          {cfg && (
            <section className="admin-card">
              <div className="admin-card__header">
                <div>
                  <h2 className="admin-card__title">Settings</h2>
                  <div className="admin-card__sub">Event name and dates come from the event.</div>
                </div>
              </div>
              <div className="admin-card__body evf-fields">
                <div className="evc-toggles">
                  <Toggle label="Certificates enabled" checked={!!cfg.certificateEnabled} onChange={(v) => setCfg({ ...cfg, certificateEnabled: v })} />
                  <Toggle label="Require registration match" checked={!!cfg.requireRegistrationMatch} onChange={(v) => setCfg({ ...cfg, requireRegistrationMatch: v })} />
                  <Toggle label="Email certificates automatically" checked={!!cfg.autoSendEmail} onChange={(v) => setCfg({ ...cfg, autoSendEmail: v })} />
                </div>
                <div className="admin-form-group">
                  <div className="evf-labelrow">
                    <label className="admin-label" htmlFor="evc-template">Template</label>
                    <Link to="/admin/certificate-templates" className="evr-link" style={{ fontSize: 12.5 }}>Manage</Link>
                  </div>
                  <select id="evc-template" className="admin-select" value={cfg.templateId || ''} onChange={(e) => setCfg({ ...cfg, templateId: e.target.value })}>
                    <option value="">Select a template</option>
                    {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  {!templateConfigured && <span className="evf-warn">No template selected.</span>}
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evc-elig">Eligibility</label>
                  <input id="evc-elig" className="admin-input" value="Uploaded attendance sheet" readOnly />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="evc-idformat">Certificate ID format</label>
                  <input id="evc-idformat" className="admin-input" value={cfg.idFormat || ''} onChange={(e) => setCfg({ ...cfg, idFormat: e.target.value })} placeholder="{org}-{event}-{year}-{seq}" />
                </div>
                <div className="evf-grid evf-grid--2">
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="evc-org">Org code</label>
                    <input id="evc-org" className="admin-input" value={cfg.orgCode || ''} onChange={(e) => setCfg({ ...cfg, orgCode: e.target.value })} placeholder="ELA" />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="evc-evcode">Event code</label>
                    <input id="evc-evcode" className="admin-input" value={cfg.eventCode || ''} onChange={(e) => setCfg({ ...cfg, eventCode: e.target.value })} placeholder="auto" />
                  </div>
                </div>
              </div>
              <div className="admin-card__footer" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="admin-btn admin-btn--primary" onClick={saveConfig} disabled={savingCfg}>
                  <Save size={15} /> {savingCfg ? 'Saving…' : 'Save settings'}
                </button>
              </div>
            </section>
          )}

          {audit.length > 0 && (
            <section className="admin-card">
              <div className="admin-card__header">
                <h2 className="admin-card__title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><ShieldCheck size={16} /> Recent activity</h2>
              </div>
              <ul className="evc-audit">
                {audit.map((a) => (
                  <li key={a.id}>
                    <span><strong>{a.action}</strong> · {a.actor}</span>
                    <time>{(a.createdAt || '').replace('T', ' ').slice(0, 16)}</time>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {revokeFor && (
        <div className="admin-modal-backdrop" onClick={() => setRevokeFor(null)}>
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="evc-revoke-title" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal__head evm-head">
              <span className="evm-icon"><Ban size={20} /></span>
              <h2 className="evm-title" id="evc-revoke-title">Revoke certificate</h2>
            </div>
            <div className="admin-modal__body evf-fields">
              <p className="evm-text">It stays on record for audit, and public verification will show it as revoked.</p>
              <textarea
                className="admin-textarea" rows={3} placeholder="Reason (required), e.g. issued to the wrong participant"
                value={revokeReason} onChange={(e) => setRevokeReason(e.target.value)} aria-label="Reason" autoFocus
              />
            </div>
            <div className="admin-modal__foot">
              <button type="button" className="admin-btn" onClick={() => setRevokeFor(null)}>Cancel</button>
              <button type="button" className="admin-btn evm-danger-solid" onClick={doRevoke} disabled={!revokeReason.trim()}>
                Revoke certificate
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
