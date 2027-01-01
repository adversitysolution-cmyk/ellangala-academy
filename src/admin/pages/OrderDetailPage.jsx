import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import StatusBadge from '../components/StatusBadge';
import { orderService } from '../services/orderService';
import EmptyState from '../components/EmptyState';
import { Save, ShoppingBag, CheckCircle2 } from 'lucide-react';
import '../styles/pages/content-shop.css';

function formatDate(dateStr) {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch {
    return dateStr;
  }
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('New');
  const [savedStatus, setSavedStatus] = useState('New');
  const [internalNotes, setInternalNotes] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    orderService.getOrderById(id).then((item) => {
      if (item) {
        setOrder(item);
        setStatus(item.status || 'New');
        setSavedStatus(item.status || 'New');
        setInternalNotes(item.internalNotes || '');
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <AdminLayout title="Order">
        <div className="admin-card admin-empty"><p className="admin-empty__text">Loading order…</p></div>
      </AdminLayout>
    );
  }

  if (!order) {
    return (
      <AdminLayout title="Order">
        <EmptyState
          icon={ShoppingBag}
          title="Order not found"
          description="Check the order ID, or go back to the list."
          action={<Link to="/admin/orders" className="admin-btn">Back to orders</Link>}
        />
      </AdminLayout>
    );
  }

  const handleSave = async () => {
    setSaving(true);
    try {
      await orderService.updateOrderStatus(order.id, status, internalNotes);
      setSavedStatus(status);
      setToastMessage('Order updated.');
      setTimeout(() => setToastMessage(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const items = order.items || [];
  const subtotal = items.reduce((sum, item) => sum + (Number(item.price) || 0) * (item.quantity || 1), 0);

  return (
    <AdminLayout
      title={`Order ${order.id}`}
      subtitle={`Placed ${formatDate(order.createdAt)}`}
      action={<StatusBadge status={savedStatus} />}
    >
      {toastMessage && (
        <div className="cs-toast" role="status">
          <CheckCircle2 size={17} />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="admin-split">
        <div className="cs-stack cs-stack--lg">
          <div className="admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Items</h2>
              <StatusBadge status={order.paymentStatus || 'Paid'} />
            </div>
            <div className="admin-card__body">
              {items.length > 0 ? (
                <table className="cs-lines">
                  <thead>
                    <tr><th>Book</th><th className="r">Qty</th><th className="r">Amount</th></tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="cs-strong">{item.title || item.name || 'Book'}</td>
                        <td className="r">{item.quantity || 1}</td>
                        <td className="r">₹{(Number(item.price) || 0) * (item.quantity || 1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="cs-muted" style={{ margin: 0 }}>Standard book package (1 copy)</p>
              )}
              <div className="cs-totals">
                {items.length > 0 && <div><span className="cs-muted">Subtotal</span><span className="cs-num">₹{subtotal}</span></div>}
                {order.discount > 0 && (
                  <div>
                    <span className="cs-muted">Discount{order.couponCode ? <> · <span className="cs-code" style={{ height: 20 }}>{order.couponCode}</span></> : ''}</span>
                    <span className="cs-num" style={{ color: 'var(--admin-green)' }}>−₹{order.discount}</span>
                  </div>
                )}
                <div className="is-total"><span>Total</span><span className="cs-num">₹{order.totalAmount}</span></div>
              </div>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card__header"><h2 className="admin-card__title">Customer</h2></div>
            <div className="admin-card__body">
              <dl className="cs-dl">
                <dt>Name</dt><dd className="cs-strong">{order.customerName}</dd>
                <dt>Phone</dt><dd>{order.phone ? <a href={`tel:${order.phone}`} style={{ color: 'var(--admin-blue)', textDecoration: 'none' }}>{order.phone}</a> : '—'}</dd>
                <dt>Email</dt><dd>{order.email ? <a href={`mailto:${order.email}`} style={{ color: 'var(--admin-blue)', textDecoration: 'none' }}>{order.email}</a> : '—'}</dd>
                <dt>Deliver to</dt><dd style={{ whiteSpace: 'pre-line' }}>{order.address || order.city || '—'}</dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-card__header"><h2 className="admin-card__title">Fulfilment</h2></div>
          <div className="admin-card__body cs-stack">
            <div className="admin-form-group">
              <label className="admin-label" htmlFor="o-status">Status</label>
              <select id="o-status" value={status} onChange={(e) => setStatus(e.target.value)} className="admin-select">
                <option value="New">New</option>
                <option value="Processing">Processing</option>
                <option value="Shipped">Shipped</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <div className="admin-form-group">
              <label className="admin-label" htmlFor="o-notes">Internal notes</label>
              <textarea
                id="o-notes"
                rows={5}
                placeholder="Courier, tracking number, delivery notes…"
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                className="admin-textarea"
              />
              <span className="admin-hint">Only visible to admins.</span>
            </div>
            <button type="button" className="admin-btn admin-btn--primary" onClick={handleSave} disabled={saving} style={{ width: '100%' }}>
              <Save size={15} /> {saving ? 'Saving…' : 'Save order'}
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
