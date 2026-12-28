import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import eventsApi from './routes/eventsApi.js';
import blogsApi from './routes/blogsApi.js';
import ordersApi from './routes/ordersApi.js';
import productsApi from './routes/productsApi.js';
import enrollmentsApi from './routes/enrollmentsApi.js';
import paymentsApi from './routes/paymentsApi.js';
import couponsApi from './routes/couponsApi.js';
import contactApi from './routes/contactApi.js';
import adminAuthApi from './routes/adminAuthApi.js';
import uploadApi, { uploadsDir } from './routes/uploadApi.js';
import { optimizedUploadImages } from './lib/optimizedImages.js';
import certificatesApi from './routes/certificatesApi.js';
import communityApi from './routes/communityApi.js';
import notificationsApi from './routes/notificationsApi.js';
import adminUsersApi from './routes/adminUsersApi.js';
import qrLinksApi from './routes/qrLinksApi.js';
import qrRedirectRoute from './routes/qrRedirectRoute.js';
import sitemapRoute from './routes/sitemapRoute.js';
import { canonicalRedirects } from './lib/canonicalRedirects.js';
import { requireAdminAuth } from './middleware/adminAuth.js';
import { applySecurityHeaders, isAllowedOrigin, requireSameOriginWrite } from './middleware/siteSecurity.js';
import { rateLimit } from './lib/rateLimit.js';
import { ensureSchema, getDbProductById } from './db/store.js';
import { shopContent } from '../src/contents/shop.content.js';
import { ensureCommunitySchema } from './db/communityStore.js';
import { startCertificateWorker } from './lib/certificateWorker.js';
import { resolvePageMetadata, buildHeadTagsHtml, buildPageSummaryHtml } from './lib/pageMetadataResolver.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const app = express();
const PORT = process.env.PORT || 8080;
const isPrerender = process.env.ACADEMY_PRERENDER === '1';

app.disable('x-powered-by');
// nginx on the same host proxies to us over loopback: trust its
// X-Forwarded-For so req.ip (used by the rate limiters) is the real visitor,
// not 127.0.0.1 for everyone. Only loopback is trusted, so it can't be spoofed
// from outside.
app.set('trust proxy', 'loopback');
app.use(applySecurityHeaders);
app.use('/api', cors({
  origin: (origin, done) => done(null, Boolean(origin && isAllowedOrigin(origin)))
}));
app.use('/api/admin', requireSameOriginWrite);
app.use(['/login', '/admin'], (_req, res, next) => {
  res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});
// Keep the raw body: the Razorpay webhook signature is computed over it.
app.use(express.json({ verify: (req, _res, buf) => { req.rawBody = buf; } }));

// 1. API Endpoints (always uncached)
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});
const publicWriteLimiter = rateLimit({ windowMs: 60_000, max: 30 });
app.use('/api', (req, res, next) => {
  if (req.method !== 'POST' || req.path === '/payments/razorpay/webhook'
    || req.path.startsWith('/admin/')) return next();
  return publicWriteLimiter(req, res, next);
});

app.use('/api', adminAuthApi); // POST /api/admin/login (public)
app.use('/api/admin', requireAdminAuth); // everything else under /api/admin/* requires a session
app.use('/api', eventsApi);
app.use('/api', blogsApi);
app.use('/api', ordersApi);
app.use('/api', productsApi);
app.use('/api', enrollmentsApi);
app.use('/api', paymentsApi);
app.use('/api', couponsApi);
app.use('/api', contactApi);
app.use('/api', uploadApi);
app.use('/api', certificatesApi);
app.use('/api', communityApi);
app.use('/api', notificationsApi);
app.use('/api', adminUsersApi);
app.use('/api', qrLinksApi);

// 2. Dynamic Sitemap Endpoint (Handled BEFORE SPA catch-all)
app.use('/', sitemapRoute);

// Permanent QR-code redirect links: GET /q/:slug (Handled BEFORE SPA catch-all)
app.use('/', qrRedirectRoute);

