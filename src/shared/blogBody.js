// One source of truth for a blog post's article body.
//
// Posts have two places for their text: `content` (what the admin editor
// edits) and `details` (text1 / heading2 / text2 / text3, a snapshot written
// when the post was created, or the split layout of the imported articles).
// The article page used `details` first, so admin edits to the title, text,
// category or author never appeared. Rules:
// - Imported "split" articles (details.heading2 / text2 / text3) keep their
//   details layout until they are next saved in admin; their `content` is
//   only a short summary.
// - Every other post shows the admin-edited top-level fields.
// - On save, `details` is rewritten to match the editor (syncBlogDetails), so
//   the two copies cannot drift apart again.

export function hasSplitBody(details) {
  return Boolean(details && (details.heading2 || details.text2 || details.text3));
}

const asParagraph = (text) => {
  const t = String(text || '').trim();
  if (!t) return '';
  return t.startsWith('<') ? t : `<p>${t}</p>`;
};
const escapeHtml = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// What the article page renders.
export function blogArticleParts(post) {
  const d = post?.details || {};
  if (hasSplitBody(d)) {
    return { text1: d.text1 || '', heading2: d.heading2 || '', text2: d.text2 || '', text3: d.text3 || '' };
  }
  return { text1: post?.content || d.text1 || post?.excerpt || '', heading2: '', text2: '', text3: '' };
}

// The whole article as one HTML body, for the admin editor.
export function blogEditorBody(post) {
  const d = post?.details || {};
  if (hasSplitBody(d)) {
    return [asParagraph(d.text1), d.heading2 ? `<h2>${escapeHtml(d.heading2)}</h2>` : '', asParagraph(d.text2), asParagraph(d.text3)]
      .filter(Boolean)
      .join('');
  }
  return post?.content || d.text1 || '';
}

// Title/category shown on the article page: the admin-edited fields first.
export function blogDisplayMeta(post) {
  const d = post?.details || {};
  return {
    title: post?.title || d.title || '',
    headerTitle: post?.title || d.headerTitle || d.title || '',
    category: post?.category || d.category || 'Positive Psychology'
  };
}

// Server: keep `details` in step with an admin save. Only when the save
// carries the editor's body (`content`); keeps the display date and pull quote.
export function syncBlogDetails(previousDetails, blogData) {
  if (typeof blogData?.content !== 'string') return previousDetails || null;
  let prev = previousDetails || {};
  // Some MySQL/MariaDB setups return JSON columns as strings.
  if (typeof prev === 'string') {
    try { prev = JSON.parse(prev) || {}; } catch { prev = {}; }
  }
  return {
    ...prev,
    headerTitle: blogData.title ?? prev.headerTitle,
    title: blogData.title ?? prev.title,
    category: blogData.category ?? prev.category,
    author: blogData.author ?? prev.author,
    articleImage: blogData.image ?? prev.articleImage,
    text1: blogData.content,
    heading2: '',
    text2: '',
    text3: ''
  };
}
