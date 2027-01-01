// Cleans up article HTML pasted into the admin editor so it displays like
// normal prose. Shared by the public article page and the admin editor so
// both show the same thing.
//
// - Non-breaking spaces between words (Word, Google Docs and Kannada typing
//   tools often paste one between every word) become normal spaces. A line
//   can't wrap at a non-breaking space, so such a paragraph runs off the page.
// - Empty headings and paragraphs (including ones holding only &nbsp; or
//   <br>) are dropped; paragraph spacing comes from CSS instead.
const HAS_NBSP = /&nbsp;|&#160;|&#xa0;|\u00a0/i;
const EMPTY_BLOCK = /<(p|h[1-6])(?:\s[^>]*)?>(?:\s|&nbsp;|&#160;|&#xa0;|\u00a0|<br\s*\/?>|<(?:strong|em|b|i|span)(?:\s[^>]*)?>(?:\s|&nbsp;|<br\s*\/?>)*<\/(?:strong|em|b|i|span)>)*<\/\1>/gi;

export function normalizeArticleHtml(html) {
  if (!html || typeof html !== 'string') return '';
  let out = html;
  // The editor's invisible cursor placeholder, sometimes left in saved HTML.
  out = out.replace(/<span class="ql-cursor">[\s\S]*?<\/span>/g, '').replace(/\ufeff/g, '');
  // Collapse runs of mixed spaces and non-breaking spaces to one normal space.
  out = out.replace(/(?:[ \t]|&nbsp;|&#160;|&#xa0;|\u00a0)+/gi, (run) => (HAS_NBSP.test(run) ? ' ' : run));
  // Remove empty blocks, repeatedly in case removing one leaves another empty.
  let previous;
  do {
    previous = out;
    out = out.replace(EMPTY_BLOCK, '');
  } while (out !== previous);
  return out.trim();
}
