import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, LogOut, Bell, ChevronDown, ChevronRight, UserRound, ExternalLink } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import AdminProfileModal from './AdminProfileModal';
import { findNavItem } from './adminNav';

// Slim top bar: where you are (breadcrumb), the live site, notifications and
// the profile menu. Page titles and page buttons live in the page header.
export default function AdminHeader({ onToggleSidebar, unreadCount = 0, pageTitle }) {
  const { pathname } = useLocation();
  const { currentUser, logout } = useAdminAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDown = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [menuOpen]);

  const nav = findNavItem(pathname);
  const onSectionRoot = nav && pathname === nav.item.path;
  const name = currentUser?.name || 'Administrator';
  const initials = name.split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'A';

  return (
    <>
      <header className="admin-header">
        <div className="admin-header__left">
          <button type="button" className="admin-icon-btn admin-header__menu" onClick={onToggleSidebar} aria-label="Open navigation">
            <Menu size={20} />
          </button>
          <nav className="admin-breadcrumb" aria-label="Breadcrumb">
            {nav && <span className="admin-breadcrumb__group">{nav.group.label}</span>}
            {nav && <ChevronRight size={14} className="admin-breadcrumb__sep" aria-hidden="true" />}
            {nav && !onSectionRoot ? (
              <>
                <Link to={nav.item.path} className="admin-breadcrumb__link">{nav.item.label}</Link>
                {pageTitle && <ChevronRight size={14} className="admin-breadcrumb__sep" aria-hidden="true" />}
                {pageTitle && <span className="admin-breadcrumb__current" aria-current="page">{pageTitle}</span>}
              </>
            ) : (
              <span className="admin-breadcrumb__current" aria-current="page">{nav ? nav.item.label : pageTitle}</span>
            )}
          </nav>
        </div>

        <div className="admin-header__right">
          <a href="/" target="_blank" rel="noopener noreferrer" className="admin-header__site">
            <ExternalLink size={15} /> <span>View site</span>
          </a>
          <Link to="/admin/notifications" className="admin-icon-btn admin-header__bell"
            aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`} title="Notifications">
            <Bell size={18} />
            {unreadCount > 0 && <span className="admin-header__dot">{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </Link>

          <div className="admin-profile" ref={menuRef}>
            <button type="button" className="admin-profile__trigger" onClick={() => setMenuOpen((v) => !v)} aria-haspopup="menu" aria-expanded={menuOpen}>
              {currentUser?.avatar && !imgError
                ? <img src={currentUser.avatar} alt="" className="admin-avatar" onError={() => setImgError(true)} />
                : <span className="admin-avatar admin-avatar--initials">{initials}</span>}
              <span className="admin-profile__name">{name}</span>
              <ChevronDown size={15} className="admin-profile__chev" />
            </button>
            {menuOpen && (
              <div className="admin-menu admin-profile__menu" role="menu">
                <div className="admin-profile__who">
                  <strong>{name}</strong>
                  <span>{currentUser?.role || 'Administrator'}</span>
                </div>
                <button type="button" role="menuitem" className="admin-menu__item" onClick={() => { setMenuOpen(false); setProfileOpen(true); }}>
                  <UserRound size={16} /> Edit profile &amp; photo
                </button>
                <button type="button" role="menuitem" className="admin-menu__item admin-menu__item--danger" onClick={logout}>
                  <LogOut size={16} /> Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      <AdminProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
}
