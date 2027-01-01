import React, { useState, useEffect } from 'react';
import AdminLayout from '../components/AdminLayout';
import EmptyState from '../components/EmptyState';
import { certificateService } from '../services/certificateService';
import { uploadService } from '../services/uploadService';
import StatusBadge from '../components/StatusBadge';
import { Plus, Save, FileText, Pencil, Upload, Award } from 'lucide-react';
import '../styles/pages/events.css';
const PLACEHOLDERS = ['{{participant_name}}', '{{event_name}}', '{{event_date_text}}', '{{start_date}}', '{{end_date}}',
  '{{organization_name}}', '{{venue}}', '{{certificate_id}}', '{{issue_date}}', '{{verification_url}}'];

const EMPTY = {
  name: '', organizationName: 'Ellangala’s Academy', signatoryName: 'Dr. Naveen Ellangala', signatoryTitle: 'Founder',
  address: '', headingText: 'Certificate of Completion',
  bodyText: 'This is to certify that {{participant_name}} has successfully completed the "{{event_name}}" course at {{organization_name}}, {{event_date_text}}.',
  logoUrl: '', signatureUrl: '', sealUrl: '', backgroundUrl: '',
  renderMode: 'classic', overlayConfig: null, qualifications: '', isActive: true
};

// Overlay-mode position knobs (top-left PDF points). Blank = built-in default.
const OVERLAY_FIELDS = [
  ['name.x', 'Name X', 300], ['name.y', 'Name Y', 450], ['name.size', 'Name size', 17],
  ['body.x', 'Body X', 78], ['body.y', 'Body Y', 506], ['body.size', 'Body size', 16], ['body.width', 'Body box width', 440],
  ['qr.x', 'QR X', 275], ['qr.y', 'QR Y', 600], ['qr.size', 'QR size', 52],
  ['certId.x', 'Cert-No X', 219], ['certId.y', 'Cert-No Y', 664], ['certId.size', 'Cert-No size', 8]
];
// Only needed when the uploaded design still has the old body text baked in.
const ERASE_FIELDS = [
  ['erase.x', 'Erase X', ''], ['erase.y', 'Erase Y', ''],
  ['erase.width', 'Erase W', ''], ['erase.height', 'Erase H', '']
];
const getPath = (o, p) => p.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
const setPath = (o, p, v) => {
  const ks = p.split('.'); const out = JSON.parse(JSON.stringify(o || {})); let cur = out;
  ks.slice(0, -1).forEach((k) => { cur[k] = cur[k] || {}; cur = cur[k]; });
  if (v === '' || v == null || Number.isNaN(v)) delete cur[ks[ks.length - 1]];
  else cur[ks[ks.length - 1]] = v;
  return out;
};

