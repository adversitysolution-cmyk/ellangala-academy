import { siteConfig } from '../../src/seo/siteConfig.js';
import { getStore, getDbProducts } from '../db/store.js';
import { shopContent } from '../../src/contents/shop.content.js';
import { programsData } from '../../src/contents/programsData.content.js';
import { blogContent } from '../../src/contents/blog.content.js';
import { getCommunityPosts } from '../db/communityStore.js';
import { feedPostSeo } from '../../src/seo/seoTextHelpers.js';

let cachedXml = null;
let lastCacheTime = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes cache

export function escapeXml(unsafe = '') {
  if (typeof unsafe !== 'string') return '';
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function formatIsoDate(dateVal) {
  if (!dateVal) return null;
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return null;
    return d.toISOString().split('T')[0];
  } catch {
    return null;
  }
}

export function invalidateSitemapCache() {
  cachedXml = null;
  lastCacheTime = 0;
  console.log('🔄 Sitemap cache invalidated on content mutation');
}

export function generateSitemapXml(urls = []) {
  const seenUrls = new Set();
  const uniqueUrlNodes = [];

  for (const u of urls) {
    if (!u.loc || seenUrls.has(u.loc)) continue;
    seenUrls.add(u.loc);

    const loc = escapeXml(u.loc);
    const date = formatIsoDate(u.lastmod);
    const lastmod = date ? `\n    <lastmod>${escapeXml(date)}</lastmod>` : '';
    const changefreq = u.changefreq ? `\n    <changefreq>${escapeXml(u.changefreq)}</changefreq>` : '';
    const priority = u.priority ? `\n    <priority>${escapeXml(u.priority)}</priority>` : '';

    uniqueUrlNodes.push(`  <url>\n    <loc>${loc}</loc>${lastmod}${changefreq}${priority}\n  </url>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${uniqueUrlNodes.join('\n')}\n</urlset>`;
}

export async function getDynamicSitemapXml() {
  const now = Date.now();
  if (cachedXml && (now - lastCacheTime < CACHE_TTL_MS)) {
    return cachedXml;
  }

  const baseDomain = siteConfig.url || 'https://ellangala.com';

  // 1. Core Primary Static Routes — canonical URLs only. /shop, /insights,
  // /resources/meditation and /about/approach are duplicate-content aliases
  // that now 301 to their canonical (/resources, /blog, /meditation, /about)
  // so they must not appear here too.
  // Omit lastmod for routes without a known content update date.
  const staticRoutes = [
    { loc: `${baseDomain}/`, priority: '1.0', changefreq: 'daily' },
    { loc: `${baseDomain}/founder`, priority: '0.95', changefreq: 'weekly' },
    { loc: `${baseDomain}/research`, priority: '0.9', changefreq: 'monthly' },
    { loc: `${baseDomain}/about`, priority: '0.85', changefreq: 'monthly' },
    { loc: `${baseDomain}/positive-workshops`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${baseDomain}/positive-mentoring`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${baseDomain}/mindgym`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${baseDomain}/mindgym/app`, priority: '0.85', changefreq: 'monthly' },
    // Real MindGym service pages linked from the main menu; they were missing
    // here, so they were never prerendered and crawlers got an empty shell.
    { loc: `${baseDomain}/mindgym/mind-gym`, priority: '0.8', changefreq: 'monthly' },
    { loc: `${baseDomain}/mindgym/toolkit`, priority: '0.8', changefreq: 'monthly' },
    { loc: `${baseDomain}/resources`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${baseDomain}/videos`, priority: '0.8', changefreq: 'weekly' },
    { loc: `${baseDomain}/meditation`, priority: '0.8', changefreq: 'weekly' },
    { loc: `${baseDomain}/free-resources`, priority: '0.8', changefreq: 'weekly' },
    // The two free workbook PDFs are the site's top search landing pages
    // (Search Console, Dec 2026); list them so recrawls stay prompt.
    { loc: `${baseDomain}/assets/pdfs/bhagavad-gita-for-meaningful-life-english.pdf`, priority: '0.7', changefreq: 'yearly' },
    { loc: `${baseDomain}/assets/pdfs/bhagavad-gita-for-meaningful-life-kannada.pdf`, priority: '0.7', changefreq: 'yearly' },
    { loc: `${baseDomain}/events`, priority: '0.9', changefreq: 'daily' },
    { loc: `${baseDomain}/feed`, priority: '0.9', changefreq: 'daily' },
    { loc: `${baseDomain}/blog`, priority: '0.85', changefreq: 'weekly' },
    { loc: `${baseDomain}/contact`, priority: '0.8', changefreq: 'monthly' },
    { loc: `${baseDomain}/faq`, priority: '0.7', changefreq: 'monthly' },
    { loc: `${baseDomain}/verify-certificate`, priority: '0.7', changefreq: 'monthly' },
    { loc: `${baseDomain}/privacy-policy`, priority: '0.3', changefreq: 'yearly' },
    { loc: `${baseDomain}/terms`, priority: '0.3', changefreq: 'yearly' },
    { loc: `${baseDomain}/refund-policy`, priority: '0.3', changefreq: 'yearly' },
    { loc: `${baseDomain}/shipping-policy`, priority: '0.3', changefreq: 'yearly' }
  ];

  // 2. Program Details Routes — workshop-type programs live under /programs/,
  // mentoring-type programs under /mentoring/ (matches the actual internal
  // links in ServiceSidebar and the self-referencing canonical each page sets).
  const programRoutes = Object.values(programsData || {}).map(program => ({
    loc: `${baseDomain}/${program.type === 'mentoring' ? 'mentoring' : 'programs'}/${program.slug}`,
    changefreq: 'monthly',
    priority: '0.85'
  }));

  // 3. Shop & Book Products Routes. The admin product editor writes to the
  // `products` DB table (see productsApi.js), so the DB is the source of
  // truth; shop.content.js is only the original seed list and must be a
  // fallback here, not the only source, or admin-added/edited products never
  // reach the sitemap.
  let dbProducts = [];
  try {
    dbProducts = await getDbProducts();
  } catch (err) {
    console.warn('⚠️ Sitemap generator using static fallback for products:', err.message);
  }
  const seenProductIds = new Set();
  const productRoutes = [];
  for (const prod of dbProducts) {
    seenProductIds.add(prod.id);
    if (prod.status && prod.status !== 'published') continue;
    productRoutes.push({
      loc: `${baseDomain}/shop/${prod.id}`,
      changefreq: 'monthly',
      priority: '0.8',
      lastmod: prod.updatedAt || prod.createdAt
    });
  }
  for (const prod of (shopContent?.shop?.products || [])) {
    if (seenProductIds.has(prod.id)) continue;
    productRoutes.push({
      loc: `${baseDomain}/shop/${prod.id}`,
      changefreq: 'monthly',
      priority: '0.8'
    });
  }

  // 4. Dynamic Published Events from DB
  let eventUrls = [];
  let blogUrls = [];
  let communityUrls = [];

  try {
    const store = await getStore();
    const events = store.events || [];
    const blogs = store.blogs || [];

    const publishedEvents = events.filter(e => e.status === 'published' && e.seo?.noindex !== true);
    eventUrls = publishedEvents.map(e => ({
      loc: `${baseDomain}/events/${e.id}`,
      lastmod: e.updatedAt || e.publishedAt || e.createdAt,
      changefreq: 'weekly',
      priority: '0.85'
    }));

    const publishedBlogs = blogs.filter(b => b.status === 'published' && b.seo?.noindex !== true);
    blogUrls = publishedBlogs.map(b => ({
      loc: `${baseDomain}/blog/${b.slug || b.id}`,
      lastmod: b.updatedAt || b.publishedAt || b.createdAt,
      changefreq: 'weekly',
      priority: '0.85'
    }));
  } catch (err) {
    console.warn('⚠️ Sitemap generator using static fallback for events/blogs:', err.message);
  }

  // 4b. Dynamic Community Posts from DB / Store
  try {
    const commData = await getCommunityPosts({ limit: 100, status: 'published' });
    // Short status-style posts are noindex (feedPostSeo), so keep them out
    // of the sitemap too: listing a noindex URL sends crawlers mixed signals.
    const posts = (commData?.posts || []).filter((p) => !feedPostSeo(p).noindex);
    communityUrls = posts.map(p => ({
      loc: `${baseDomain}/feed/posts/${p.slug || p.id}`,
      lastmod: p.updatedAt || p.publishedAt || p.createdAt,
      changefreq: 'weekly',
      priority: '0.85'
    }));
  } catch (err) {
    console.warn('⚠️ Sitemap generator community posts fallback:', err.message);
  }

  // 5. Built-in blog posts (src/contents/blog.content.js). The blog merges
  // these with DB posts, so any not already in the DB must be listed too.
  const listedBlogUrls = new Set(blogUrls.map((u) => u.loc));
  for (const post of blogContent?.list?.posts || []) {
    const loc = `${baseDomain}/blog/${post.slug || post.id}`;
    if (listedBlogUrls.has(loc)) continue;
    listedBlogUrls.add(loc);
    blogUrls.push({
      loc,
      lastmod: post.updatedAt || post.publishedAt,
      changefreq: 'weekly',
      priority: '0.85'
    });
  }

  const allUrls = [
    ...staticRoutes,
    ...programRoutes,
    ...productRoutes,
    ...eventUrls,
    ...blogUrls,
    ...communityUrls
  ];

  cachedXml = generateSitemapXml(allUrls);
  lastCacheTime = now;

  return cachedXml;
}
