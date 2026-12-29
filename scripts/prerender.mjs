import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { prepareUploadedCardImages } from './prepare-card-images.mjs';
import { siteConfig } from '../src/seo/siteConfig.js';
import { preloadKannadaFont } from '../server/lib/kannadaFontPreload.js';

const rootDir = path.resolve(import.meta.dirname, '..');
const distDir = path.resolve(rootDir, process.env.ACADEMY_DIST_DIR || 'dist');
const port = process.env.PRERENDER_PORT || '8099';
const baseUrl = `http://127.0.0.1:${port}`;
const contentRegion = /(?<=<!-- PAGE_CONTENT -->)[\s\S]*?(?=<!-- \/PAGE_CONTENT -->)/;
const requiredRoutes = [
  '/', '/about', '/founder', '/research', '/positive-workshops', '/positive-mentoring',
  '/mindgym', '/mindgym/app', '/resources', '/free-resources', '/videos', '/meditation',
  '/events', '/blog', '/faq', '/contact', '/privacy-policy', '/terms', '/refund-policy',
  '/shipping-policy'
];
const asyncLists = new Set(['/events', '/blog', '/resources']);
const resizedCardDirectories = new Map([
  ['/resources', 'books'],
  ['/positive-mentoring', 'programs'],
  ['/positive-workshops', 'programs']
]);
const detailRoute = /^\/(programs|mentoring|mindgym|blog|events|shop)\/[A-Za-z0-9_-]+$/;

async function waitForServer(server) {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null || server.signalCode !== null) {
      throw new Error('Prerender server exited during startup.');
    }
    const response = await fetch(`${baseUrl}/robots.txt`, { signal: AbortSignal.timeout(1000) }).catch(() => null);
    if (response?.ok) return;
    await delay(300);
  }
  throw new Error('Prerender server did not start.');
}