// 3. Permanent (301) Redirects for Legacy / Old WordPress & Team URLs
const legacyRedirects = [
  { pattern: /^\/our-team(\/.*)?$/i, target: '/founder' },
  { pattern: /^\/team\/mr-naveen-ellangala(\/.*)?$/i, target: '/founder' },
  { pattern: /^\/team\/dr-naveen-ellangala(\/.*)?$/i, target: '/founder' },
  { pattern: /^\/team\/naveen-ellangala(\/.*)?$/i, target: '/founder' },
  { pattern: /^\/mr-naveen-ellangala(\/.*)?$/i, target: '/founder' },
  { pattern: /^\/dr-naveen-ellangala(\/.*)?$/i, target: '/founder' },
  { pattern: /^\/naveen-ellangala(\/.*)?$/i, target: '/founder' },
  { pattern: /^\/about\/founder(\/.*)?$/i, target: '/founder' },
  { pattern: /^\/about\/dr-naveen-ellangala(\/.*)?$/i, target: '/founder' },
  { pattern: /^\/about\/naveen-ellangala(\/.*)?$/i, target: '/founder' },
  { pattern: /^\/founder\.html$/i, target: '/founder' },
  // Old WordPress site structure (404s surfaced in Search Console after migration)
  { pattern: /^\/about\/approach(\/.*)?$/i, target: '/about' },
  { pattern: /^\/collabs(\/.*)?$/i, target: '/' },
  { pattern: /^\/events\/-\/?$/i, target: '/events' },
  // More old WordPress URLs found carrying real ranking signal in Search
  // Console (clicks/impressions on the old URL) that currently redirect
  // only via the generic trailing-slash strip below, which lands on a
  // path with no matching route and 404s — losing that signal instead of
  // transferring it to the real modern page.
  { pattern: /^\/about-us(\/.*)?$/i, target: '/about' },
  { pattern: /^\/contact-us(\/.*)?$/i, target: '/contact' },
  { pattern: /^\/our-services(\/.*)?$/i, target: '/positive-workshops' },
  { pattern: /^\/media(\/.*)?$/i, target: '/' },
  { pattern: /^\/services\/positive-psychology-for-a-meaningful-life(\/.*)?$/i, target: '/programs/positive-psychology-meaningful-life' },
  { pattern: /^\/services\/goal-setting-study-skills(\/.*)?$/i, target: '/shop/goal-setting-study-skills' },
  { pattern: /^\/services\/parenting-positive-parenting(\/.*)?$/i, target: '/programs/positive-parenting' },
  { pattern: /^\/services\/self-care(\/.*)?$/i, target: '/shop/self-care' },
  { pattern: /^\/services\/nane-nanna-shilpi(\/.*)?$/i, target: '/shop/naane-nanna-shilpi' },
  { pattern: /^\/services\/mind-reprogramming(\/.*)?$/i, target: '/shop/mind-reprogramming-workbook' },
  { pattern: /^\/services\/bhagavad-gita-for-purposeful-life(\/.*)?$/i, target: '/programs/bhagavadgita-for-daily-life' },
  { pattern: /^\/services\/ayurahara(\/.*)?$/i, target: '/' },
  // Duplicate-content aliases: each of these renders the same page as its
  // canonical route, so make the alias a real 301 instead of a soft 200
  // that just declares a different <link rel="canonical">.
  { pattern: /^\/shop\/?$/i, target: '/resources' },
  { pattern: /^\/insights\/?$/i, target: '/blog' },
  { pattern: /^\/insights\/([a-zA-Z0-9_-]+)\/?$/i, target: (m) => `/blog/${m[1]}` },
  { pattern: /^\/resources\/meditation\/?$/i, target: '/meditation' }
];

app.use((req, res, next) => {
  const reqPath = req.path;
  for (const r of legacyRedirects) {
    const match = reqPath.match(r.pattern);
    if (match) {
      const target = typeof r.target === 'function' ? r.target(match) : r.target;
      return res.redirect(301, target);
    }
  }
  next();
});

// 3b-2. Legacy query-string product URL (`/shop-details?id=X`, still carrying
// real historical Search Console impressions) -> real `/shop/X`. Previously
// this just rendered a generic page whose canonical pointed back at
// `/shop-details` itself (stripped of the query string a crawler sees as a
// *different* URL with no real content) instead of the actual product page,
// so Google's signal on these never reached the page that should get it.
app.use(async (req, res, next) => {
  if (req.method !== 'GET' || !['/shop-details', '/resources-details'].includes(req.path)) {
    return next();
  }
  const productId = req.query.id;
  if (!productId) return next();

  let product = null;
  try {
    product = await getDbProductById(String(productId));
  } catch (_) {
    product = null;
  }
  if (!product) {
    const needle = String(productId).toLowerCase();
    product = (shopContent?.shop?.products || []).find(
      (p) => p.id?.toLowerCase() === needle || p.slug?.toLowerCase() === needle
    );
  }
  if (product) {
    return res.redirect(301, `/shop/${product.id}`);
  }
  next();
});

