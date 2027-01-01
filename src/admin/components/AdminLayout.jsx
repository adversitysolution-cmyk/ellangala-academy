import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import { adminNotificationService } from '../services/adminNotificationService';
import '../styles/admin.css';

const COLLAPSE_KEY = 'ellangala_admin_sidebar_collapsed';

// Every admin page: sidebar, top bar, and one page header (title, a short
// description and the page's buttons, each shown once).
export default function AdminLayout({ title, subtitle, action, children, headerExtra }) {
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; }
  });
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = () => adminNotificationService.getUnreadCount().then((n) => { if (alive) setUnreadCount(n || 0); }).catch(() => {});
    load();
    const timer = setInterval(load, 30000);
    return () => { alive = false; clearInterval(timer); };
  }, [pathname]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKeyDown = (e) => { if (e.key === 'Escape') setSidebarOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const toggleCollapsed = () => setCollapsed((v) => {
    try { localStorage.setItem(COLLAPSE_KEY, v ? '0' : '1'); } catch {}
    return !v;
  });

  useEffect(() => {
    if (typeof title === 'string') document.title = `${title} · Admin · Ellangala’s Academy`;
  }, [title]);

  return (
    <div className={`admin-layout${collapsed ? ' is-collapsed' : ''}`}>
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
        unreadCount={unreadCount}
      />
      <div className="admin-main">
        <AdminHeader onToggleSidebar={() => setSidebarOpen((v) => !v)} unreadCount={unreadCount} pageTitle={typeof title === 'string' ? title : undefined} />
        <main className="admin-content" id="admin-main">
          {title && (
            <div className="admin-page-header">
              <div className="admin-page-header__text">
                <h1 className="admin-page-title">{title}</h1>
                {subtitle && <p className="admin-page-subtitle">{subtitle}</p>}
              </div>
              {action && <div className="admin-page-header__actions">{action}</div>}
            </div>
          )}
          {headerExtra}
          {children}
        </main>
      </div>
    </div>
  );
}
