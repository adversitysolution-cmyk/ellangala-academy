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
