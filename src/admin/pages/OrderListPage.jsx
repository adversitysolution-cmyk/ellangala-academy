import React, { useState, useEffect } from 'react';
import AdminLayout from '../components/AdminLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import ActionMenu from '../components/ActionMenu';
import { orderService } from '../services/orderService';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import { ShoppingBag, Clock, CheckCircle, Search, Eye, Truck, PackageCheck, XCircle, IndianRupee } from 'lucide-react';
import '../styles/pages/content-shop.css';

function formatDate(dateStr) {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

export default function OrderListPage() {
  const [orders, setOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [tabFilter, setTabFilter] = useState('All');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setOrders(await orderService.getOrders());
  };

  const handleStatusChange = async (orderId, newStatus) => {
    await orderService.updateOrderStatus(orderId, newStatus);
    loadData();
  };

  const filtered = orders.filter((o) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      (o.id || '').toLowerCase().includes(q) ||
      (o.customerName || '').toLowerCase().includes(q) ||
      (o.phone || '').toLowerCase().includes(q);

    const matchesTab =
      tabFilter === 'All' || (o.status || '').toLowerCase() === tabFilter.toLowerCase();

    return matchesSearch && matchesTab;
  });

  const countOf = (status) => orders.filter((o) => (o.status || '').toLowerCase() === status.toLowerCase()).length;
  const openCount = countOf('New') + countOf('Processing') + countOf('Shipped');
  const orderValue = orders
    .filter((o) => (o.status || '').toLowerCase() !== 'cancelled')
    .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  const tabs = ['All', 'New', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

  return (
    <AdminLayout
      title="Orders"
      subtitle="Book orders from the shop, from payment to delivery."
    >
      <div className="admin-stats-grid">
        <StatCard title="All orders" value={orders.length} icon={ShoppingBag} color="#B0752D" bgColor="#FBF3E6" />
        <StatCard title="To fulfil" value={openCount} subtitle="New, processing or shipped" icon={Clock} color="#B54708" bgColor="#FFFAEB" />
        <StatCard title="Delivered" value={countOf('Delivered')} icon={CheckCircle} color="#067647" bgColor="#ECFDF3" />
        <StatCard title="Order value" value={`₹${orderValue.toLocaleString('en-IN')}`} subtitle="Excluding cancelled" icon={IndianRupee} color="#175CD3" bgColor="#EFF8FF" />
      </div>

      <div className="admin-card">
        <div className="admin-tabs" style={{ margin: 0, padding: '0 12px' }} role="tablist" aria-label="Filter orders by status">
          {tabs.map((tab) => {
            const n = tab === 'All' ? orders.length : countOf(tab);
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={tabFilter === tab}
                onClick={() => setTabFilter(tab)}
                className={`admin-tab-btn ${tabFilter === tab ? 'active' : ''}`}
              >
                {tab} <span className="admin-tab-count">{n}</span>
              </button>
            );
          })}
        </div>
        <div className="admin-toolbar">
          <div className="admin-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search order ID, name or phone"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="admin-input"
              aria-label="Search orders"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            bare
            icon={ShoppingBag}
            title={orders.length ? 'No matching orders' : 'No orders yet'}
            description={orders.length ? 'Try another search or status.' : 'Orders placed in the shop will show up here.'}
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--actions admin-table--cards cs-cards">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th className="cell-num">Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link to={`/admin/orders/${o.id}`} className="cell-title cs-mono" style={{ textDecoration: 'none' }}>{o.id}</Link>
                      <div className="cell-sub">{formatDate(o.createdAt)}</div>
                    </td>
                    <td data-label="Customer">
                      <div className="cs-strong">{o.customerName}</div>
                      <div className="cell-sub">{o.phone}</div>
                    </td>
                    <td data-label="Items" className="cell-nowrap">{o.items?.length || 1} {(o.items?.length || 1) === 1 ? 'book' : 'books'}</td>
                    <td data-label="Total" className="cell-num cs-strong">₹{o.totalAmount}</td>
                    <td data-label="Payment"><StatusBadge status={o.paymentStatus || 'Paid'} /></td>
                    <td data-label="Status"><StatusBadge status={o.status} /></td>
                    <td>
                      <div className="admin-row-actions">
                        <Link to={`/admin/orders/${o.id}`} className="admin-action-btn admin-action-btn--primary" aria-label={`Open order ${o.id}`} title="Open order">
                          <Eye size={16} />
                        </Link>
                        <ActionMenu
                          label={`Update status of ${o.id}`}
                          items={[
                            { label: 'Mark processing', icon: Clock, onClick: () => handleStatusChange(o.id, 'Processing') },
                            { label: 'Mark shipped', icon: Truck, onClick: () => handleStatusChange(o.id, 'Shipped') },
                            { label: 'Mark delivered', icon: PackageCheck, onClick: () => handleStatusChange(o.id, 'Delivered') },
                            { divider: true },
                            { label: 'Cancel order', icon: XCircle, danger: true, onClick: () => handleStatusChange(o.id, 'Cancelled') }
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
    </AdminLayout>
  );
}