export default function CertificateTemplatesPage() {
  const [templates, setTemplates] = useState([]);
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => certificateService.getTemplates().then(setTemplates).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const uploadAsset = async (k, file) => {
    if (!file) return;
    try { const { url } = await uploadService.uploadImage(file); set(k, url); }
    catch (e) { setError(e.message); }
  };

  const save = async () => {
    if (!form.name.trim()) return setError('Template name is required.');
    setSaving(true); setError('');
    try {
      if (form.id) await certificateService.updateTemplate(form.id, form);
      else await certificateService.createTemplate(form);
      setForm(null);
      load();
    } catch (e) { setError(e.message); }
    setSaving(false);
  };

  const copyPlaceholder = (p) => { try { navigator.clipboard.writeText(p); } catch { /* ignore */ } };
  const isOverlay = form?.renderMode === 'overlay';

  return (
    <AdminLayout
      title={form ? (form.id ? `Edit template: ${form.name || 'Untitled'}` : 'New certificate template') : 'Certificate templates'}
      subtitle={form
        ? 'Event name and dates are filled in automatically when certificates are generated.'
        : 'Reusable certificate designs. Pick one per event on its Certificates page.'}
      action={!form && <button type="button" className="admin-btn admin-btn--primary" onClick={() => setForm({ ...EMPTY })}><Plus size={16} /> New template</button>}
    >
      {error && <div className="evc-alert evc-alert--error" style={{ marginBottom: 16 }} role="alert">{error}</div>}

      {form ? (
        <>
          <div className="admin-split">
            <div className="admin-stack">
              <section className="admin-card">
                <div className="admin-card__header"><h2 className="admin-card__title">Details</h2></div>
                <div className="admin-card__body">
                  <div className="evf-grid evf-grid--2">
                    {[
                      ['name', 'Template name'], ['organizationName', 'Organization / academy name'],
                      ['signatoryName', 'Signatory name'], ['signatoryTitle', 'Signatory title'],
                      ['address', 'Address'], ['headingText', 'Certificate heading']
                    ].map(([k, label]) => (
                      <div className="admin-form-group" key={k}>
                        <label className="admin-label" htmlFor={`ct-${k}`}>{label}{k === 'name' && <span className="evf-req"> *</span>}</label>
                        <input id={`ct-${k}`} className="admin-input" value={form[k] || ''} onChange={(e) => set(k, e.target.value)} />
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="admin-card">
                <div className="admin-card__header"><h2 className="admin-card__title">Text</h2></div>
                <div className="admin-card__body evf-fields">
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="ct-body">Body text</label>
                    <textarea id="ct-body" className="admin-textarea" rows={4} value={form.bodyText} onChange={(e) => set('bodyText', e.target.value)} />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="ct-qual">Qualifications</label>
                    <textarea id="ct-qual" className="admin-textarea" rows={2} maxLength={200} value={form.qualifications || ''} onChange={(e) => set('qualifications', e.target.value)} />
                    <span className="admin-hint">Optional, shown below the seal.</span>
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label" htmlFor="ct-mode">Render mode</label>
                    <select id="ct-mode" className="admin-select" value={form.renderMode || 'classic'} onChange={(e) => set('renderMode', e.target.value)}>
                      <option value="classic">Classic: generate the layout from these fields</option>
                      <option value="overlay">Overlay: stamp onto an uploaded blank design</option>
                    </select>
                  </div>
                  {isOverlay && (
                    <div className="evc-alert evc-alert--info">
                      Upload a <strong>blank</strong> version of your certificate as the <strong>Background</strong> (PNG/JPG, A4 portrait):
                      frame, logos, headings, the “Mr./Ms.” line and signature, but <strong>no participant name, programme name or dates</strong>.
                      Those are stamped on per event: participant name, the body lines below, a QR code and the certificate number.
                      Positions are in PDF points (blank = default); generate one test and adjust.
                    </div>
                  )}
                  {isOverlay && (
                    <div className="admin-form-group">
                      <span className="admin-label">Body lines (overlay)</span>
                      <span className="admin-hint" style={{ marginTop: -2 }}>Stacked and centred; the 2nd line prints in gold.</span>
                      {[
                        ['body.pre', 'has successfully completed the'],
                        ['body.title', '“{{event_name}}”'],
                        ['body.mid', 'course at {{organization_name}},'],
                        ['body.post', '{{event_date_text}}.']
                      ].map(([path, ph]) => (
                        <input
                          key={path} className="admin-input"
                          placeholder={ph}
                          aria-label={`Body line ${path.split('.')[1]}`}
                          value={getPath(form.overlayConfig, path) ?? ''}
                          onChange={(e) => set('overlayConfig', setPath(form.overlayConfig, path, e.target.value || ''))}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </section>

              <section className="admin-card">
                <div className="admin-card__header"><h2 className="admin-card__title">Images</h2></div>
                <div className="admin-card__body">
                  <div className="ct-assets">
                    {[['logoUrl', 'Logo'], ['signatureUrl', 'Signature'], ['sealUrl', 'Seal'], ['backgroundUrl', isOverlay ? 'Background (blank design, PDF or PNG)' : 'Background']].map(([k, label]) => {
                      const isBg = k === 'backgroundUrl' && isOverlay;
                      const inputId = `ct-file-${k}`;
                      return (
                        <div key={k} className="ct-asset">
                          <div className="ct-asset__preview">
                            {form[k] && !/\.pdf($|\?)/i.test(form[k])
                              ? <img src={form[k]} alt={label} />
                              : <span>{form[k] ? `PDF: ${form[k].split('/').pop()}` : 'None'}</span>}
                          </div>
                          <div className="ct-asset__meta">
                            <span className="admin-label">{label}</span>
                            <label htmlFor={inputId} className="admin-btn admin-btn--sm"><Upload size={14} /> {form[k] ? 'Replace' : 'Upload'}</label>
                            <input id={inputId} type="file" hidden accept={isBg ? 'image/*,application/pdf' : 'image/*'} onChange={(e) => uploadAsset(k, e.target.files?.[0])} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {isOverlay && (
                <section className="admin-card">
                  <div className="admin-card__header">
                    <div>
                      <h2 className="admin-card__title">Overlay positions</h2>
                      <div className="admin-card__sub">PDF points from the top left. Leave blank to use the default shown.</div>
                    </div>
                  </div>
                  <div className="admin-card__body evf-fields">
                    <div className="ct-num-grid">
                      {OVERLAY_FIELDS.map(([path, label, def]) => (
                        <div className="admin-form-group" key={path}>
                          <label className="admin-label" htmlFor={`ct-${path}`}>{label}</label>
                          <input
                            id={`ct-${path}`} className="admin-input" type="number" step="any"
                            placeholder={String(def)}
                            value={getPath(form.overlayConfig, path) ?? ''}
                            onChange={(e) => set('overlayConfig', setPath(form.overlayConfig, path, e.target.value === '' ? '' : Number(e.target.value)))}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="admin-form-group">
                      <span className="admin-label">Erase box</span>
                      <span className="admin-hint">Only if the uploaded design still has old body text baked in: cover it with a box in the paper colour. Leave blank for a truly blank design.</span>
                      <div className="ct-num-grid">
                        {ERASE_FIELDS.map(([path, label]) => (
                          <div className="admin-form-group" key={path}>
                            <label className="admin-label" htmlFor={`ct-${path}`}>{label}</label>
                            <input
                              id={`ct-${path}`} className="admin-input" type="number" step="any"
                              value={getPath(form.overlayConfig, path) ?? ''}
                              onChange={(e) => set('overlayConfig', setPath(form.overlayConfig, path, e.target.value === '' ? '' : Number(e.target.value)))}
                            />
                          </div>
                        ))}
                        <div className="admin-form-group">
                          <label className="admin-label" htmlFor="ct-erase-color">Erase colour</label>
                          <input
                            id="ct-erase-color" className="admin-input" placeholder="#FBFCFB"
                            value={getPath(form.overlayConfig, 'erase.color') ?? ''}
                            onChange={(e) => set('overlayConfig', setPath(form.overlayConfig, 'erase.color', e.target.value || ''))}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              )}
            </div>

            <aside className="admin-stack evf-side">
              <section className="admin-card">
                <div className="admin-card__header"><h2 className="admin-card__title">Availability</h2></div>
                <div className="admin-card__body">
                  <label className="evf-check" htmlFor="ct-active">
                    <input id="ct-active" type="checkbox" checked={!!form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
                    <span>Active: can be chosen for events</span>
                  </label>
                </div>
              </section>
              <section className="admin-card">
                <div className="admin-card__header">
                  <div>
                    <h2 className="admin-card__title">Placeholders</h2>
                    <div className="admin-card__sub">Click one to copy it, then paste it into the text.</div>
                  </div>
                </div>
                <div className="admin-card__body ct-placeholders">
                  {PLACEHOLDERS.map((p) => (
                    <button type="button" key={p} className="evc-code ct-ph" onClick={() => copyPlaceholder(p)} title="Copy">{p}</button>
                  ))}
                </div>
              </section>
            </aside>
          </div>

          <div className="admin-savebar">
            <span className="admin-savebar__note">{form.id ? 'Editing an existing template' : 'New template'}</span>
            <button type="button" className="admin-btn" onClick={() => setForm(null)}>Cancel</button>
            <button type="button" className="admin-btn admin-btn--primary" onClick={save} disabled={saving}>
              <Save size={15} /> {saving ? 'Saving…' : 'Save template'}
            </button>
          </div>
        </>
      ) : templates.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificate templates yet"
          description="Create a template to enable certificate generation for your events."
          action={<button type="button" className="admin-btn admin-btn--primary" onClick={() => setForm({ ...EMPTY })}><Plus size={16} /> New template</button>}
        />
      ) : (
        <section className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--actions admin-table--cards evt-table">
              <thead><tr><th>Template</th><th>Organization</th><th>Mode</th><th>Status</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
              <tbody>
                {templates.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div className="evl-event" style={{ minWidth: 0 }}>
                        <span className="admin-stat-card__icon" style={{ background: '#FBF3E6', color: '#B0752D', width: 34, height: 34 }} aria-hidden="true"><FileText size={16} /></span>
                        <div>
                          <div className="evr-person">{t.name}</div>
                          {t.headingText && <div className="cell-sub">{t.headingText}</div>}
                        </div>
                      </div>
                    </td>
                    <td data-label="Organization" className="cell-muted">{t.organizationName || '—'}</td>
                    <td data-label="Mode"><span className="admin-chip">{t.renderMode === 'overlay' ? 'Overlay' : 'Classic'}</span></td>
                    <td data-label="Status"><StatusBadge status={t.isActive ? 'published' : 'draft'} /></td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" className="admin-btn admin-btn--sm" onClick={() => setForm(t)} aria-label={`Edit ${t.name}`}>
                          <Pencil size={14} /> Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </AdminLayout>
  );
}
