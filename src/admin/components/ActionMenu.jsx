import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';

// Row "⋯" menu. The menu is drawn in a portal with fixed positioning, so a
// table's scroll container can't clip it (it used to open half hidden inside
// the table). It opens upwards when there's no room below and follows the
// row when the page scrolls.
export default function ActionMenu({ items = [], label = 'More actions' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const place = () => {
    const t = triggerRef.current?.getBoundingClientRect();
    if (!t) return;
    const menuH = menuRef.current?.offsetHeight || 40 + items.length * 36;
    const width = 220;
    const below = window.innerHeight - t.bottom;
    const top = below < menuH + 12 && t.top > menuH + 12 ? t.top - menuH - 4 : t.bottom + 4;
    const left = Math.min(Math.max(8, t.right - width), window.innerWidth - width - 8);
    setPos({ top, left, width });
  };

  useLayoutEffect(() => { if (isOpen) place(); }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen) return undefined;
    const onDown = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setIsOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') { setIsOpen(false); triggerRef.current?.focus(); } };
    // Follow the trigger when the page or table scrolls; close only if the
    // trigger scrolls out of view.
    const onMove = () => {
      const t = triggerRef.current?.getBoundingClientRect();
      if (!t || t.bottom < 0 || t.top > window.innerHeight) { setIsOpen(false); return; }
      place();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = (item) => {
    setIsOpen(false);
    if (item.onClick) item.onClick();
  };

  return (
    <div className="action-menu-container">
      <button
        ref={triggerRef}
        type="button"
        className="action-menu-trigger"
        onClick={() => setIsOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={label}
        title={label}
      >
        <MoreHorizontal size={18} />
      </button>

      {isOpen && createPortal(
        <div
          ref={menuRef}
          className="action-menu-dropdown admin-portal-menu"
          role="menu"
          style={{ position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: pos?.width ?? 220, right: 'auto' }}
        >
          {items.filter(Boolean).map((item, index) => {
            if (item.divider) return <div key={index} className="action-menu-divider" />;
            const Icon = item.icon;
            const cls = `action-menu-item${item.danger ? ' danger' : ''}`;
            if (item.to) {
              return (
                <Link key={index} role="menuitem" to={item.to} target={item.target || '_self'} className={cls} onClick={() => close(item)}>
                  {Icon && <Icon size={16} />}
                  <span>{item.label}</span>
                </Link>
              );
            }
            if (item.href) {
              return (
                <a key={index} role="menuitem" href={item.href} target={item.target || '_blank'} rel="noopener noreferrer" className={cls} onClick={() => close(item)}>
                  {Icon && <Icon size={16} />}
                  <span>{item.label}</span>
                </a>
              );
            }
            return (
              <button key={index} role="menuitem" type="button" className={cls} onClick={() => close(item)} disabled={item.disabled}>
                {Icon && <Icon size={16} />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>,
        document.body
      )}
    </div>
  );
}
