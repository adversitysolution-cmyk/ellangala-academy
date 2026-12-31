import React from 'react';
import { Plus, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import { parseSocialLink, SOCIAL_MEDIA_MAX_ITEMS, SOCIAL_CAPTION_MAX } from '../../shared/socialMedia';

const PLATFORM_LABEL = { instagram: 'Instagram', youtube: 'YouTube' };
const KIND_LABEL = { reel: 'reel', post: 'post', video: 'video', short: 'Short' };

// Rows of { url, caption }. Paste an Instagram/YouTube share link (or the
// embed code: only its link is kept). The event page shows a lightweight
// card that loads the player only when a visitor taps it.
export default function SocialMediaLinksEditor({ rows, onChange }) {
  const update = (i, patch) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const remove = (i) => onChange(rows.filter((_, j) => j !== i));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="admin-form-group">
      <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 14px' }}>
        Paste the share link of an Instagram reel/post or a YouTube video/Short that promotes this event
        (pasting Instagram&apos;s embed code also works). Add a one-line caption saying what the video covers:
        search engines and AI answers read the caption, not the video. The first link is shown first.
      </p>

      {rows.map((row, i) => {
        const parsed = row.url.trim() ? parseSocialLink(row.url) : null;
        return (
          <div key={i} style={{ border: '1px solid #E2E8F0', borderRadius: '12px', padding: '14px', marginBottom: '12px', background: '#fff' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <label className="admin-label" htmlFor={`social-url-${i}`}>Link {i + 1}</label>
                <input
                  id={`social-url-${i}`}
                  className="admin-input"
                  placeholder="https://www.instagram.com/reel/… or https://youtu.be/…"
                  value={row.url}
                  onChange={(e) => update(i, { url: e.target.value })}
                  onBlur={() => { if (parsed && !parsed.error && row.url !== parsed.url) update(i, { url: parsed.url }); }}
                />
              </div>
              <div style={{ display: 'flex', gap: '4px', paddingTop: '26px' }}>
                <button type="button" className="admin-btn admin-btn--ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move link ${i + 1} up`}>↑</button>
                <button type="button" className="admin-btn admin-btn--ghost" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move link ${i + 1} down`}>↓</button>
                <button type="button" className="admin-btn admin-btn--ghost" onClick={() => remove(i)} aria-label={`Remove link ${i + 1}`}><X size={16} /></button>
              </div>
            </div>
            {parsed && (
              <div role="status" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', marginTop: '6px', color: parsed.error ? '#B91C1C' : '#047857' }}>
                {parsed.error
                  ? <><AlertTriangle size={14} /> {parsed.error}</>
                  : <><CheckCircle2 size={14} /> {PLATFORM_LABEL[parsed.platform]} {KIND_LABEL[parsed.kind]} → {parsed.url.replace(/^https:\/\/(www\.)?/, '')}</>}
              </div>
            )}
            <label className="admin-label" htmlFor={`social-caption-${i}`} style={{ marginTop: '10px' }}>
              Caption <span style={{ fontWeight: 400, color: '#94A3B8' }}>(recommended)</span>
            </label>
            <input
              id={`social-caption-${i}`}
              className="admin-input"
              maxLength={SOCIAL_CAPTION_MAX}
              placeholder="e.g. Dr. Naveen introduces Series 8: what you will learn in 21 days"
              value={row.caption}
              onChange={(e) => update(i, { caption: e.target.value })}
            />
          </div>
        );
      })}

      {rows.length < SOCIAL_MEDIA_MAX_ITEMS && (
        <button type="button" className="admin-btn admin-btn--secondary" onClick={() => onChange([...rows, { url: '', caption: '' }])}>
          <Plus size={16} /> Add Instagram / YouTube link
        </button>
      )}
    </div>
  );
}

// Rows that are filled in and invalid, for blocking save with a clear message.
export function socialRowsError(rows) {
  for (const [i, row] of rows.entries()) {
    if (!row.url.trim()) continue;
    const parsed = parseSocialLink(row.url);
    if (parsed.error) return `Social media link ${i + 1}: ${parsed.error}`;
  }
  return '';
}
