// Feed post body: one place that turns a post's `content` into what the
// feed shows, what the admin editor loads, and plain text for excerpts.
//
// Older posts were typed into a plain text box: paragraphs separated by a
// blank line, single line breaks inside them, and "-" / "•" lines used as
// bullets. The card split on blank lines only, so single line breaks were
// lost and bullet lines ran together into one block. New posts are written
// in the rich-text editor and stored as HTML. Both display the same way.
import { normalizeArticleHtml } from './articleHtml.js';

const HTML_TAG = /<\/?(p|br|ul|ol|li|strong|em|b|i|u|s|a|h[1-6]|blockquote|div|span)\b[^>]*>/i;
const BULLET = /^\s*(?:[-•*–—▪●◦]|&#8226;)\s*/;
const NUMBERED = /^\s*(\d{1,2})[.)]\s+/;

export function isHtmlContent(content) {
  return typeof content === 'string' && HTML_TAG.test(content);
}

const escapeHtml = (text) => String(text)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Plain text (older posts) → HTML with paragraphs, line breaks and lists.
export function plainTextToHtml(text) {
  if (!text) return '';
  const blocks = String(text).replace(/\r\n?/g, '\n').split(/\n\s*\n/);
  const out = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    let para = [];
    let list = null; // { tag, items }
    const flushPara = () => { if (para.length) out.push(`<p>${para.join('<br>')}</p>`); para = []; };
    const flushList = () => { if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${i}</li>`).join('')}</${list.tag}>`); list = null; };
    for (const line of lines) {
      const tag = BULLET.test(line) && line.replace(BULLET, '').trim() ? 'ul' : (NUMBERED.test(line) ? 'ol' : null);
      if (tag) {
        flushPara();
        if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; }
        list.items.push(escapeHtml(line.replace(tag === 'ul' ? BULLET : NUMBERED, '').trim()));
      } else {
        flushList();
        para.push(escapeHtml(line));
      }
    }
    flushList();
    flushPara();
  }
  return out.join('');
}

// HTML shown in the feed (still to be sanitised by the caller).
export function feedPostHtml(content) {
  if (!content) return '';
  return isHtmlContent(content) ? normalizeArticleHtml(content) : plainTextToHtml(content);
}

// Readable plain text with line breaks, for excerpts and share messages.
export function feedPostPlainText(content) {
  if (!content) return '';
  if (!isHtmlContent(content)) return String(content).trim();
  return String(content)
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<(br|\/p|\/li|\/h[1-6]|\/blockquote|\/div)\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// A short one-line excerpt.
export function feedPostExcerpt(content, max = 140) {
  const text = feedPostPlainText(content).replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trim()}…`;
}
