// Shared by client components (post-hydration <SEO> titles) and
// server/lib/pageMetadataResolver.js (initial server-rendered titles) so the
// title a crawler sees before JS runs always matches what it sees after.
export function buildSeoTitle(contentTitle, brandSuffix = ' | Ellangala’s Academy', maxLength = 60) {
  const withBrand = `${contentTitle}${brandSuffix}`;
  if (withBrand.length <= maxLength) return withBrand;

  const colonSplit = contentTitle.split(/[:–-]\s/)[0];
  const colonWithBrand = `${colonSplit}${brandSuffix}`;
  if (colonSplit.length < contentTitle.length && colonWithBrand.length <= maxLength) {
    return colonWithBrand;
  }

  if (contentTitle.length <= maxLength) return contentTitle;
  return contentTitle.slice(0, maxLength - 3).replace(/\s+\S*$/, '') + '...';
}

// Trims a meta description to ~157 chars at a word boundary, for source
// content (book blurbs, etc.) that's fine on-page but too long for a
// search snippet.
export function truncateMetaDescription(text, maxLength = 157) {
  if (!text || text.length <= maxLength) return text;
  return text.slice(0, maxLength).replace(/\s+\S*$/, '') + '...';
}

// Plain text from admin rich-text (event descriptions, feed posts): tags
// removed, common entities decoded, whitespace collapsed. Meta descriptions
// must never contain markup.
export function plainTextFromHtml(value) {
  if (!value) return '';
  return String(value)
    .replace(/<(br|\/p|\/h[1-6]|\/li|\/div)\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

// Like buildSeoTitle but never cuts at a colon or dash, so series titles that
// differ only after one ("… – Chapter 2: …") stay distinct.
export function fitSeoTitle(contentTitle, brandSuffix = ' | Ellangala’s Academy', maxLength = 60) {
  const title = plainTextFromHtml(contentTitle);
  if (`${title}${brandSuffix}`.length <= maxLength) return `${title}${brandSuffix}`;
  if (title.length <= maxLength) return title;
  return title.slice(0, maxLength - 3).replace(/\s+\S*$/, '') + '...';
}

const ACADEMY_SUFFIX = ' | Ellangala’s Academy';

// One source of truth for event page titles/descriptions, used by both the
// server-rendered head and the client <SEO>, so they always match.
export function eventSeo(event, { register = false } = {}) {
  const adminTitle = plainTextFromHtml(event?.seo?.title);
  const title = register
    ? fitSeoTitle(`Register: ${plainTextFromHtml(event.title)}`)
    : (adminTitle && adminTitle.length <= 60 ? adminTitle : fitSeoTitle(event.title, ACADEMY_SUFFIX));
  const description = truncateMetaDescription(plainTextFromHtml(
    event?.seo?.description || event?.shortDescription || event?.description
  ));
  return { title, description };
}

// Feed posts this short are status updates, not pages worth indexing.
export const MIN_INDEXABLE_FEED_WORDS = 120;

export function feedPostSeo(post) {
  const text = plainTextFromHtml(post?.content);
  const words = text ? text.split(' ').length : 0;
  return {
    title: fitSeoTitle(post?.title || 'Daily Wisdom Reflection', ' | Ellangala Feed'),
    description: truncateMetaDescription(text) || '',
    noindex: words < MIN_INDEXABLE_FEED_WORDS,
    words
  };
}

// One source of truth for blog article titles/descriptions, used by the
// server-rendered head and the client <SEO> so they always match (they did
// not: the server ignored the admin SEO fields the page itself used).
// Precedence: reviewed override → admin SEO field (if it fits) → article.
export function blogSeo(post, overrides = {}) {
  const override = overrides[post?.slug] || overrides[post?.id] || {};
  const adminTitle = plainTextFromHtml(post?.seo?.title);
  const title = override.title
    ? fitSeoTitle(override.title, ' | Ellangala’s Academy')
    : (adminTitle && adminTitle.length <= 60 ? adminTitle : fitSeoTitle(post?.title || '', ' | Ellangala’s Academy'));
  const description = truncateMetaDescription(plainTextFromHtml(
    override.description || post?.seo?.description || post?.excerpt || post?.details?.text1 || ''
  ), 160);
  return { title, description };
}
