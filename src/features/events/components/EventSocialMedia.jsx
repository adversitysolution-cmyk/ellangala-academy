import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { socialEmbedUrl, socialPoster } from '../../../shared/socialMedia';

const InstagramIcon = (props) => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true" {...props}>
    <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
  </svg>
);
const YoutubeIcon = (props) => (
  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" {...props}>
    <rect x="1.5" y="5" width="21" height="14" rx="4" fill="currentColor" /><path d="M10 9l5 3-5 3z" fill="#fff" />
  </svg>
);

const PLATFORM = {
  instagram: { label: 'Instagram', watch: 'Watch on Instagram', Icon: InstagramIcon, cls: 'is-instagram' },
  youtube: { label: 'YouTube', watch: 'Watch on YouTube', Icon: YoutubeIcon, cls: 'is-youtube' }
};
const KIND = { reel: 'Reel', post: 'Post', video: 'Video', short: 'Short' };

// Player in a dialog, loaded only when opened (nothing third-party before a tap).
function Lightbox({ item, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; prev?.focus?.(); };
  }, [onClose]);
  const p = PLATFORM[item.platform];
  const shape = item.platform === 'instagram' ? 'is-instagram' : item.kind === 'short' ? 'is-short' : 'is-video';
  return (
    <div className="event-social-lightbox" role="dialog" aria-modal="true" aria-label={item.caption || p.label}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`event-social-lightbox__player ${shape}`}>
        <iframe src={socialEmbedUrl(item)} title={item.caption || `${p.label} video`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      </div>
      <div className="event-social-lightbox__bar">
        {item.caption && <span>{item.caption}</span>}
        <a href={item.url} target="_blank" rel="noopener noreferrer">{p.watch} →</a>
      </div>
      <button ref={closeRef} type="button" className="event-social-lightbox__close" onClick={onClose} aria-label="Close video"><X size={22} /></button>
    </div>
  );
}

// A poster card: gradient-shaded image, caption on the image, platform badge
// and play button. It is a real link to the post (works without JavaScript
// and for crawlers); with JavaScript it opens the player in the lightbox.
function SocialCard({ item, fallbackImage, onOpen }) {
  const [posterFailed, setPosterFailed] = useState(false);
  const p = PLATFORM[item.platform];
  const poster = socialPoster(item, fallbackImage);
  return (
    <a href={item.url} target="_blank" rel="noopener noreferrer" className={`event-social__card ${p.cls}`}
      onClick={(e) => { e.preventDefault(); onOpen(item); }}
      aria-label={`Play ${KIND[item.kind].toLowerCase()}: ${item.caption || p.label} (${p.label})`}>
      {!posterFailed && poster && (
        <img src={poster} alt="" loading="lazy" decoding="async" onError={() => setPosterFailed(true)} />
      )}
      <span className="event-social__shade" aria-hidden="true" />
      <span className="event-social__badge"><p.Icon /> {p.label} · {KIND[item.kind]}</span>
      <span className="event-social__play" aria-hidden="true" />
      <span className="event-social__text">
        {item.caption && <span className="event-social__caption">{item.caption}</span>}
        <span className="event-social__cta">{p.watch.replace(' on ', ' · ')}</span>
      </span>
    </a>
  );
}

export default function EventSocialMedia({ items, eventTitle, fallbackImage }) {
  const [open, setOpen] = useState(null);
  const trackRef = useRef(null);
  if (!Array.isArray(items) || items.length === 0) return null;
  const single = items.length === 1;
  const scroll = (dir) => {
    const el = trackRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <section className={`event-detail-card event-social${single ? ' event-social--single' : ''}`} aria-labelledby="event-social-title">
      <div className="event-social__head">
        <div>
          <span className="event-social__eyebrow">On social media</span>
          <h2 id="event-social-title" className="event-social__title">Watch &amp; Follow</h2>
          <p className="event-social__sub">Short videos about {eventTitle ? <strong>{eventTitle}</strong> : 'this program'}.</p>
        </div>
        {!single && (
          <div className="event-social__nav">
            <button type="button" onClick={() => scroll(-1)} aria-label="Previous videos"><ChevronLeft size={20} /></button>
            <button type="button" onClick={() => scroll(1)} aria-label="Next videos"><ChevronRight size={20} /></button>
          </div>
        )}
      </div>

      {single ? (
        <div className="event-social__feature">
          <SocialCard item={items[0]} fallbackImage={fallbackImage} onOpen={setOpen} />
          <div className="event-social__feature-text">
            <span className="event-social__feature-kicker">{PLATFORM[items[0].platform].label} {KIND[items[0].kind]}</span>
            <p>{items[0].caption || `Watch ${eventTitle || 'this program'} on ${PLATFORM[items[0].platform].label}.`}</p>
            <button type="button" className="thm-btn event-social__feature-btn" onClick={() => setOpen(items[0])}>
              <span>Watch now</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="event-social__track" ref={trackRef}>
          {items.map((item) => (
            <SocialCard key={`${item.platform}-${item.id}`} item={item} fallbackImage={fallbackImage} onOpen={setOpen} />
          ))}
        </div>
      )}

      {open && <Lightbox item={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
