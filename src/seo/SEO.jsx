import React from 'react';
import { Helmet } from 'react-helmet-async';
import { siteConfig, getCanonicalUrl } from './siteConfig.js';
import { fitSeoTitle, truncateMetaDescription } from './seoTextHelpers.js';
import { STATIC_PAGE_SEO } from './staticPageSeo.js';

export default function SEO({
  title,
  description,
  canonical,
  image,
  type = 'website',
  noindex = false,
  // Title and description already built by a shared helper (blogSeo,
  // eventSeo, feedPostSeo): use them as-is, exactly like the server head.
  exactMeta = false,
  keywords = [],
  structuredData = null
}) {
  // Same text as the server-rendered head: static pages use the shared table;
  // other titles get the brand suffix only when it fits in 60 characters
  // (fitSeoTitle), as the server does. Appending it unconditionally made 38
  // titles differ from the server's, many over 60 characters.
  const path = typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') || '/' : '';
  const shared = !noindex && STATIC_PAGE_SEO[path];
  const fullTitle = (() => {
    if (shared) return shared.title;
    if (!title) return siteConfig.defaultTitle;
    if (exactMeta || title.includes('Ellangala')) return title;
    return fitSeoTitle(title, ` | ${siteConfig.name}`);
  })();

  // Same 160-character cut as the server-rendered head.
  const metaDescription = (shared && shared.description)
    || (exactMeta ? description : truncateMetaDescription(description || ''))
    || siteConfig.defaultDescription;
  const canonicalUrl = getCanonicalUrl(canonical || '');
  // A noindex page with no canonical of its own (the 404 page) must not fall
  // back to the home page: that told Google every broken URL duplicates "/".
  const emitCanonical = Boolean(canonical) || !noindex;
  const ogImageUrl = image
    ? (image.startsWith('http') ? image : `${siteConfig.url}${image.startsWith('/') ? image : '/' + image}`)
    : siteConfig.defaultOgImage;

  const keywordString = Array.isArray(keywords) ? keywords.join(', ') : keywords;

  const schemas = Array.isArray(structuredData) ? structuredData : (structuredData ? [structuredData] : []);

  return (
    <Helmet>
      {/* Standard HTML Metadata */}
      <title>{fullTitle}</title>
      <meta name="description" content={metaDescription} />
      {keywordString && <meta name="keywords" content={keywordString} />}
      {emitCanonical && <link rel="canonical" href={canonicalUrl} />}

      {/* Robots Directive */}
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
      )}

      {/* Open Graph / Facebook */}
      <meta property="og:site_name" content={siteConfig.name} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={metaDescription} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:type" content={type} />
      <meta property="og:image" content={ogImageUrl} />
      <meta property="og:locale" content="en_US" />

      {/* Twitter / X Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content={siteConfig.twitterHandle} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={metaDescription} />
      <meta name="twitter:image" content={ogImageUrl} />

      {/* JSON-LD Structured Data */}
      {schemas.map((schema, index) => (
        <script key={index} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
}
