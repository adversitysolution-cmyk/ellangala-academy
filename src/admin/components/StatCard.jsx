import React from 'react';

// Compact stat: icon, label, value (and an optional note). Pass onClick to
// make it a filter button; `active` marks the selected one.
export default function StatCard({
  title,
  value,
  icon: Icon,
  color = '#B0752D',
  bgColor = '#FBF3E6',
  subtext,
  subtitle,
  subtextColor,
  onClick,
  active = false
}) {
  const note = subtext || subtitle;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-pressed={onClick ? active : undefined}
      className={`admin-stat-card${active ? ' is-active' : ''}`}
    >
      {Icon && (
        <span className="admin-stat-card__icon" style={{ backgroundColor: bgColor, color }} aria-hidden="true">
          <Icon size={19} strokeWidth={1.9} />
        </span>
      )}
      <span className="admin-stat-card__text">
        <span className="admin-stat-card__lbl">{title}</span>
        <span className="admin-stat-card__val">{value}</span>
        {note && <span className="admin-stat-card__note" style={subtextColor ? { color: subtextColor } : undefined}>{note}</span>}
      </span>
    </Tag>
  );
}