// 3b-3. Alias URLs that render another page's content: one-hop 301 to the
// canonical URL (see server/lib/canonicalRedirects.js). Runs before the
// trailing-slash rule so "/workshops/" is one hop, not two.
app.use(canonicalRedirects());

// 3c. Trailing-slash normalization (301): /founder/ -> /founder, /blog-details/x/ -> /blog-details/x
// Keeps one canonical URL per page instead of Google indexing both forms.
app.use((req, res, next) => {
  const reqPath = req.path;
  const isApiOrAsset = reqPath.startsWith('/api/') || reqPath.startsWith('/assets/') || reqPath.startsWith('/uploads/');
  if (req.method === 'GET' && !isApiOrAsset && reqPath.length > 1 && reqPath.endsWith('/')) {
    const stripped = reqPath.replace(/\/+$/, '') || '/';
    const query = req._parsedUrl?.search || '';
    return res.redirect(301, stripped + query);
  }
  next();
});

// Redirect canonical hosts after Express has validated the trusted proxy hop.
app.use((req, res, next) => {
  const host = req.get('host') || '';
  const hostname = req.hostname?.toLowerCase();
  if (hostname === 'www.ellangala.com') {
    return res.redirect(301, `https://ellangala.com${req.originalUrl}`);
  }
  if (process.env.NODE_ENV === 'production' && !req.secure && isAllowedOrigin(`https://${host}`)) {
    return res.redirect(301, `https://${host}${req.originalUrl}`);
  }
  next();
});

// 4. Serve Static Assets from Dist (Production) + persistent uploaded images
const distDir = path.resolve(rootDir, process.env.ACADEMY_DIST_DIR || 'dist');
const publicDir = path.join(rootDir, 'public');
const manifestPath = path.join(distDir, '.vite', 'manifest.json');
let cachedHashedAssetSet = new Set();
let cachedManifestMtime = 0;

function getHashedAssetSet() {
  try {
    if (!fs.existsSync(manifestPath)) {
      cachedHashedAssetSet = new Set();
      cachedManifestMtime = 0;
      return cachedHashedAssetSet;
    }
    const stat = fs.statSync(manifestPath);
    if (stat.mtimeMs !== cachedManifestMtime) {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      const nextSet = new Set();
      for (const entry of Object.values(manifest)) {
        if (entry?.file) nextSet.add(`/${entry.file.replace(/^\/+/, '')}`);
        for (const cssFile of entry?.css || []) nextSet.add(`/${cssFile.replace(/^\/+/, '')}`);
        for (const assetFile of entry?.assets || []) nextSet.add(`/${assetFile.replace(/^\/+/, '')}`);
      }
      cachedHashedAssetSet = nextSet;
      cachedManifestMtime = stat.mtimeMs;
    }
  } catch {
    // Keep last valid set if manifest is briefly unavailable during rebuild
  }
  return cachedHashedAssetSet;
}

const staticDirToServe = fs.existsSync(distDir) ? distDir : publicDir;

// 4a. /assets: long-term immutable ONLY for content-hashed Vite bundles or ?v= versioned assets;
// all other unhashed static assets (images, fonts, vendor files) revalidate via ETag cleanly.
app.use('/assets', express.static(path.join(staticDirToServe, 'assets'), {
  etag: true,
  lastModified: true,
  maxAge: 0,
  setHeaders: (res, filePath) => {
    const req = res.req;
    const reqPath = `/assets${req?.path || ''}`;
    const hasVersionQuery = Boolean(req?.query?.v && /^[a-z0-9_-]{6,}$/i.test(String(req.query.v)));
    const isHashedBundle = getHashedAssetSet().has(reqPath) ||
      (/[/\\]dist[/\\]assets[/\\][^/\\]+$/i.test(filePath) && /-[A-Za-z0-9_-]{8}\.(?:js|mjs|css)$/i.test(filePath));

    if (hasVersionQuery || isHashedBundle) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    }
  }
}));

// Snapshots are served through their canonical routes below.
app.use('/prerendered', (_req, res) => res.sendStatus(404));

// 4b. Root static files in dist (robots.txt, etc.) — index: false ensures `/` goes through dynamic SSR metadata & no-store headers
app.use(express.static(staticDirToServe, {
  index: false,
  etag: true,
  lastModified: true,
  maxAge: 0,
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    }
  }
}));

// Block internal JSON auth/session/profile stores inside uploadsDir from public HTTP access
app.use('/uploads', (req, res, next) => {
  if (!/\.(?:jpe?g|png|webp|gif|mp3|wav|mp4|webm|pdf)$/i.test(req.path)) {
    return res.status(404).end();
  }
  next();
});

