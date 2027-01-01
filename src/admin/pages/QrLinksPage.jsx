import React, { useState, useEffect } from 'react';
import AdminLayout from '../components/AdminLayout';
import StatCard from '../components/StatCard';
import ActionMenu from '../components/ActionMenu';
import { qrLinkService } from '../services/qrLinkService';
import EmptyState from '../components/EmptyState';
import { Plus, QrCode, CheckCircle, MousePointerClick, Pencil, Trash2, Copy, Download, Check, PauseCircle } from 'lucide-react';
import '../styles/pages/content-shop.css';

const BLANK = { label: '', slug: '', targetUrl: '', active: true };

export default function QrLinksPage() {
  const [links, setLinks] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null); // link being edited, or null for new
  const [form, setForm] = useState(BLANK);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const load = () => qrLinkService.getLinks().then(setLinks).catch(() => {});
  useEffect(() => { load(); }, []);

  const activeCount = links.filter(l => l.active).length;
  const totalScans = links.reduce((sum, l) => sum + (l.clickCount || 0), 0);

  const openNew = () => { setEditing(null); setForm(BLANK); setFormError(''); setFormOpen(true); };
  const openEdit = (l) => {
    setEditing(l);
    setForm({ label: l.label, slug: l.slug, targetUrl: l.targetUrl, active: l.active });
    setFormError('');
    setFormOpen(true);
  };

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await qrLinkService.updateLink(editing.id, { label: form.label, targetUrl: form.targetUrl, active: form.active });
      } else {
        await qrLinkService.createLink({ label: form.label, slug: form.slug, targetUrl: form.targetUrl });
      }
      setFormOpen(false);
      load();
    } catch (err) {
      setFormError(err.message || 'Could not save QR link.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (l) => {
    await qrLinkService.updateLink(l.id, { label: l.label, targetUrl: l.targetUrl, active: !l.active });
    load();
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    await qrLinkService.deleteLink(deleteId);
    setDeleteId(null);
    load();
  };

  const copyLink = async (l) => {
    try {
      await navigator.clipboard.writeText(l.redirectUrl);
      setCopiedId(l.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch { /* clipboard unavailable — not critical */ }
  };

  const downloadQr = (l) => {
    const a = document.createElement('a');
    a.href = l.qrDataUrl;
    a.download = `qr-${l.slug}.png`;
    a.click();
  };

  const deleting = links.find((l) => l.id === deleteId);

  return (
    <AdminLayout
      title="QR links"
      subtitle="Print a QR code once, then change where it points at any time."
      action={
        <button type="button" className="admin-btn admin-btn--primary" onClick={openNew}>
          <Plus size={16} /> New QR link
        </button>
      }
    >
      <div className="admin-stats-grid">
        <StatCard title="All QR links" value={links.length} icon={QrCode} color="#B0752D" bgColor="#FBF3E6" />
        <StatCard title="Active" value={activeCount} icon={CheckCircle} color="#067647" bgColor="#ECFDF3" />
        <StatCard title="Total scans" value={totalScans} icon={MousePointerClick} color="#5925DC" bgColor="#F4F3FF" />
      </div>

      <div className="admin-card">
        {links.length === 0 ? (
          <EmptyState
            bare
            icon={QrCode}
            title="No QR links yet"
            description="Use “New QR link” to make one for a poster, banner or book, and point it anywhere."
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--actions admin-table--cards cs-cards">
              <thead>
                <tr>
                  <th>QR link</th>
                  <th>Points to</th>
                  <th className="cell-num">Scans</th>
                  <th>Status</th>
                  <th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {links.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div className="cs-item">
                        <img className="cs-qr-img" src={l.qrDataUrl} alt={`QR code for ${l.label}`} width={56} height={56} />
                        <div className="cs-item__text">
                          <div className="cell-title admin-clamp-1">{l.label}</div>
                          <div className="cell-sub cs-mono admin-clamp-1">{(l.redirectUrl || '').replace(/^https?:\/\//, '')}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="Points to" style={{ maxWidth: 320 }}>
                      <a href={l.targetUrl} target="_blank" rel="noopener noreferrer" className="admin-clamp-1" style={{ wordBreak: 'break-all', color: 'var(--admin-blue)', textDecoration: 'none', fontSize: 13 }}>
                        {l.targetUrl}
                      </a>
                    </td>
                    <td data-label="Scans" className="cell-num">{l.clickCount || 0}</td>
                    <td data-label="Status">
                      <span className={`status-badge ${l.active ? 'status-published' : 'status-draft'}`}>
                        <span className="status-badge__dot" />
                        <span>{l.active ? 'Active' : 'Inactive'}</span>
                      </span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" className="admin-action-btn admin-action-btn--primary" onClick={() => copyLink(l)}
                          aria-label={copiedId === l.id ? 'Link copied' : `Copy link for ${l.label}`} title={copiedId === l.id ? 'Copied' : 'Copy QR link'}>
                          {copiedId === l.id ? <Check size={16} /> : <Copy size={16} />}
                        </button>
                        <button type="button" className="admin-action-btn" onClick={() => downloadQr(l)} aria-label={`Download QR for ${l.label}`} title="Download QR image">
                          <Download size={16} />
                        </button>
                        <button type="button" className="admin-action-btn admin-action-btn--gold" onClick={() => openEdit(l)} aria-label={`Edit ${l.label}`} title="Edit destination">
                          <Pencil size={16} />
                        </button>
                        <ActionMenu
                          label={`More actions for ${l.label}`}
                          items={[
                            { label: l.active ? 'Deactivate' : 'Activate', icon: l.active ? PauseCircle : CheckCircle, onClick: () => toggleActive(l) },
                            { divider: true },
                            { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleteId(l.id) }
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
      </div>

      {formOpen && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="qr-form-title" onClick={() => setFormOpen(false)}>
          <form className="admin-modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()} onSubmit={submit}>
            <div className="admin-modal__head">
              <h2 id="qr-form-title" className="cs-modal-title">{editing ? `Edit ${editing.label}` : 'New QR link'}</h2>
              {!editing && <p className="cs-modal-text" style={{ marginTop: 6, fontSize: 13.5 }}>The QR code never changes; you can change where it points later.</p>}
            </div>
            <div className="admin-modal__body cs-stack">
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="q-label">Label</label>
                <input id="q-label" className="admin-input" required value={form.label}
                  onChange={(e) => set('label', e.target.value)} placeholder="e.g. WhatsApp community banner" />
              </div>

              {!editing && (
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="q-slug">Permanent short name <span className="cs-muted" style={{ fontWeight: 400 }}>(optional)</span></label>
                  <div className="cs-prefix">
                    <span className="cs-prefix__text">ellangala.com/q/</span>
                    <input id="q-slug" className="admin-input" value={form.slug}
                      onChange={(e) => set('slug', e.target.value)} placeholder="made from the label if blank" />
                  </div>
                  <span className="admin-hint">Printed inside the QR code, so it can’t be changed later.</span>
                </div>
              )}

              <div className="admin-form-group">
                <label className="admin-label" htmlFor="q-target">Destination</label>
                <input id="q-target" className="admin-input" required type="url" value={form.targetUrl}
                  onChange={(e) => set('targetUrl', e.target.value)} placeholder="https://chat.whatsapp.com/..." />
              </div>

              {editing && (
                <label className="cs-check" htmlFor="q-active">
                  <input id="q-active" type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} />
                  <span><strong>Active</strong><span>Scanning the code takes visitors to the destination.</span></span>
                </label>
              )}

              {formError && <p className="cs-error" style={{ margin: 0 }}>{formError}</p>}
            </div>
            <div className="admin-modal__foot">
              <button type="button" className="admin-btn" onClick={() => setFormOpen(false)}>Cancel</button>
              <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Create QR link'}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteId && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-qr-title" onClick={() => setDeleteId(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal__head"><h2 id="delete-qr-title" className="cs-modal-title">Delete this QR link?</h2></div>
            <div className="admin-modal__body">
              <p className="cs-modal-text">
                Every printed copy of {deleting ? <strong>{deleting.label}</strong> : 'this QR code'} will stop working. This can’t be undone.
              </p>
            </div>
            <div className="admin-modal__foot">
              <button type="button" className="admin-btn" onClick={() => setDeleteId(null)}>Cancel</button>
              <button type="button" className="admin-btn admin-btn--danger" onClick={confirmDelete}><Trash2 size={15} /> Delete QR link</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
