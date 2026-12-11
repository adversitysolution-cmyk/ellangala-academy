// Pre-rendering rollout (task #20 of the SEO/AEO/GEO audit): captures a
// static HTML snapshot of every public route so crawlers that don't
// execute JS (or cap JS execution) see full page content, not just an
// empty SPA shell. Events (the one DB-backed, admin-editable content type)
// are fetched live from the running server rather than a static content
// file, and are additionally invalidated on-demand by eventsApi.js's admin
// save/delete/publish handlers — see the comment there — so an edit is
// never served as a stale snapshot; it just falls back to the normal
// dynamic path until the next time this script runs.
//
// Snapshots are captured with window.__PRERENDER__ set, which makes
// useUterpyPlugins skip jQuery plugin init (see that file for why) so the
// captured HTML is pure React/Helmet output and hydrates cleanly.
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { programsData } from '../src/contents/programsData.content.js';
import { blogContent } from '../src/contents/blog.content.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const PORT = process.env.PRERENDER_PORT || 8099;
const BASE_URL = `http://localhost:${PORT}`;

const STATIC_ROUTES = [
  '/', '/about', '/founder', '/research',
  '/positive-workshops', '/positive-mentoring',
  '/mindgym', '/mindgym/app',
  // /resources is the canonical shop listing (nav-linked, sitemap-listed);
  // /shop is a legacy alias that self-canonicalizes to /resources, so it's
  // not worth a separate prerendered snapshot.
  '/resources', '/free-resources', '/videos', '/faq', '/contact',
  '/privacy-policy', '/terms', '/refund-policy',
];

function getStaticRoutes() {
  const programRoutes = Object.values(programsData).map((p) =>
    p.type === 'workshop' ? `/programs/${p.slug}` : `/mentoring/${p.slug}`
  );
  const blogRoutes = ['/blog', ...(blogContent?.list?.posts || []).map((p) => `/blog/${p.slug || p.id}`)];
  return [...STATIC_ROUTES, ...programRoutes, ...blogRoutes];
}

async function getEventRoutes(baseUrl) {
  try {
    const res = await fetch(`${baseUrl}/api/events`); // published events only (default filter)
    const events = await res.json();
    return ['/events', ...events.map((e) => `/events/${e.id}`)];
  } catch (err) {
    console.warn('Could not fetch events for prerendering, skipping:', err.message);
    return ['/events'];
  }
}

// Products are DB-backed (admin product editor writes to the `products`
// table — see productsApi.js), so this fetches the live, merged catalog
// (DB + static seed fallback) via the same endpoint the Shop page uses,
// instead of reading only the static seed file and missing admin-added books.
async function getProductRoutes(baseUrl) {
  try {
    const res = await fetch(`${baseUrl}/api/products`);
    const products = await res.json();
    return products.map((p) => `/shop/${p.id}`);
  } catch (err) {
    console.warn('Could not fetch products for prerendering, skipping:', err.message);
    return [];
  }
}

function waitForServer(url, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tryOnce = () => {
      fetch(url)
        .then(() => resolve())
        .catch(() => {
          if (Date.now() - start > timeoutMs) {
            reject(new Error(`Server did not become ready within ${timeoutMs}ms`));
          } else {
            setTimeout(tryOnce, 300);
          }
        });
    };
    tryOnce();
  });
}

async function main() {
  if (!fs.existsSync(distDir)) {
    console.error('dist/ not found — run `npm run build` first.');
    process.exit(1);
  }

  const server = spawn('node', ['server/index.js'], {
    cwd: rootDir,
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'pipe',
  });
  server.stdout.on('data', () => {});
  server.stderr.on('data', (d) => process.stderr.write(d));

  let browser;
  try {
    await waitForServer(BASE_URL);

    const routes = [...getStaticRoutes(), ...(await getEventRoutes(BASE_URL)), ...(await getProductRoutes(BASE_URL))];
    console.log(`Prerendering ${routes.length} route(s)...`);

    // Reuses a pre-installed Chromium if the environment provides one
    // (avoids requiring a `playwright install` step in every environment);
    // otherwise falls back to Playwright's own managed browser, which must
    // be installed separately via `npx playwright install chromium`.
    const prebuiltChromium = '/opt/pw-browsers/chromium';
    const launchOptions = { headless: true, args: ['--no-sandbox'] };
    if (fs.existsSync(prebuiltChromium)) {
      launchOptions.executablePath = prebuiltChromium;
    }
    browser = await chromium.launch(launchOptions);
    const page = await browser.newPage();
    await page.addInitScript(() => {
      window.__PRERENDER__ = true;
    });

    for (const route of routes) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
      const html = await page.evaluate(() => '<!doctype html>\n' + document.documentElement.outerHTML);

      const outPath = path.join(distDir, 'prerendered', route, 'index.html');
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, html, 'utf-8');
      console.log(`  ✓ ${route}`);
    }

    console.log(`Done. Snapshots written to dist/prerendered/`);
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
}

main().catch((err) => {
  console.error('Prerender failed:', err);
  process.exit(1);
});
