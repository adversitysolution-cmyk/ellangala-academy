import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { X, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { ADMIN_NAV, findNavItem } from './adminNav';

// Grouped navigation. On desktop it can be collapsed to icons (the choice is
// remembered); on small screens it slides in over the page.
export default function AdminSidebar({ isOpen, onClose, collapsed, onToggleCollapsed, unreadCount = 0 }) {
  const { pathname } = useLocation();
  const activePath = findNavItem(pathname)?.item.path;

  return (
    <>
      {isOpen && <div className="admin-sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`admin-sidebar${isOpen ? ' open' : ''}${collapsed ? ' is-collapsed' : ''}`} aria-label="Admin navigation">
        <div className="admin-sidebar__brand">
          <span className="admin-sidebar__mark" aria-hidden="true">E</span>
          <span className="admin-sidebar__brand-text">
            <span className="admin-sidebar__brand-title">Ellangala’s Academy</span>
            <span className="admin-sidebar__brand-subtitle">Admin</span>
          </span>
          <button type="button" className="admin-sidebar__close" onClick={onClose} aria-label="Close navigation">
            <X size={18} />
          </button>
        </div>

        <nav className="admin-sidebar__nav">
          {ADMIN_NAV.map((group) => (
            <div key={group.label} className="admin-sidebar__group">
              <div className="admin-sidebar__section-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = item.path === activePath;
                const count = item.badge === 'notifications' ? unreadCount : 0;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={onClose}
                    className={`admin-sidebar__link${active ? ' active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon size={18} strokeWidth={1.9} className="admin-sidebar__icon" aria-hidden="true" />
                    <span className="admin-sidebar__label">{item.label}</span>
                    {count > 0 && <span className="admin-sidebar__badge">{count > 99 ? '99+' : count}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <button type="button" className="admin-sidebar__collapse" onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          <span className="admin-sidebar__label">Collapse</span>
        </button>
      </aside>
    </>
  );
}
