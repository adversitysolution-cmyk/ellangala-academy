import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import ActionMenu from '../components/ActionMenu';
import EmptyState from '../components/EmptyState';
import '../styles/pages/people.css';
import { adminNotificationService } from '../services/adminNotificationService';
import {
  Bell,
  CheckCheck,
  Trash2,
  UserPlus,
  Heart,
  MessageSquare,
  GraduationCap,
  ShoppingBag,
  Mail,
  Search,
  Check,
  RefreshCw,
  ArrowRight
} from 'lucide-react';

export default function AdminNotificationsPage() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'likes_comments' | 'registrations' | 'orders_enrollments' | 'contact'
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const data = await adminNotificationService.getNotifications({
        type: activeTab,
        unreadOnly,
        limit: 100
      });
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      console.error('Error loading admin notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [activeTab, unreadOnly]);

  const showToast = (msg) => {
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(''), 3000);
  };

  const handleMarkAsRead = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await adminNotificationService.markAsRead(id);
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
      showToast('Notification marked as read.');
    } catch (err) {
      alert(err.message || 'Error marking as read.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await adminNotificationService.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      showToast('All notifications marked as read.');
    } catch (err) {
      alert(err.message || 'Error marking all as read.');
    }
  };

  const handleDelete = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await adminNotificationService.deleteNotification(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      showToast('Notification deleted.');
    } catch (err) {
      alert(err.message || 'Error deleting notification.');
    }
  };

  const handleClearRead = async () => {
    if (!window.confirm('Are you sure you want to clear all read notifications?')) return;
    try {
      await adminNotificationService.clearRead();
      setNotifications(prev => prev.filter(n => !n.isRead));
      showToast('Cleared all read notifications.');
    } catch (err) {
      alert(err.message || 'Error clearing read notifications.');
    }
  };

  const handleNavigate = (targetUrl, notif) => {
    if (!notif.isRead) {
      handleMarkAsRead(notif.id);
    }
    if (targetUrl) {
      navigate(targetUrl);
    }
  };

  const formatTimestamp = (iso) => {
    if (!iso) return 'Recently';
    const date = new Date(iso);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const TYPE_STYLES = {
    user_register: { Icon: UserPlus, color: '#067647', bg: '#ECFDF3', label: 'New member' },
    comment: { Icon: MessageSquare, color: '#175CD3', bg: '#EFF8FF', label: 'Comment' },
    like: { Icon: Heart, color: '#C01048', bg: '#FFF1F3', label: 'Like' },
    enrollment: { Icon: GraduationCap, color: '#5925DC', bg: '#F4F3FF', label: 'Enrollment' },
    order: { Icon: ShoppingBag, color: '#B54708', bg: '#FFFAEB', label: 'Book order' },
    contact: { Icon: Mail, color: '#026AA2', bg: '#F0F9FF', label: 'Enquiry' }
  };
  const getTypeBadge = (type) => TYPE_STYLES[type] || { Icon: Bell, color: '#475467', bg: '#F2F4F7', label: 'Update' };

  // Filtered by search query
  const filteredNotifications = notifications.filter(n => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      n.title?.toLowerCase().includes(q) ||
      n.message?.toLowerCase().includes(q) ||
      n.authorName?.toLowerCase().includes(q) ||
      n.authorEmail?.toLowerCase().includes(q)
    );
  });

  const TABS = [
    { id: 'all', label: 'All types' },
    { id: 'likes_comments', label: 'Likes & comments' },
    { id: 'registrations', label: 'New members' },
    { id: 'orders_enrollments', label: 'Orders & enrollments' },
    { id: 'contact', label: 'Enquiries' }
  ];

  const openOnKey = (e, notif) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleNavigate(notif.targetUrl, notif);
    }
  };

  return (
    <AdminLayout
      title="Notifications"
      subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'You’re all caught up.'}
      action={
        <>
          <button
            type="button"
            onClick={loadNotifications}
            className="admin-icon-btn"
            title="Reload"
            aria-label="Reload notifications"
          >
            <RefreshCw size={17} className={loading ? 'spin-animation' : ''} />
          </button>
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0}
            className="admin-btn"
          >
            <CheckCheck size={16} /> Mark all as read
          </button>
          <ActionMenu
            label="More"
            items={[{ label: 'Clear read notifications', icon: Trash2, danger: true, onClick: handleClearRead }]}
          />
        </>
      }
    >
      {actionSuccessMsg && (
        <div
          role="status"
          style={{
            position: 'fixed', top: 68, right: 24, zIndex: 1300,
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 14px', borderRadius: 10,
            background: 'var(--admin-navy-dark)', color: '#fff',
            fontSize: 13.5, fontWeight: 600, boxShadow: 'var(--admin-shadow-lg)'
          }}
        >
          <Check size={16} color="#75E0A7" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      <div className="admin-card">
        <div className="admin-tabs" role="tablist" aria-label="Notification type" style={{ padding: '0 12px', marginBottom: 0 }}>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`admin-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="admin-toolbar">
          <div className="admin-segmented" role="group" aria-label="Show">
            <button type="button" aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)}>All</button>
            <button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)}>
              Unread{unreadCount > 0 ? ` (${unreadCount})` : ''}
            </button>
          </div>
          <div className="admin-search">
            <Search size={16} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notifications"
              className="admin-input"
              aria-label="Search notifications"
            />
          </div>
          <span className="admin-toolbar__spacer" />
          <span className="people-toolbar-count">
            <strong>{filteredNotifications.length}</strong> shown
          </span>
        </div>

        {loading ? (
          <div className="people-loading" role="status">
            <RefreshCw size={20} className="spin-animation" />
            <div>Loading notifications…</div>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <EmptyState
            bare
            icon={Bell}
            title={unreadOnly ? 'No unread notifications' : 'No notifications here'}
            description={unreadOnly
              ? 'You’re all caught up.'
              : searchQuery ? 'Nothing matches that search.' : 'New sign-ups, comments, orders and enquiries will show up here.'}
          />
        ) : (
          <ul className="notif-list">
            {filteredNotifications.map((notif) => {
              const { Icon, color, bg, label } = getTypeBadge(notif.type);
              return (
                <li key={notif.id} className={`notif-item${notif.isRead ? '' : ' is-unread'}`}>
                  <span className="notif-item__icon" style={{ background: bg, color }} aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <div
                    className="notif-item__main"
                    role={notif.targetUrl ? 'link' : undefined}
                    tabIndex={notif.targetUrl ? 0 : undefined}
                    onClick={() => handleNavigate(notif.targetUrl, notif)}
                    onKeyDown={(e) => openOnKey(e, notif)}
                    style={{ cursor: notif.targetUrl ? 'pointer' : 'default' }}
                  >
                    <div className="notif-item__top">
                      <h3 className="notif-item__title">{notif.title}</h3>
                      <span className="notif-item__time" title={notif.createdAt ? new Date(notif.createdAt).toLocaleString('en-IN') : undefined}>
                        {formatTimestamp(notif.createdAt)}
                      </span>
                    </div>
                    {notif.message && <p className="notif-item__text">{notif.message}</p>}
                    <div className="notif-item__meta">
                      <span className="admin-chip" style={{ color }}>{label}</span>
                      {notif.authorName && (
                        <span className="cell-sub" style={{ marginTop: 0 }}>
                          {notif.authorName}{notif.authorEmail ? ` · ${notif.authorEmail}` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="notif-item__actions">
                    {notif.targetUrl && (
                      <button
                        type="button"
                        onClick={() => handleNavigate(notif.targetUrl, notif)}
                        className="admin-action-btn admin-action-btn--primary"
                        title="Open"
                        aria-label={`Open: ${notif.title}`}
                      >
                        <ArrowRight size={16} />
                      </button>
                    )}
                    {!notif.isRead && (
                      <button
                        type="button"
                        onClick={(e) => handleMarkAsRead(notif.id, e)}
                        className="admin-action-btn"
                        title="Mark as read"
                        aria-label={`Mark as read: ${notif.title}`}
                      >
                        <Check size={16} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleDelete(notif.id, e)}
                      className="admin-action-btn admin-action-btn--danger"
                      title="Delete"
                      aria-label={`Delete: ${notif.title}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </AdminLayout>
  );
}
