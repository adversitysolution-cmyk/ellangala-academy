import { siteConfig } from '../../src/seo/siteConfig.js';
import { getStore, getDbProducts } from '../db/store.js';
import { shopContent } from '../../src/contents/shop.content.js';
import { programsData } from '../../src/contents/programsData.content.js';
import { blogContent } from '../../src/contents/blog.content.js';
import { getCommunityPosts } from '../db/communityStore.js';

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
  if (!dateVal) return new Date().toISOString().split('T')[0];
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return new Date().toISOString().split('T')[0];
    return d.toISOString().split('T')[0];
  } catch {
    return new Date().toISOString().split('T')[0];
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
    const lastmod = u.lastmod ? `\n    <lastmod>${escapeXml(formatIsoDate(u.lastmod))}</lastmod>` : '';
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
  const nowIso = new Date().toISOString();

  // 1. Core Primary Static Routes — canonical URLs only. /shop, /insights,
  // /resources/meditation and /about/approach are duplicate-content aliases
  // that now 301 to their canonical (/resources, /blog, /meditation, /about)
  // so they must not appear here too.
  const staticRoutes = [
    { loc: `${baseDomain}/`, priority: '1.0', changefreq: 'daily', lastmod: nowIso },
    { loc: `${baseDomain}/founder`, priority: '0.95', changefreq: 'weekly', lastmod: nowIso },
    { loc: `${baseDomain}/research`, priority: '0.9', changefreq: 'monthly', lastmod: nowIso },
    { loc: `${baseDomain}/about`, priority: '0.85', changefreq: 'monthly', lastmod: nowIso },
    { loc: `${baseDomain}/positive-workshops`, priority: '0.9', changefreq: 'weekly', lastmod: nowIso },
    { loc: `${baseDomain}/positive-mentoring`, priority: '0.9', changefreq: 'weekly', lastmod: nowIso },
    { loc: `${baseDomain}/mindgym`, priority: '0.9', changefreq: 'weekly', lastmod: nowIso },
    { loc: `${baseDomain}/mindgym/app`, priority: '0.85', changefreq: 'monthly', lastmod: nowIso },
    { loc: `${baseDomain}/resources`, priority: '0.9', changefreq: 'weekly', lastmod: nowIso },
    { loc: `${baseDomain}/videos`, priority: '0.8', changefreq: 'weekly', lastmod: nowIso },
    { loc: `${baseDomain}/meditation`, priority: '0.8', changefreq: 'weekly', lastmod: nowIso },
    { loc: `${baseDomain}/free-resources`, priority: '0.8', changefreq: 'weekly', lastmod: nowIso },
    { loc: `${baseDomain}/events`, priority: '0.9', changefreq: 'daily', lastmod: nowIso },
    { loc: `${baseDomain}/feed`, priority: '0.9', changefreq: 'daily', lastmod: nowIso },
    { loc: `${baseDomain}/blog`, priority: '0.85', changefreq: 'weekly', lastmod: nowIso },
    { loc: `${baseDomain}/contact`, priority: '0.8', changefreq: 'monthly', lastmod: nowIso },
    { loc: `${baseDomain}/faq`, priority: '0.7', changefreq: 'monthly', lastmod: nowIso },
    { loc: `${baseDomain}/verify-certificate`, priority: '0.7', changefreq: 'monthly', lastmod: nowIso },
    { loc: `${baseDomain}/privacy-policy`, priority: '0.3', changefreq: 'yearly', lastmod: nowIso },
    { loc: `${baseDomain}/terms`, priority: '0.3', changefreq: 'yearly', lastmod: nowIso },
    { loc: `${baseDomain}/refund-policy`, priority: '0.3', changefreq: 'yearly', lastmod: nowIso },
    { loc: `${baseDomain}/shipping-policy`, priority: '0.3', changefreq: 'yearly', lastmod: nowIso }
  ];

  // 2. Program Details Routes — workshop-type programs live under /programs/,
  // mentoring-type programs under /mentoring/ (matches the actual internal
  // links in ServiceSidebar and the self-referencing canonical each page sets).
  const programRoutes = Object.values(programsData || {}).map(program => ({
    loc: `${baseDomain}/${program.type === 'mentoring' ? 'mentoring' : 'programs'}/${program.slug}`,
    changefreq: 'monthly',
    priority: '0.85',
    lastmod: nowIso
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
    if (prod.status && prod.status !== 'published') continue;
    seenProductIds.add(prod.id);
    productRoutes.push({
      loc: `${baseDomain}/shop/${prod.id}`,
      changefreq: 'monthly',
      priority: '0.8',
      lastmod: prod.updatedAt || prod.createdAt || nowIso
    });
  }
  for (const prod of (shopContent?.shop?.products || [])) {
    if (seenProductIds.has(prod.id)) continue;
    productRoutes.push({
      loc: `${baseDomain}/shop/${prod.id}`,
      changefreq: 'monthly',
      priority: '0.8',
      lastmod: nowIso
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
      lastmod: e.updatedAt || e.publishedAt || e.createdAt || e.date || nowIso,
      changefreq: 'weekly',
      priority: '0.85'
    }));

    const publishedBlogs = blogs.filter(b => b.status === 'published' && b.seo?.noindex !== true);
    blogUrls = publishedBlogs.map(b => ({
      loc: `${baseDomain}/blog/${b.slug || b.id}`,
      lastmod: b.updatedAt || b.publishedAt || b.createdAt || nowIso,
      changefreq: 'weekly',
      priority: '0.85'
    }));
  } catch (err) {
    console.warn('⚠️ Sitemap generator using static fallback for events/blogs:', err.message);
  }

  // 4b. Dynamic Community Posts from DB / Store
  try {
    const commData = await getCommunityPosts({ limit: 100, status: 'published' });
    const posts = commData?.posts || [];
    communityUrls = posts.map(p => ({
      loc: `${baseDomain}/feed/posts/${p.slug || p.id}`,
      lastmod: p.updatedAt || p.publishedAt || p.createdAt || nowIso,
      changefreq: 'weekly',
      priority: '0.85'
    }));
  } catch (err) {
    console.warn('⚠️ Sitemap generator community posts fallback:', err.message);
  }

  // 5. Fallback Static Blogs if DB has no blogs
  if (blogUrls.length === 0 && blogContent?.list?.posts) {
    blogUrls = blogContent.list.posts.map(post => ({
      loc: `${baseDomain}/blog/${post.slug || post.id}`,
      changefreq: 'weekly',
      priority: '0.85',
      lastmod: nowIso
    }));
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
