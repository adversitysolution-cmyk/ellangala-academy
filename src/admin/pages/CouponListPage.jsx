import React, { useState, useEffect } from 'react';
import AdminLayout from '../components/AdminLayout';
import StatCard from '../components/StatCard';
import ActionMenu from '../components/ActionMenu';
import { couponService } from '../services/couponService';
import EmptyState from '../components/EmptyState';
import { Plus, TicketPercent, CheckCircle, TrendingUp, Pencil, Trash2, PauseCircle } from 'lucide-react';
import '../styles/pages/content-shop.css';

// Active / inactive pill (StatusBadge has no on/off state).
function ActiveBadge({ active }) {
  return (
    <span className={`status-badge ${active ? 'status-published' : 'status-draft'}`}>
      <span className="status-badge__dot" />
      <span>{active ? 'Active' : 'Inactive'}</span>
    </span>
  );
}

const BLANK = {
  code: '', type: 'percent', value: '', minSubtotal: '', maxDiscount: '',
  usageLimit: '', expiresAt: '', active: true, description: ''
};

export default function CouponListPage() {
  const [coupons, setCoupons] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null); // coupon being edited, or null for new
  const [form, setForm] = useState(BLANK);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const load = () => couponService.getCoupons().then(setCoupons).catch(() => {});
  useEffect(() => { load(); }, []);

  const activeCount = coupons.filter(c => c.active).length;
  const totalRedemptions = coupons.reduce((sum, c) => sum + (c.usedCount || 0), 0);

  const openNew = () => { setEditing(null); setForm(BLANK); setFormError(''); setFormOpen(true); };
  const openEdit = (c) => {
    setEditing(c);
    setForm({
      code: c.code, type: c.type, value: String(c.value),
      minSubtotal: c.minSubtotal ? String(c.minSubtotal) : '',
      maxDiscount: c.maxDiscount ? String(c.maxDiscount) : '',
      usageLimit: c.usageLimit ? String(c.usageLimit) : '',
      expiresAt: c.expiresAt || '', active: c.active, description: c.description || ''
    });
    setFormError('');
    setFormOpen(true);
  };

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const payload = {
      code: form.code,
      type: form.type,
      value: Number(form.value),
      minSubtotal: Number(form.minSubtotal) || 0,
      maxDiscount: Number(form.maxDiscount) || 0,
      usageLimit: Number(form.usageLimit) || 0,
      expiresAt: form.expiresAt || null,
      active: form.active,
      description: form.description
    };
    try {
      if (editing) await couponService.updateCoupon(editing.id, payload);
      else await couponService.createCoupon(payload);
      setFormOpen(false);
      load();
    } catch (err) {
      setFormError(err.message || 'Could not save coupon.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c) => {
    await couponService.updateCoupon(c.id, { ...c, active: !c.active });
    load();
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    await couponService.deleteCoupon(deleteId);
    setDeleteId(null);
    load();
  };

  const discountLabel = (c) => (c.type === 'fixed' ? `₹${c.value} off` : `${c.value}% off`);

  const today = new Date().toISOString().slice(0, 10);
  const isExpired = (c) => Boolean(c.expiresAt) && c.expiresAt < today;
  const deleting = coupons.find((c) => c.id === deleteId);

  return (
    <AdminLayout
      title="Coupons"
      subtitle="Discount codes for the book shop checkout."
      action={
        <button type="button" className="admin-btn admin-btn--primary" onClick={openNew}>
          <Plus size={16} /> New coupon
        </button>
      }
    >
      <div className="admin-stats-grid">
        <StatCard title="All coupons" value={coupons.length} icon={TicketPercent} color="#B0752D" bgColor="#FBF3E6" />
        <StatCard title="Active" value={activeCount} icon={CheckCircle} color="#067647" bgColor="#ECFDF3" />
        <StatCard title="Times redeemed" value={totalRedemptions} icon={TrendingUp} color="#5925DC" bgColor="#F4F3FF" />
      </div>

      <div className="admin-card">
        {coupons.length === 0 ? (
          <EmptyState
            bare
            icon={TicketPercent}
            title="No coupons yet"
            description="Use “New coupon” to create a code such as WELCOME10 for a checkout discount."
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--actions admin-table--cards cs-cards">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount</th>
                  <th>Min. cart</th>
                  <th>Used</th>
                  <th>Expires</th>
                  <th>Status</th>
                  <th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className="cs-code">{c.code}</span>
                      {c.description && <div className="cell-sub admin-clamp-1">{c.description}</div>}
                    </td>
                    <td data-label="Discount" className="cell-nowrap">
                      <span className="cs-strong">{discountLabel(c)}</span>
                      {c.type === 'percent' && c.maxDiscount > 0 && <span className="cs-muted"> · max ₹{c.maxDiscount}</span>}
                    </td>
                    <td data-label="Min. cart" className="cs-num">{c.minSubtotal > 0 ? `₹${c.minSubtotal}` : <span className="cs-muted">None</span>}</td>
                    <td data-label="Used" className="cs-num">{c.usedCount || 0}{c.usageLimit > 0 ? <span className="cs-muted"> / {c.usageLimit}</span> : ''}</td>
                    <td data-label="Expires" className="cell-nowrap">
                      {c.expiresAt ? (isExpired(c) ? <span className="cs-stock-out">Expired {c.expiresAt}</span> : c.expiresAt) : <span className="cs-muted">Never</span>}
                    </td>
                    <td data-label="Status"><ActiveBadge active={c.active} /></td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" className="admin-action-btn admin-action-btn--gold" onClick={() => openEdit(c)} aria-label={`Edit ${c.code}`} title="Edit">
                          <Pencil size={16} />
                        </button>
                        <ActionMenu
                          label={`More actions for ${c.code}`}
                          items={[
                            { label: c.active ? 'Deactivate' : 'Activate', icon: c.active ? PauseCircle : CheckCircle, onClick: () => toggleActive(c) },
                            { divider: true },
                            { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleteId(c.id) }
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
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="coupon-form-title" onClick={() => setFormOpen(false)}>
          <form className="admin-modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()} onSubmit={submit}>
            <div className="admin-modal__head">
              <h2 id="coupon-form-title" className="cs-modal-title">{editing ? `Edit ${editing.code}` : 'New coupon'}</h2>
            </div>
            <div className="admin-modal__body cs-stack">
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="c-code">Code</label>
                <input id="c-code" className="admin-input cs-mono" required value={form.code}
                  onChange={(e) => set('code', e.target.value.toUpperCase())}
                  placeholder="WELCOME10" style={{ textTransform: 'uppercase' }} />
              </div>

              <div className="cs-row">
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="c-type">Type</label>
                  <select id="c-type" className="admin-select" value={form.type} onChange={(e) => set('type', e.target.value)}>
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed amount (₹)</option>
                  </select>
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="c-value">{form.type === 'fixed' ? 'Amount (₹)' : 'Percent (%)'}</label>
                  <input id="c-value" className="admin-input" required type="number" min="1" value={form.value}
                    onChange={(e) => set('value', e.target.value)} placeholder={form.type === 'fixed' ? '100' : '10'} />
                </div>
              </div>

              <div className="cs-row">
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="c-min">Min. cart (₹)</label>
                  <input id="c-min" className="admin-input" type="number" min="0" value={form.minSubtotal}
                    onChange={(e) => set('minSubtotal', e.target.value)} placeholder="No minimum" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="c-max">Max discount (₹)</label>
                  <input id="c-max" className="admin-input" type="number" min="0" value={form.maxDiscount}
                    onChange={(e) => set('maxDiscount', e.target.value)} placeholder={form.type === 'fixed' ? 'Not used for fixed' : 'No cap'} disabled={form.type === 'fixed'} />
                </div>
              </div>

              <div className="cs-row">
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="c-limit">Usage limit</label>
                  <input id="c-limit" className="admin-input" type="number" min="0" value={form.usageLimit}
                    onChange={(e) => set('usageLimit', e.target.value)} placeholder="Unlimited" />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label" htmlFor="c-exp">Expires on</label>
                  <input id="c-exp" className="admin-input" type="date" value={form.expiresAt}
                    onChange={(e) => set('expiresAt', e.target.value)} />
                </div>
              </div>

              <div className="admin-form-group">
                <label className="admin-label" htmlFor="c-desc">Internal note</label>
                <input id="c-desc" className="admin-input" value={form.description}
                  onChange={(e) => set('description', e.target.value)} placeholder="e.g. Festive season offer" />
              </div>

              <label className="cs-check" htmlFor="c-active">
                <input id="c-active" type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} />
                <span><strong>Active</strong><span>Customers can use this code at checkout.</span></span>
              </label>

              {formError && <p className="cs-error" style={{ margin: 0 }}>{formError}</p>}
            </div>
            <div className="admin-modal__foot">
              <button type="button" className="admin-btn" onClick={() => setFormOpen(false)}>Cancel</button>
              <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Create coupon'}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteId && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-coupon-title" onClick={() => setDeleteId(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal__head"><h2 id="delete-coupon-title" className="cs-modal-title">Delete this coupon?</h2></div>
            <div className="admin-modal__body">
              <p className="cs-modal-text">
                Customers will no longer be able to use {deleting ? <span className="cs-code">{deleting.code}</span> : 'this code'}. This can’t be undone.
              </p>
            </div>
            <div className="admin-modal__foot">
              <button type="button" className="admin-btn" onClick={() => setDeleteId(null)}>Cancel</button>
              <button type="button" className="admin-btn admin-btn--danger" onClick={confirmDelete}><Trash2 size={15} /> Delete coupon</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