async function getRoutes() {
  const response = await fetch(`${baseUrl}/sitemap.xml`, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Sitemap returned HTTP ${response.status}`);
  const xml = await response.text();
  const details = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => new URL(match[1]))
    .filter((url) => url.origin === siteConfig.url && detailRoute.test(url.pathname))
    .map((url) => url.pathname);
  return [...new Set([...requiredRoutes, ...details])];
}

// The server already puts each page's JSON-LD in <head>; React renders the
// same blocks again inside the page, so snapshots carried every schema twice.
// Drop a body block only when an identical one is in the server head, so
// schema that only the client adds is kept.
const jsonLdBlock = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;
function canonicalJson(text) {
  try { return JSON.stringify(JSON.parse(text)); } catch { return null; }
}
function dropDuplicateJsonLd(initialHtml, content) {
  const head = initialHtml.split(/<\/head>/i)[0];
  const inHead = new Set([...head.matchAll(jsonLdBlock)].map((m) => canonicalJson(m[1])).filter(Boolean));
  return content.replace(jsonLdBlock, (block, json) => (inHead.has(canonicalJson(json)) ? '' : block));
}

async function snapshot(page, route) {
  const url = `${baseUrl}${route}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Page returned HTTP ${response.status}`);
  const initialHtml = await response.text();
  if (!contentRegion.test(initialHtml) || response.url !== url) {
    throw new Error('Expected a canonical page with a snapshot insertion point.');
  }

  const renderedResponse = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
  if (!renderedResponse?.ok()) throw new Error(`Browser received HTTP ${renderedResponse?.status()}`);
  const main = page.locator('#root .page-wrapper');
  await main.waitFor({ state: 'attached', timeout: 10000 });
  if (asyncLists.has(route)) {
    await main.locator('[data-prerender-ready="true"]').waitFor({ state: 'attached', timeout: 10000 });
  }
  // Blog posts: wait for the suggested-posts sidebar to load the full post
  // list, so the snapshot links to every current post (it already renders the
  // built-in ones, so a timeout here still leaves useful links).
  if (route.startsWith('/blog/')) {
    await main.locator('.sidebar__post-list[data-prerender-ready="true"]')
      .waitFor({ state: 'attached', timeout: 10000 }).catch(() => {});
  }
  const cardDirectory = resizedCardDirectories.get(route);
  if (cardDirectory) {
    await main.locator(`img[srcset*="/assets/card-images/${cardDirectory}/"]`).first()
      .waitFor({ state: 'attached', timeout: 10000 });
  }

  const rendered = await page.evaluate(() => ({
    content: document.getElementById('root').innerHTML,
    canonical: document.querySelector('link[rel="canonical"]')?.href,
    robots: document.querySelector('meta[name="robots"]')?.content,
    headings: [...document.querySelectorAll('#root h1, #root h2')].map((element) => element.textContent.trim())
  }));

  if (rendered.canonical !== `${siteConfig.url}${route}` || rendered.robots?.includes('noindex')
      || !rendered.headings.some(Boolean) || rendered.content.includes('class="page-summary"')) {
    throw new Error('Missing page content or the expected indexable canonical.');
  }

  const output = path.join(distDir, 'prerendered', route, 'index.html');
  await fs.mkdir(path.dirname(output), { recursive: true });
  const html = initialHtml.replace(contentRegion, () => dropDuplicateJsonLd(initialHtml, rendered.content));
  await fs.writeFile(output, preloadKannadaFont(html, rendered.content), 'utf8');
}

async function launchBrowser() {
  const executablePath = process.env.PRERENDER_CHROMIUM_PATH || undefined;
  const args = ['--no-sandbox'];
  if (executablePath || process.env.PRERENDER_BUNDLED_CHROMIUM !== '1') {
    return chromium.launch({ executablePath, args });
  }

  // Use the headless shell and its packaged NSS libraries on the deployment host.
  const { inflate } = await import('@sparticuz/chromium');
  const entry = fileURLToPath(import.meta.resolve('@sparticuz/chromium'));
  const bin = path.resolve(path.dirname(entry), '..', 'bin');
  const [shell, libraries, fonts] = await Promise.all(
    ['chromium.br', 'al2023.tar.br', 'fonts.tar.br'].map((name) => inflate(path.join(bin, name)))
  );
  // The packaged fonts.conf points at /tmp/fonts. Deploys extract to a release-specific directory.
  await fs.writeFile(path.join(fonts, 'fonts.conf'), `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <dir prefix="relative">fonts</dir>
  <cachedir prefix="xdg">fontconfig</cachedir>
</fontconfig>
`);
  return chromium.launch({
    executablePath: shell,
    args: [...args, '--disable-gpu', '--disable-webgl', '--disable-software-rasterizer'],
    env: {
      ...process.env,
      FONTCONFIG_PATH: fonts,
      XDG_CACHE_HOME: path.join(fonts, 'cache'),
      LD_LIBRARY_PATH: [path.join(libraries, 'lib'), process.env.LD_LIBRARY_PATH].filter(Boolean).join(':')
    }
  });
}

async function main() {
  await fs.access(path.join(distDir, 'index.html'));
  await prepareUploadedCardImages(path.join(rootDir, 'server', 'uploads'));
  const hasEnvFile = await fs.access(path.join(rootDir, '.env')).then(() => true, () => false);
  const nodeArgs = hasEnvFile ? ['--env-file=.env'] : [];
  const server = spawn(process.execPath, [...nodeArgs, 'server/index.js'], {
    cwd: rootDir,
    env: { ...process.env, PORT: port, ACADEMY_DIST_DIR: distDir, ACADEMY_PRERENDER: '1' },
    stdio: ['ignore', 'ignore', 'inherit']
  });

  let browser;
  try {
    await waitForServer(server);
    const routes = await getRoutes();
    browser = await launchBrowser();
    const page = await browser.newPage();
    await page.addInitScript(() => { window.__PRERENDER__ = true; });
    await page.route('**/*', async (requestRoute) => {
      const request = requestRoute.request();
      // Avoid image downloads without triggering onError handlers that replace responsive sources.
      if (request.resourceType() === 'image') {
        await requestRoute.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>'
        });
      } else if (new URL(request.url()).origin !== baseUrl || ['font', 'media'].includes(request.resourceType())) {
        await requestRoute.abort();
      } else {
        await requestRoute.continue();
      }
    });

    const failures = [];
    for (const route of routes) {
      try {
        await snapshot(page, route);
        console.log(`Prerendered ${route}`);
      } catch (error) {
        if (!browser.isConnected()) throw error;
        console.warn(`Could not prerender ${route}: ${error.message}`);
        if (requiredRoutes.includes(route)) failures.push(route);
      }
    }
    if (failures.length) throw new Error(`Required snapshots failed: ${failures.join(', ')}`);
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
}

main().catch((error) => {
  console.error('Prerender failed:', error);
  process.exitCode = 1;
});
