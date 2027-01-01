import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import StatusBadge from '../components/StatusBadge';
import ActionMenu from '../components/ActionMenu';
import EmptyState from '../components/EmptyState';
import '../styles/pages/people.css';
import { enrollmentService } from '../services/enrollmentService';
import { ClipboardList, Clock, CheckCircle, Search, Download, Eye, CheckSquare, Trash2, XCircle, Phone, Mail } from 'lucide-react';

function formatDate(dateStr) {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

export default function EnrollmentListPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [tabFilter, setTabFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setEnrollments(await enrollmentService.getEnrollments());
  };

  const handleStatusChange = async (id, newStatus) => {
    await enrollmentService.updateEnrollmentStatus(id, newStatus);
    loadData();
  };

  const handleDelete = async (item) => {
    const paidNote = item.paymentStatus === 'Paid' ? '\n\nThis person has PAID — refund separately in Razorpay.' : '';
    if (!window.confirm(`Delete ${item.fullName}? This cannot be undone.${paidNote}`)) return;
    await enrollmentService.deleteEnrollment(item.id);
    loadData();
  };

  const handleExportCSV = () => {
    if (filtered.length === 0) return;
    const headers = ['ID', 'Full Name', 'Phone', 'Email', 'City', 'Interest/Program', 'Type', 'Status', 'Submitted At'];
    const rows = filtered.map(r => [
      r.id,
      `"${r.fullName}"`,
      `"${r.phone}"`,
      `"${r.email}"`,
      `"${r.city}"`,
      `"${r.interest || r.program}"`,
      r.type || r.sourceType || 'General',
      r.status,
      r.submittedAt
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Enrollments_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filtered = enrollments.filter((item) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      (item.fullName || '').toLowerCase().includes(q) ||
      (item.phone || '').toLowerCase().includes(q) ||
      (item.email || '').toLowerCase().includes(q) ||
      (item.interest || item.program || '').toLowerCase().includes(q);

    const matchesTab =
      tabFilter === 'All' || (item.status || '').toLowerCase() === tabFilter.toLowerCase();

    const matchesType =
      typeFilter === 'All' || (item.type || item.sourceType || '').toLowerCase() === typeFilter.toLowerCase();

    return matchesSearch && matchesTab && matchesType;
  });

  const STATUS_TABS = ['All', 'New', 'Contacted', 'Follow-Up', 'Enrolled', 'Closed'];
  const countFor = (tab) => (tab === 'All'
    ? enrollments.length
    : enrollments.filter((e) => (e.status || '').toLowerCase() === tab.toLowerCase()).length);
  const hasFilters = Boolean(searchQuery) || tabFilter !== 'All' || typeFilter !== 'All';

  return (
    <AdminLayout
      title="Enrollments"
      subtitle="Enquiries and registrations for workshops, mentoring, MindGym and events."
      action={
        <button type="button" onClick={handleExportCSV} className="admin-btn" disabled={filtered.length === 0}>
          <Download size={16} /> Export CSV
        </button>
      }
    >
      <div className="admin-card">
        {/* Status tabs with counts (they replace the separate stat cards) */}
        <div className="admin-tabs" role="tablist" aria-label="Filter by status" style={{ padding: '0 12px', marginBottom: 0 }}>
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={tabFilter === tab}
              onClick={() => setTabFilter(tab)}
              className={`admin-tab-btn ${tabFilter === tab ? 'active' : ''}`}
            >
              {tab === 'All' ? 'All' : tab}
              <span className="admin-tab-count">{countFor(tab)}</span>
            </button>
          ))}
        </div>

        <div className="admin-toolbar">
          <div className="admin-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search name, phone, email or program"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="admin-input"
              aria-label="Search enrollments"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="admin-select"
            aria-label="Type"
          >
            <option value="All">All types</option>
            <option value="workshop">Workshop</option>
            <option value="mentoring">Mentoring</option>
            <option value="event">Event</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              className="people-link-btn"
              onClick={() => { setSearchQuery(''); setTabFilter('All'); setTypeFilter('All'); }}
            >
              Clear filters
            </button>
          )}
          <span className="admin-toolbar__spacer" />
          <span className="people-toolbar-count">
            <strong>{filtered.length}</strong> {filtered.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            bare
            icon={ClipboardList}
            title={hasFilters ? 'No enquiries match these filters' : 'No enquiries yet'}
            description={hasFilters ? 'Try another status, type or search.' : 'Enquiries and registrations from the website will appear here.'}
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--actions admin-table--cards">
              <thead>
                <tr>
                  <th>Person</th>
                  <th>Interest</th>
                  <th>Type</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Person">
                      <Link to={`/admin/enrollments/${item.id}`} className="cell-title" style={{ textDecoration: 'none' }}>
                        {item.fullName}
                      </Link>
                      <div className="people-contact" style={{ marginTop: 2 }}>
                        {item.phone && <span><Phone size={12} />{item.phone}</span>}
                        {item.email && <span><Mail size={12} />{item.email}</span>}
                      </div>
                    </td>
                    <td data-label="Interest">
                      <div className="admin-clamp-2" style={{ maxWidth: 280 }}>{item.interest || item.program || '—'}</div>
                      {Number(item.amount) > 0 && (
                        <div className="cell-sub" style={{ color: item.paymentStatus === 'Paid' ? 'var(--admin-green)' : 'var(--admin-amber)', fontWeight: 600 }}>
                          ₹{item.amount} · {item.paymentStatus}
                        </div>
                      )}
                    </td>
                    <td data-label="Type">
                      <span className="admin-chip">{item.type || item.sourceType || 'Workshop'}</span>
                    </td>
                    <td data-label="Received" className="cell-nowrap cell-muted">
                      {formatDate(item.submittedAt)}
                    </td>
                    <td data-label="Status">
                      <StatusBadge status={item.status} />
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <Link
                          to={`/admin/enrollments/${item.id}`}
                          className="admin-action-btn"
                          title="Open"
                          aria-label={`Open ${item.fullName}`}
                        >
                          <Eye size={16} />
                        </Link>
                        <ActionMenu
                          label={`Update ${item.fullName}`}
                          items={[
                            { label: 'Mark contacted', icon: CheckSquare, onClick: () => handleStatusChange(item.id, 'Contacted') },
                            { label: 'Mark follow-up', icon: Clock, onClick: () => handleStatusChange(item.id, 'Follow-Up') },
                            { label: 'Mark enrolled', icon: CheckCircle, onClick: () => handleStatusChange(item.id, 'Enrolled') },
                            { label: 'Close enquiry', icon: XCircle, onClick: () => handleStatusChange(item.id, 'Closed') },
                            { divider: true },
                            { label: 'Delete', icon: Trash2, danger: true, onClick: () => handleDelete(item) }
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
