import React, { useState, useEffect } from 'react';
import AdminLayout from '../components/AdminLayout';
import StatCard from '../components/StatCard';
import ActionMenu from '../components/ActionMenu';
import { qrLinkService } from '../services/qrLinkService';
import { Plus, QrCode, CheckCircle, MousePointerClick, Edit, Trash2, AlertTriangle, Copy, Download } from 'lucide-react';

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

  return (
    <AdminLayout
      title="QR Links"
      subtitle="Generate a permanent QR code once — change where it points to anytime without reprinting it."
      action={
        <button className="btn-primary-gold" onClick={openNew}>
          <Plus size={18} />
          <span>Add QR Link</span>
        </button>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
          <StatCard title="Total QR Links" value={links.length} icon={QrCode} color="#CA8A38" bgColor="#FFF7E8" />
          <StatCard title="Active" value={activeCount} icon={CheckCircle} color="#059669" bgColor="#ECFDF5" />
          <StatCard title="Total Scans" value={totalScans} icon={MousePointerClick} color="#8B5CF6" bgColor="#F3E8FF" />
        </div>

        <div className="admin-card">
          <div className="admin-card__header">
            <h3 className="admin-card__title">Dynamic QR Codes</h3>
            <span style={{ fontSize: '12px', fontWeight: '800', backgroundColor: '#FFF7E8', color: '#CA8A38', padding: '4px 12px', borderRadius: '12px' }}>
              {links.length} Links
            </span>
          </div>
          <div className="admin-card__body">
            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>QR</th>
                    <th>Label</th>
                    <th>Destination</th>
                    <th>Scans</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {links.length === 0 ? (
                    <tr><td colSpan="6" style={{ padding: '40px 20px', textAlign: 'center', color: '#667085' }}>No QR links yet. Click “Add QR Link” to create one.</td></tr>
                  ) : (
                    links.map((l) => (
                      <tr key={l.id}>
                        <td>
                          <img src={l.qrDataUrl} alt={`QR code for ${l.label}`} width={48} height={48} style={{ borderRadius: '6px', border: '1px solid #EAECF0' }} />
                        </td>
                        <td>
                          <div style={{ fontWeight: '700', color: '#0A2347', fontSize: '14px' }}>{l.label}</div>
                          <div style={{ fontSize: '12px', color: '#667085', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {l.redirectUrl.replace(/^https?:\/\//, '')}
                            <button
                              type="button"
                              onClick={() => copyLink(l)}
                              title="Copy permanent QR link"
                              style={{ border: 'none', background: 'none', cursor: 'pointer', color: copiedId === l.id ? '#059669' : '#98A2B3', padding: 0, display: 'flex' }}
                            >
                              <Copy size={13} />
                            </button>
                            {copiedId === l.id && <span style={{ color: '#059669', fontSize: '11px' }}>Copied</span>}
                          </div>
                        </td>
                        <td style={{ maxWidth: '280px' }}>
                          <a href={l.targetUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#0A2347', fontSize: '13px', wordBreak: 'break-all' }}>
                            {l.targetUrl}
                          </a>
                        </td>
                        <td>{l.clickCount}</td>
                        <td>
                          <span style={{
                            fontSize: '12px', fontWeight: '700', padding: '3px 10px', borderRadius: '10px',
                            backgroundColor: l.active ? '#ECFDF5' : '#FEF2F2',
                            color: l.active ? '#059669' : '#DC2626'
                          }}>
                            {l.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <ActionMenu
                            items={[
                              { label: 'Edit destination', icon: Edit, onClick: () => openEdit(l) },
                              { label: 'Download QR', icon: Download, onClick: () => downloadQr(l) },
                              { label: l.active ? 'Deactivate' : 'Activate', icon: CheckCircle, onClick: () => toggleActive(l) },
                              { divider: true },
                              { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleteId(l.id) }
                            ]}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {formOpen && (
        <div onClick={() => setFormOpen(false)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(8,35,73,0.6)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', padding: '28px', maxWidth: '520px', width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 40px rgba(0,0,0,0.15)' }}>
            <h3 style={{ fontSize: '20px', fontWeight: '800', margin: '0 0 8px', color: '#0A2347' }}>
              {editing ? `Edit ${editing.label}` : 'New QR Link'}
            </h3>
            {!editing && (
              <p style={{ fontSize: '13px', color: '#667085', margin: '0 0 20px', lineHeight: '1.5' }}>
                The QR code is generated once and never changes. You can update where it points to anytime below.
              </p>
            )}
            <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label className="admin-label">Label *</label>
                <input className="admin-input" required value={form.label}
                  onChange={(e) => set('label', e.target.value)}
                  placeholder="WhatsApp community banner" />
              </div>

              {!editing && (
                <div>
                  <label className="admin-label">Permanent slug (optional)</label>
                  <input className="admin-input" value={form.slug}
                    onChange={(e) => set('slug', e.target.value)}
                    placeholder="auto-generated from label if left blank" />
                  <p style={{ fontSize: '12px', color: '#98A2B3', margin: '6px 0 0' }}>
                    This becomes part of the printed QR's URL (ellangala.com/q/your-slug) and can't be changed later — the destination below can.
                  </p>
                </div>
              )}

              <div>
                <label className="admin-label">Destination link *</label>
                <input className="admin-input" required type="url" value={form.targetUrl}
                  onChange={(e) => set('targetUrl', e.target.value)}
                  placeholder="https://chat.whatsapp.com/..." />
              </div>

              {editing && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} />
                  <span>Active (scanning the QR redirects visitors)</span>
                </label>
              )}

              {formError && <p style={{ color: '#DC2626', fontSize: '13px', margin: 0 }}>{formError}</p>}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '4px' }}>
                <button type="button" className="btn-secondary-outline" onClick={() => setFormOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary-gold" disabled={saving}>
                  <span>{saving ? 'Saving…' : editing ? 'Save Changes' : 'Create QR Link'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteId && (
        <div onClick={() => setDeleteId(null)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(8,35,73,0.6)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', padding: '30px', maxWidth: '440px', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', color: '#DC2626', marginBottom: '16px' }}>
              <AlertTriangle size={28} />
              <h3 style={{ fontSize: '20px', fontWeight: '800', margin: 0, color: '#0A2347' }}>Delete QR Link?</h3>
            </div>
            <p style={{ fontSize: '14px', color: '#667085', lineHeight: '1.6', marginBottom: '24px' }}>
              Any printed QR code using this link will stop working. This cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button type="button" className="btn-secondary-outline" onClick={() => setDeleteId(null)}>Cancel</button>
              <button type="button" onClick={confirmDelete} style={{ backgroundColor: '#DC2626', color: '#FFFFFF', border: 'none', padding: '10px 20px', borderRadius: '8px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
