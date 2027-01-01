import React, { useEffect, useRef, useState } from 'react';

// Share a page. On phones (and browsers that support it) this opens the
// device's own share sheet; elsewhere a small tooltip-style bubble shows a
// row of icon buttons: WhatsApp, Facebook, X, LinkedIn and copy link.
// Always shares the clean canonical URL.

const Svg = ({ children, viewBox = '0 0 24 24' }) => (
  <svg viewBox={viewBox} width="18" height="18" aria-hidden="true" focusable="false">{children}</svg>
);
const ICONS = {
  whatsapp: (
    <Svg viewBox="0 0 32 32">
      <path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2.1 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.8-1.7l-.4-.2-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.9-3.8-1.9-6 0-5.9 4.9-10.7 11-10.7s11 4.8 11 10.7-4.9 10.8-11 10.8zm6-8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.5 0-.6-.1-.2-.7-1.7-1-2.3-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.1 1.1-1.1 2.7s1.2 3.1 1.3 3.3c.2.2 2.3 3.5 5.6 4.9.8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z" />
    </Svg>
  ),
  facebook: (
    <Svg><path fill="currentColor" d="M13.5 21v-7.5h2.6l.4-3h-3v-1.9c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z" /></Svg>
  ),
  x: (
    <Svg><path fill="currentColor" d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L1.9 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z" /></Svg>
  ),
  linkedin: (
    <Svg><path fill="currentColor" d="M6.9 8.9H3.6V20h3.3V8.9zM5.3 3.6a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM20.4 13.9c0-3-1.6-5.2-4.5-5.2-1.5 0-2.5.8-2.9 1.6V8.9H9.8V20h3.3v-5.5c0-1.5.3-2.9 2.1-2.9 1.8 0 1.8 1.7 1.8 3V20h3.4v-6.1z" /></Svg>
  ),
  link: (
    <Svg><path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M10 14a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.2 1.2M14 10a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1.2-1.2" /></Svg>
  ),
  check: (
    <Svg><path fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
  )
};

export default function ShareButton({ url, title, text, className = 'share-trigger' }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const enc = encodeURIComponent;
  const message = text ? `${title}\n\n${text}` : title;
  const targets = [
    { key: 'whatsapp', label: 'Share on WhatsApp', href: `https://api.whatsapp.com/send?text=${enc(`${message}\n${url}`)}` },
    { key: 'facebook', label: 'Share on Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
    { key: 'x', label: 'Share on X', href: `https://twitter.com/intent/tweet?text=${enc(title)}&url=${enc(url)}` },
    { key: 'linkedin', label: 'Share on LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}` }
  ];

  const onShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share && window.matchMedia?.('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return; // user closed the share sheet
      }
    }
    setOpen((v) => !v);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const field = document.createElement('textarea');
      field.value = url;
      document.body.appendChild(field);
      field.select();
      document.execCommand('copy');
      field.remove();
    }
    setCopied(true);
    setTimeout(() => { setCopied(false); setOpen(false); }, 1400);
  };

  return (
    <div className="share-menu" ref={rootRef}>
      <button type="button" className={className} onClick={onShare} aria-haspopup="true" aria-expanded={open} aria-label="Share this article" title="Share">
        <span className="icon-share" aria-hidden="true"></span>
      </button>
      {open && (
        <div className="share-menu__bubble" role="group" aria-label="Share this article">
          {targets.map((t) => (
            <a key={t.key} className={`share-menu__icon is-${t.key}`} href={t.href} target="_blank" rel="noopener noreferrer"
              aria-label={t.label} title={t.label} onClick={() => setOpen(false)}>
              {ICONS[t.key]}
            </a>
          ))}
          <button type="button" className={`share-menu__icon is-copy${copied ? ' is-copied' : ''}`} onClick={copy}
            aria-label={copied ? 'Link copied' : 'Copy link'} title={copied ? 'Link copied' : 'Copy link'}>
            {copied ? ICONS.check : ICONS.link}
          </button>
          <span className="share-menu__status" role="status">{copied ? 'Link copied' : ''}</span>
        </div>
      )}
    </div>
  );
}
