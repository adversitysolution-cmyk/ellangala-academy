import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import AdminLayout from '../components/AdminLayout';
import StatCard from '../components/StatCard';
import ActionMenu from '../components/ActionMenu';
import EmptyState from '../components/EmptyState';
import '../styles/pages/people.css';
import { adminUserService } from '../services/adminUserService';
import {
  Users,
  UserCheck,
  UserX,
  Sparkles,
  Search,
  Printer,
  Eye,
  CheckCircle2,
  XCircle,
  KeyRound,
  Trash2,
  X,
  Phone,
  Mail,
  BookOpen,
  CalendarDays,
  FileSpreadsheet,
  RefreshCw,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

function formatDate(isoStr) {
  if (!isoStr) return '-';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return isoStr;
  }
}

function formatDateTime(isoStr) {
  if (!isoStr) return '-';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return isoStr;
  }
}

// Account status chip (StatusBadge has no "active"/"inactive" colours).
function MemberStatus({ active }) {
  return (
    <span className={`status-badge ${active ? 'status-published' : 'status-draft'}`}>
      <span className="status-badge__dot" />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

function getInitials(name) {
  if (!name) return 'U';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, newCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive' | 'new'
  const [sortOption, setSortOption] = useState('newest'); // 'newest' | 'oldest' | 'name-asc' | 'name-desc'
  const [datePreset, setDatePreset] = useState('all'); // 'all' | 'today' | '7days' | '30days' | 'custom'
  const [customFromDate, setCustomFromDate] = useState('');
  const [customToDate, setCustomToDate] = useState('');

  // Selected User Modal
  const [selectedUser, setSelectedUser] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadUsers();
  }, [statusFilter, sortOption, datePreset, customFromDate, customToDate]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      let fromDate = '';
      let toDate = '';
      const now = new Date();

      if (datePreset === 'today') {
        const todayStr = now.toISOString().split('T')[0];
        fromDate = todayStr;
        toDate = todayStr;
      } else if (datePreset === '7days') {
        const d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        fromDate = d.toISOString().split('T')[0];
      } else if (datePreset === '30days') {
        const d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        fromDate = d.toISOString().split('T')[0];
      } else if (datePreset === 'custom') {
        fromDate = customFromDate;
        toDate = customToDate;
      }

      const res = await adminUserService.getUsers({
        status: statusFilter,
        search: searchQuery,
        sort: sortOption,
        fromDate,
        toDate
      });

      setUsers(res.users || []);
      setStats(res.stats || { total: 0, active: 0, inactive: 0, newCount: 0 });
    } catch (err) {
      console.error('Failed to load users:', err);
      setError(err.message || 'Failed to fetch users list.');
    } finally {
      setLoading(false);
    }
  };

  // Client-side quick filter for instantaneous typing response
  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users;
    const q = searchQuery.toLowerCase().trim();
    return users.filter((u) => {
      const name = (u.name || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const phone = (u.phone || '').toLowerCase();
      const topics = Array.isArray(u.topics) ? u.topics.join(' ').toLowerCase() : '';
      return name.includes(q) || email.includes(q) || phone.includes(q) || topics.includes(q);
    });
  }, [users, searchQuery]);

  // Batch pagination configuration (15 users per batch)
  const USERS_PER_PAGE = 15;
  const [currentPage, setCurrentPage] = useState(1);

  // Reset to first page when any search or filter parameter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, sortOption, datePreset, customFromDate, customToDate]);

  const totalUsers = filteredUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalUsers / USERS_PER_PAGE));

  // Keep currentPage within bounds if filteredUsers count decreases
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const startIndex = (currentPage - 1) * USERS_PER_PAGE;
  const endIndex = Math.min(startIndex + USERS_PER_PAGE, totalUsers);

  const paginatedUsers = useMemo(() => {
    return filteredUsers.slice(startIndex, endIndex);
  }, [filteredUsers, startIndex, endIndex]);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = [];
    if (currentPage <= 4) {
      for (let i = 1; i <= 5; i++) pages.push(i);
      pages.push('...');
      pages.push(totalPages);
    } else if (currentPage >= totalPages - 3) {
      pages.push(1);
      pages.push('...');
      for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      pages.push('...');
      pages.push(currentPage - 1);
      pages.push(currentPage);
      pages.push(currentPage + 1);
      pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  }, [totalPages, currentPage]);

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentPage) return;
    setCurrentPage(newPage);
    // Smooth scroll table into view
    const tableEl = document.getElementById('admin-users-table-card');
    if (tableEl) {
      tableEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleStatusToggle = async (user) => {
    const nextStatus = user.status === 'active' ? 'inactive' : 'active';
    try {
      setActionLoading(true);
      const res = await adminUserService.updateUserStatus(user.id, nextStatus);
      if (res.user) {
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, status: res.user.status } : u))
        );
        if (selectedUser?.id === user.id) {
          setSelectedUser((prev) => ({ ...prev, status: res.user.status }));
        }
        setStats((prev) => {
          const wasActive = user.status === 'active';
          return {
            ...prev,
            active: wasActive ? Math.max(0, prev.active - 1) : prev.active + 1,
            inactive: wasActive ? prev.inactive + 1 : Math.max(0, prev.inactive - 1)
          };
        });
      }
    } catch (err) {
      alert(`Could not update status: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // For members who forgot their password and have no email on file to
  // receive a reset code: set a temporary password and share it with them.
  const handleResetPassword = async (user) => {
    const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
    const suggestion = Array.from(crypto.getRandomValues(new Uint32Array(8)), (n) => alphabet[n % alphabet.length]).join('');
    const newPassword = window.prompt(
      `Set a new password for "${user.name}" (${user.phone}).\n\nThis signs them out of other devices. Share the password with them, and they can sign in with it right away.`,
      suggestion
    );
    if (newPassword === null) return;
    if (newPassword.trim().length < 4) {
      alert('Password must be at least 4 characters.');
      return;
    }
    try {
      setActionLoading(true);
      await adminUserService.resetUserPassword(user.id, newPassword.trim());
      const digits = String(user.phone || '').replace(/[^\d]/g, '');
      const waNumber = digits.length === 10 ? `91${digits}` : digits;
      const signInWith = user.email ? `your email (${user.email})` : 'your mobile number, then add your email when asked';
      const message = `Hello ${user.name}, your Ellangala Community password has been reset. Your new password is: ${newPassword.trim()}\nSign in at https://ellangala.com/feed with ${signInWith}.`;
      if (waNumber && window.confirm(`Password updated for ${user.name}.\n\nNew password: ${newPassword.trim()}\n\nOpen WhatsApp to send it to them?`)) {
        window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
      }
    } catch (err) {
      alert(`Could not reset password: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Are you sure you want to remove user "${user.name}"? This action cannot be undone.`)) {
      return;
    }
    try {
      setActionLoading(true);
      await adminUserService.deleteUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      if (selectedUser?.id === user.id) {
        setSelectedUser(null);
      }
      setStats((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
        active: user.status === 'active' ? Math.max(0, prev.active - 1) : prev.active,
        inactive: user.status === 'inactive' ? Math.max(0, prev.inactive - 1) : prev.inactive
      }));
    } catch (err) {
      alert(`Failed to delete user: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // Export to Excel (.xlsx) using SheetJS
  const handleExportExcel = () => {
    if (filteredUsers.length === 0) {
      alert('No users available to export.');
      return;
    }

    const dataToExport = filteredUsers.map((u, idx) => ({
      'S.No': idx + 1,
      'User ID': u.id,
      'Full Name': u.name || '-',
      'Mobile Phone': u.phone || '-',
      'Email Address': u.email || '-',
      'Account Status': (u.status || 'active').toUpperCase(),
      'New Member': u.isNew ? 'YES' : 'NO',
      'Interested Topics': Array.isArray(u.topics) && u.topics.length ? u.topics.join(', ') : 'None specified',
      'Enrolled Courses Count': Array.isArray(u.enrolledCourses) ? u.enrolledCourses.length : 0,
      'Enrolled Workshops Count': Array.isArray(u.enrolledEvents) ? u.enrolledEvents.length : 0,
      'Registered At': formatDateTime(u.createdAt)
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);

    // Auto-size columns
    const colWidths = [
      { wch: 6 },  // S.No
      { wch: 22 }, // User ID
      { wch: 26 }, // Full Name
      { wch: 18 }, // Mobile Phone
      { wch: 28 }, // Email Address
      { wch: 16 }, // Status
      { wch: 12 }, // New Member
      { wch: 40 }, // Topics
      { wch: 22 }, // Enrolled Courses
      { wch: 24 }, // Enrolled Workshops
      { wch: 24 }  // Registered At
    ];
    worksheet['!cols'] = colWidths;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Registered Users');

    const fileName = `Ellangala_Registered_Users_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  // Direct Print
  const handlePrint = () => {
    window.print();
  };

  // Reset filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSortOption('newest');
    setDatePreset('all');
    setCustomFromDate('');
    setCustomToDate('');
  };

  const hasActiveFilters =
    searchQuery ||
    statusFilter !== 'all' ||
    sortOption !== 'newest' ||
    datePreset !== 'all' ||
    customFromDate ||
    customToDate;

  const statFilters = [
    { id: 'all', title: 'All members', value: stats.total, icon: Users, color: '#344054', bgColor: '#F2F4F7' },
    { id: 'active', title: 'Active', value: stats.active, icon: UserCheck, color: '#067647', bgColor: '#ECFDF3' },
    { id: 'inactive', title: 'Inactive', value: stats.inactive, icon: UserX, color: '#475467', bgColor: '#F2F4F7' },
    { id: 'new', title: 'Joined in last 30 days', value: stats.newCount, icon: Sparkles, color: '#B0752D', bgColor: '#FBF3E6' }
  ];

  return (
    <AdminLayout
      title="Users"
      subtitle="Community members who signed up on the website."
      action={
        <div className="admin-page-header__actions no-print">
          <button
            type="button"
            onClick={loadUsers}
            className="admin-icon-btn"
            title="Reload list"
            aria-label="Reload list"
          >
            <RefreshCw size={17} className={loading ? 'spin-animation' : ''} />
          </button>
          <button type="button" onClick={handlePrint} className="admin-btn">
            <Printer size={16} /> Print
          </button>
          <button type="button" onClick={handleExportExcel} className="admin-btn">
            <FileSpreadsheet size={16} /> Export
          </button>
        </div>
      }
    >
      {/* Printable letterhead (only when printing) */}
      <div className="print-only mb-4" style={{ display: 'none' }}>
        <div style={{ borderBottom: '2px solid #CA8A38', paddingBottom: '14px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '20px', fontWeight: '800', margin: 0, color: '#082349' }}>
                ELLANGALA’S ACADEMY
              </p>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#667085' }}>
                OFFICIAL REGISTERED USERS DIRECTORY
              </p>
            </div>
            <div style={{ textAlign: 'right', fontSize: '11px', color: '#475467' }}>
              <div><strong>Generated:</strong> {new Date().toLocaleString('en-IN')}</div>
              <div><strong>Total Listed:</strong> {filteredUsers.length} Users</div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats double as the status filter */}
      <div className="admin-stats-grid no-print" role="group" aria-label="Filter by status">
        {statFilters.map((f) => (
          <StatCard
            key={f.id}
            title={f.title}
            value={f.value}
            icon={f.icon}
            color={f.color}
            bgColor={f.bgColor}
            onClick={() => setStatusFilter(f.id)}
            active={statusFilter === f.id}
          />
        ))}
      </div>

      <div id="admin-users-table-card" className="admin-card">
        {/* One toolbar: search, sort, date range */}
        <div className="admin-toolbar no-print">
          <div className="admin-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search name, email, phone or topic"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="admin-input"
              aria-label="Search users"
            />
          </div>
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
            className="admin-select"
            aria-label="Sort"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
          </select>
          <select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value)}
            className="admin-select"
            aria-label="Joined"
          >
            <option value="all">Joined: any time</option>
            <option value="today">Joined today</option>
            <option value="7days">Last 7 days</option>
            <option value="30days">Last 30 days</option>
            <option value="custom">Custom range…</option>
          </select>
          {datePreset === 'custom' && (
            <div className="people-date-range">
              <input
                type="date"
                value={customFromDate}
                onChange={(e) => setCustomFromDate(e.target.value)}
                className="admin-input"
                aria-label="From date"
              />
              <span>to</span>
              <input
                type="date"
                value={customToDate}
                onChange={(e) => setCustomToDate(e.target.value)}
                className="admin-input"
                aria-label="To date"
              />
            </div>
          )}
          {hasActiveFilters && (
            <button type="button" onClick={handleResetFilters} className="people-link-btn">
              Clear filters
            </button>
          )}
          <span className="admin-toolbar__spacer" />
          <span className="people-toolbar-count">
            <strong>{totalUsers}</strong> {totalUsers === 1 ? 'member' : 'members'}
          </span>
        </div>

        {error && (
          <div className="admin-card__body no-print" role="alert" style={{ color: 'var(--admin-red)' }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="people-loading" role="status">
            <RefreshCw size={20} className="spin-animation" />
            <div>Loading members…</div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            bare
            icon={Users}
            title={hasActiveFilters ? 'No members match these filters' : 'No members yet'}
            description={hasActiveFilters ? 'Try a different search or clear the filters.' : 'People who sign up on the website will appear here.'}
            action={hasActiveFilters ? (
              <button type="button" onClick={handleResetFilters} className="admin-btn admin-btn--sm">Clear filters</button>
            ) : null}
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--actions admin-table--cards">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Contact</th>
                  <th>Interests</th>
                  <th>Enrolled in</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th className="no-print"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {paginatedUsers.map((user) => {
                  const isActive = (user.status || 'active').toLowerCase() === 'active';
                  const coursesCount = Array.isArray(user.enrolledCourses) ? user.enrolledCourses.length : 0;
                  const eventsCount = Array.isArray(user.enrolledEvents) ? user.enrolledEvents.length : 0;
                  const topics = Array.isArray(user.topics) ? user.topics : [];

                  return (
                    <tr key={user.id}>
                      <td data-label="Member" className="people-col-person">
                        <div className="people-person">
                          {user.avatarUrl ? (
                            <img
                              src={user.avatarUrl}
                              alt=""
                              className="people-avatar"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                e.currentTarget.nextSibling.style.display = 'grid';
                              }}
                            />
                          ) : null}
                          <span
                            className={`people-avatar${isActive ? '' : ' people-avatar--muted'}`}
                            style={{ display: user.avatarUrl ? 'none' : 'grid' }}
                            aria-hidden="true"
                          >
                            {getInitials(user.name)}
                          </span>
                          <div className="people-person__text">
                            <button
                              type="button"
                              className="people-person__name"
                              onClick={() => setSelectedUser(user)}
                              style={{ border: 0, background: 'none', padding: 0, font: 'inherit', fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}
                            >
                              {user.name}
                              {user.isNew && <span className="people-new-tag" title="Joined in the last 30 days">New</span>}
                            </button>
                            <div className="people-person__meta">{user.id}</div>
                          </div>
                        </div>
                      </td>

                      <td data-label="Contact">
                        <div className="people-contact">
                          {user.email ? (
                            <a href={`mailto:${user.email}`}><Mail size={13} />{user.email}</a>
                          ) : (
                            <span className="people-dash">No email</span>
                          )}
                          {user.phone && <span><Phone size={13} />{user.phone}</span>}
                        </div>
                      </td>

                      <td data-label="Interests" className="people-hide-sm">
                        {topics.length > 0 ? (
                          <div className="people-chips">
                            {topics.slice(0, 3).map((topic, i) => (
                              <span key={i} className="admin-chip">{topic}</span>
                            ))}
                            {topics.length > 3 && (
                              <span className="admin-chip" title={topics.slice(3).join(', ')}>+{topics.length - 3}</span>
                            )}
                          </div>
                        ) : (
                          <span className="people-dash">—</span>
                        )}
                      </td>

                      <td data-label="Enrolled in" className="cell-nowrap people-hide-sm">
                        {coursesCount === 0 && eventsCount === 0 ? (
                          <span className="cell-muted">—</span>
                        ) : (
                          <div className="people-contact">
                            {coursesCount > 0 && <span><BookOpen size={13} />{coursesCount} course{coursesCount > 1 ? 's' : ''}</span>}
                            {eventsCount > 0 && <span><CalendarDays size={13} />{eventsCount} workshop{eventsCount > 1 ? 's' : ''}</span>}
                          </div>
                        )}
                      </td>

                      <td data-label="Joined" className="cell-nowrap">
                        <div>{formatDate(user.createdAt)}</div>
                        <div className="cell-sub">
                          {user.createdAt ? new Date(user.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </div>
                      </td>

                      <td data-label="Status">
                        <MemberStatus active={isActive} />
                      </td>

                      <td className="no-print">
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            onClick={() => setSelectedUser(user)}
                            className="admin-action-btn"
                            title="View profile"
                            aria-label={`View ${user.name}`}
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusToggle(user)}
                            disabled={actionLoading}
                            className="admin-action-btn"
                            title={isActive ? 'Mark inactive' : 'Activate'}
                            aria-label={isActive ? `Mark ${user.name} inactive` : `Activate ${user.name}`}
                          >
                            {isActive ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
                          </button>
                          <ActionMenu
                            label={`More actions for ${user.name}`}
                            items={[
                              { label: 'Reset password', icon: KeyRound, onClick: () => handleResetPassword(user) },
                              user.email ? { label: 'Send email', icon: Mail, href: `mailto:${user.email}` } : null,
                              { divider: true },
                              { label: 'Remove member', icon: Trash2, danger: true, onClick: () => handleDeleteUser(user) }
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination (15 per page) */}
        {!loading && totalPages > 1 && (
          <nav className="people-pager no-print" aria-label="Pages">
            <span>
              <strong>{startIndex + 1}–{endIndex}</strong> of <strong>{totalUsers}</strong>
            </span>
            <div className="people-pager__pages">
              <button
                type="button"
                className="people-pager__btn"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Previous page"
              >
                <ChevronLeft size={15} />
              </button>
              {pageNumbers.map((pageNum, idx) =>
                pageNum === '...' ? (
                  <span key={`gap-${idx}`} className="people-pager__gap">…</span>
                ) : (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => handlePageChange(pageNum)}
                    className={`people-pager__btn${pageNum === currentPage ? ' is-current' : ''}`}
                    aria-current={pageNum === currentPage ? 'page' : undefined}
                  >
                    {pageNum}
                  </button>
                )
              )}
              <button
                type="button"
                className="people-pager__btn"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="Next page"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </nav>
        )}
      </div>

      {/* Member details */}
      {selectedUser && (
        <div
          className="admin-modal-backdrop no-print"
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedUser(null); }}
          role="presentation"
        >
          <div className="admin-modal people-modal" role="dialog" aria-modal="true" aria-labelledby="user-modal-title">
            <div className="people-modal__head">
              <span className="people-avatar people-avatar--lg" aria-hidden="true">{getInitials(selectedUser.name)}</span>
              <div className="people-person__text">
                <h2 id="user-modal-title">{selectedUser.name}</h2>
                <div className="people-person__meta" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <MemberStatus active={selectedUser.status === 'active'} />
                  <span>{selectedUser.id}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="admin-icon-btn people-modal__close"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="people-modal__body">
              <section>
                <h3 className="people-section-label">Contact</h3>
                <dl className="people-facts">
                  <div>
                    <dt>Email</dt>
                    <dd>{selectedUser.email ? <a href={`mailto:${selectedUser.email}`}>{selectedUser.email}</a> : '—'}</dd>
                  </div>
                  <div>
                    <dt>Phone</dt>
                    <dd>{selectedUser.phone ? <a href={`tel:${selectedUser.phone}`}>{selectedUser.phone}</a> : '—'}</dd>
                  </div>
                  <div className="people-facts--wide">
                    <dt>Joined</dt>
                    <dd>{formatDateTime(selectedUser.createdAt)}</dd>
                  </div>
                </dl>
              </section>

              <section>
                <h3 className="people-section-label">Interests</h3>
                {Array.isArray(selectedUser.topics) && selectedUser.topics.length ? (
                  <div className="people-chips" style={{ maxWidth: 'none' }}>
                    {selectedUser.topics.map((t, idx) => <span key={idx} className="admin-chip">{t}</span>)}
                  </div>
                ) : (
                  <p className="people-empty-line">No topics selected.</p>
                )}
              </section>

              <section>
                <h3 className="people-section-label">Courses</h3>
                {Array.isArray(selectedUser.enrolledCourses) && selectedUser.enrolledCourses.length > 0 ? (
                  <ul className="people-list">
                    {selectedUser.enrolledCourses.map((c, i) => (
                      <li key={i}>
                        <span><BookOpen size={15} />{c.title}</span>
                        {c.progress !== undefined && <span className="admin-chip">{c.progress}% done</span>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="people-empty-line">Not enrolled in any course.</p>
                )}
              </section>

              <section>
                <h3 className="people-section-label">Workshops</h3>
                {Array.isArray(selectedUser.enrolledEvents) && selectedUser.enrolledEvents.length > 0 ? (
                  <ul className="people-list">
                    {selectedUser.enrolledEvents.map((ev, i) => (
                      <li key={i}>
                        <span><CalendarDays size={15} />{ev.title}</span>
                        <span className="status-badge status-published"><span className="status-badge__dot" />Registered</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="people-empty-line">No workshop registrations.</p>
                )}
              </section>
            </div>

            <div className="admin-modal__foot people-modal__foot">
              <button
                type="button"
                onClick={() => handleStatusToggle(selectedUser)}
                disabled={actionLoading}
                className={`admin-btn ${selectedUser.status === 'active' ? '' : 'admin-btn--success'}`}
              >
                {selectedUser.status === 'active' ? <><XCircle size={16} /> Mark inactive</> : <><CheckCircle2 size={16} /> Activate</>}
              </button>
              <button
                type="button"
                onClick={() => handleResetPassword(selectedUser)}
                disabled={actionLoading}
                className="admin-btn"
              >
                <KeyRound size={16} /> Reset password
              </button>
              <button type="button" onClick={() => setSelectedUser(null)} className="admin-btn admin-btn--primary">
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