// Uploaded PNG/JPG: same URL, smaller WebP for browsers that accept it.
app.use('/uploads', optimizedUploadImages(uploadsDir));

// Upload filenames are unique (timestamp + random), so a URL's content never
// changes: let browsers keep them for 30 days instead of revalidating each view.
app.use('/uploads', express.static(uploadsDir, {
  etag: true,
  lastModified: true,
  maxAge: 0,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=2592000');
  }
}));
// NOTE: certificate PDFs in certificatesDir are deliberately NOT served statically —
// access only via token-gated /api/certificates/file/:token or admin download.

// 5. Dynamic Metadata & SPA Fallback Router (SSR Metadata & Schema Injection)
app.get('*', async (req, res) => {
  if (!req.accepts('html')) {
    return res.status(404).json({ error: 'Not found' });
  }

  // Serve a build-time prerendered snapshot when one exists for this exact
  // path (see scripts/prerender.mjs). Falls through to the SPA shell +
  // head-injection below for every route not yet covered by prerendering.
  if (!isPrerender && Object.keys(req.query).length === 0) {
    const prerenderedRoot = path.join(distDir, 'prerendered');
    const prerenderedPath = path.join(prerenderedRoot, req.path, 'index.html');
    if (prerenderedPath.startsWith(prerenderedRoot + path.sep)) {
      try {
        const snapshot = fs.readFileSync(prerenderedPath, 'utf-8');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        return res.send(snapshot);
      } catch (error) {
        if (error.code !== 'ENOENT') console.warn('Could not read prerendered page:', error.message);
      }
    }
  }

  try {
    const indexPath = fs.existsSync(path.join(distDir, 'index.html'))
      ? path.join(distDir, 'index.html')
      : path.join(rootDir, 'index.html');

    if (!fs.existsSync(indexPath)) {
      return res.status(404).send('Not Found');
    }

    const htmlTemplate = fs.readFileSync(indexPath, 'utf-8');
    const pageMeta = await resolvePageMetadata(req.path);
    const headInjection = buildHeadTagsHtml(pageMeta);

    // Replace the SEO injection block
    let finalHtml = htmlTemplate.replace(/<template id="legacy-page-styles">([\s\S]*?)<\/template>/, '$1');
    const injectionRegex = /<!-- SEO_HEAD_INJECTION -->[\s\S]*?<!-- \/SEO_HEAD_INJECTION -->/;

    if (injectionRegex.test(finalHtml)) {
      finalHtml = finalHtml.replace(injectionRegex, () => headInjection);
    } else {
      // Fallback: insert right after <head>
      finalHtml = finalHtml.replace('<head>', () => `<head>\n    ${headInjection}`);
    }

    finalHtml = finalHtml.replace(
      /(?<=<!-- PAGE_CONTENT -->)[\s\S]*?(?=<!-- \/PAGE_CONTENT -->)/,
      () => buildPageSummaryHtml(pageMeta)
    );

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Vary', 'Accept-Encoding');
    if (pageMeta.is404) {
      res.status(404).send(finalHtml);
    } else {
      res.status(200).send(finalHtml);
    }
  } catch (err) {
    console.error('Error serving dynamic HTML:', err);
    res.status(500).send('Internal Server Error');
  }
});

// 5. Error handler (catches rejected promises forwarded by asyncRouter)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request body.' });
  console.error('Request failed:', err.code || err.name);
  res.status(500).json({ error: 'Internal server error' });
});

// Tests import the app and start their own listener; ACADEMY_NO_LISTEN=1 skips
// the module-level one so nothing hidden keeps the process alive.
if (process.env.ACADEMY_NO_LISTEN !== '1') app.listen({ port: PORT, host: isPrerender ? '127.0.0.1' : undefined }, () => {
  console.log(`🚀 Ellangala’s Academy Server running on http://localhost:${PORT}`);
  console.log(`🌐 Dynamic Sitemap available at http://localhost:${PORT}/sitemap.xml`);

  if (isPrerender) return;

  ensureSchema()
    .then(async () => {
      await ensureCommunitySchema().catch((err) => console.error('Community schema notice:', err.message));
      startCertificateWorker().catch((err) => console.error('Certificate worker failed to start:', err.message));
      console.log('✅ Database schema verified and initialized.');
    })
    .catch((err) => {
      console.warn('⚠️ Database connection notice (server still serving static files & fallback cache):', err.message);
    });
});

export default app;
