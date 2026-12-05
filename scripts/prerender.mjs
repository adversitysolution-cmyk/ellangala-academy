// Stage 1 of the pre-rendering rollout (task #20 of the SEO/AEO/GEO audit):
// captures a static HTML snapshot of each shop product page so crawlers that
// don't execute JS (or cap JS execution) see full page content, not just an
// empty SPA shell. Scoped to shop pages only for this first stage — see the
// plan sent to the user before this branch was started for the full rollout
// (programs, blog, static pages, then events last).
//
// Snapshots are captured with window.__PRERENDER__ set, which makes
// useUterpyPlugins skip jQuery plugin init (see that file for why) so the
// captured HTML is pure React/Helmet output and hydrates cleanly.
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { shopContent } from '../src/contents/shop.content.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const PORT = process.env.PRERENDER_PORT || 8099;
const BASE_URL = `http://localhost:${PORT}`;

function getRoutes() {
  const products = shopContent?.shop?.products || [];
  return products.map((p) => `/shop/${p.id}`);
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

  const routes = getRoutes();
  console.log(`Prerendering ${routes.length} shop route(s)...`);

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
