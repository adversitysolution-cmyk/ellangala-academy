import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { feedPostHtml } from '../../../shared/feedPostBody';
import '../styles/feedPostBody.css';

// A feed post's text: paragraphs, line breaks, bullet and numbered lists,
// bold/italic and links, from either the rich-text editor (HTML) or older
// plain-text posts. In the feed list a long post is shown folded with a
// "Read more" button; the post's own page always shows it in full.
const FOLDED_HEIGHT = 260;

export default function CommunityPostBody({ content, collapsible = true }) {
  const html = useMemo(
    () => DOMPurify.sanitize(feedPostHtml(content), { ADD_ATTR: ['target', 'rel'] }),
    [content]
  );
  const ref = useRef(null);
  const [tooLong, setTooLong] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useLayoutEffect(() => {
    if (!collapsible || !ref.current) return;
    setTooLong(ref.current.scrollHeight > FOLDED_HEIGHT + 60);
  }, [html, collapsible]);

  // Links in a post open in a new tab.
  useLayoutEffect(() => {
    ref.current?.querySelectorAll('a[href]').forEach((a) => {
      if (/^https?:/i.test(a.getAttribute('href')) && !a.href.startsWith(window.location.origin)) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
    });
  }, [html]);

  const folded = collapsible && tooLong && !expanded;
  return (
    <div className="community-feed-post-body-wrap">
      <div
        ref={ref}
        className={`community-feed-post-body${folded ? ' is-folded' : ''}`}
        style={folded ? { maxHeight: FOLDED_HEIGHT } : undefined}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {collapsible && tooLong && (
        <button type="button" className="community-feed-post-more" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}
