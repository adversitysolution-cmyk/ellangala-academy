#!/usr/bin/env node
// SEO regression gate (implementation brief §11: T01-T06, T10).
//   node scripts/seo-regression.mjs [baseUrl]      (default http://localhost:8080)
// Checks every sitemap URL, approved alias redirects, unknown routes, robots
// and sitemap hygiene against a running server. Exits non-zero on failure.
import { siteConfig } from '../src/seo/siteConfig.js';

const base = (process.argv[2] || process.env.SEO_BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
const origin = siteConfig.url;
const failures = [];
const passed = { count: 0 };
const fail = (id, url, msg) => failures.push(`${id} ${url}: ${msg}`);
const ok = () => { passed.count++; };
const local = (u) => u.replace(origin, base);
const get = (u, accept = 'text/html') => fetch(local(u), { redirect: 'manual', headers: { Accept: accept } });

// Approved one-hop redirects (server/lib/canonicalRedirects.js + legacy map).
const REDIRECTS = [
  ['/workshops', '/positive-workshops'],
  ['/mentoring', '/positive-mentoring'],
  ['/1-on-1-mentoring', '/positive-mentoring'],
  ['/mind-gym-programs', '/mindgym'],
  ['/doctoral-research', '/research'],
  ['/blog-details', '/blog'],
  ['/resources/videos', '/videos'],
  ['/resources/free-downloads', '/free-resources'],
  ['/resources/meditation', '/meditation'],
  ['/services-details', '/mindgym/mind-gym'],
  ['/shop-details', '/resources'],
  ['/shop-details/mind-your-mind', '/shop/mind-your-mind'],
  ['/resources/mind-your-mind', '/shop/mind-your-mind'],
  ['/services/positive-parenting', '/programs/positive-parenting'],
  ['/mentoring/positive-parenting', '/programs/positive-parenting'],
  ['/programs/student-mentoring', '/mentoring/student-mentoring'],
  ['/community', '/feed'],
  ['/insights', '/blog'],
  ['/shop', '/resources'],
  ['/index.html', '/'],
  ['/about-us', '/about'],
  ['/workshops/', '/positive-workshops'],
  ['/workshops?utm_source=test', '/positive-workshops?utm_source=test']
];
const NOT_FOUND = ['/this-page-does-not-exist', '/blog/no-such-post-xyz', '/programs/no-such-program', '/shop/no-such-book', '/events/no-such-event', '/feed/posts/no-such-post', '/index-2.html', '/wp-admin'];

function parse(html) {
  const head = html.split(/<\/head>/i)[0];
  const attr = (tag, name) => (tag.match(new RegExp(`${name}="([^"]*)"`, 'i')) || [])[1];
  return {
    canonicals: [...head.matchAll(/<link\b[^>]*rel="canonical"[^>]*>/gi)].map((m) => attr(m[0], 'href')),
    robots: [...head.matchAll(/<meta\b[^>]*name="robots"[^>]*>/gi)].map((m) => attr(m[0], 'content') || ''),
    titles: [...head.matchAll(/<title[^>]*>([^<]*)<\/title>/gi)].map((m) => m[1].trim()),
    description: [...head.matchAll(/<meta\b[^>]*name="description"[^>]*>/gi)].map((m) => attr(m[0], 'content') || ''),
    jsonld: [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]),
    links: [...html.matchAll(/<a\b[^>]*href="(\/[^"#]*)"/gi)].map((m) => m[1])
  };
}

// T05 sitemap
const smRes = await get(`${origin}/sitemap.xml`, 'application/xml');
const sm = await smRes.text();
if (smRes.status !== 200 || !/<urlset/.test(sm)) fail('T05', '/sitemap.xml', `status ${smRes.status} or not a urlset`);
const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const dupes = urls.filter((u, i) => urls.indexOf(u) !== i);
if (dupes.length) fail('T05', '/sitemap.xml', `duplicate entries: ${[...new Set(dupes)].join(', ')}`);
if (urls.some((u) => !u.startsWith(origin))) fail('T05', '/sitemap.xml', 'entry on a foreign origin');

// T06 robots
const robots = await (await get(`${origin}/robots.txt`, 'text/plain')).text();
if (!/Sitemap:\s*https:\/\/ellangala\.com\/sitemap\.xml/i.test(robots)) fail('T06', '/robots.txt', 'missing Sitemap line'); else ok();
if (/^Disallow:\s*\/\s*$/m.test(robots)) fail('T06', '/robots.txt', 'blocks the whole site');

// T01/T04/T07/T09 every sitemap URL
const titles = new Map();
const internalLinks = new Set();
for (let i = 0; i < urls.length; i += 6) {
  await Promise.all(urls.slice(i, i + 6).map(async (url) => {
    const isPdf = url.endsWith('.pdf');
    const res = await get(url, isPdf ? 'application/pdf' : 'text/html');
    if (res.status !== 200) return fail('T01', url, `sitemap URL returned ${res.status}${res.headers.get('location') ? ` -> ${res.headers.get('location')}` : ''}`);
    if (isPdf) return ok();
    const p = parse(await res.text());
    if (p.canonicals.length !== 1) fail('T04', url, `${p.canonicals.length} canonical tags`);
    else if (p.canonicals[0] !== url) fail('T04', url, `canonical points to ${p.canonicals[0]}`);
    if (p.robots.some((r) => /noindex/i.test(r))) fail('T06', url, 'sitemap URL is noindex');
    if (p.titles.length !== 1 || !p.titles[0]) fail('T07', url, 'missing or multiple <title>');
    else titles.set(p.titles[0], [...(titles.get(p.titles[0]) || []), url]);
    if (!p.description[0]) fail('T07', url, 'missing meta description');
    for (const block of p.jsonld) { try { JSON.parse(block); } catch { fail('T09', url, 'invalid JSON-LD'); } }
    p.links.forEach((l) => internalLinks.add(l.split('?')[0]));
    ok();
  }));
}
for (const [title, list] of titles) if (list.length > 1) fail('T07', list.join(' + '), `duplicate title "${title}"`);

// T02 redirects: exactly one hop to the expected target, target 200
for (const [from, to] of REDIRECTS) {
  const res = await get(`${origin}${from}`);
  const loc = res.headers.get('location') ? new URL(res.headers.get('location'), base).pathname + new URL(res.headers.get('location'), base).search : null;
  if (res.status !== 301 || loc !== to) { fail('T02', from, `expected 301 -> ${to}, got ${res.status} -> ${loc}`); continue; }
  const target = await get(`${origin}${to}`);
  if (target.status !== 200) fail('T02', from, `target ${to} returned ${target.status}`); else ok();
}

// T03 unknown routes: real 404, never a 200 shell
for (const path of NOT_FOUND) {
  const res = await get(`${origin}${path}`);
  if (res.status !== 404) fail('T03', path, `expected 404, got ${res.status}`); else ok();
}

// T10 internal links found in sitemap pages: none redirect or 404
const linkList = [...internalLinks].filter((l) => !/^\/(api|uploads|assets|admin|login|cart|checkout)\b/.test(l));
for (let i = 0; i < linkList.length; i += 8) {
  await Promise.all(linkList.slice(i, i + 8).map(async (l) => {
    const res = await get(`${origin}${l}`);
    if (res.status >= 300 && res.status < 400) fail('T10', l, `internal link redirects (${res.status}) to ${res.headers.get('location')}`);
    else if (res.status >= 400) fail('T10', l, `internal link returns ${res.status}`);
    else ok();
  }));
}

console.log(`SEO regression against ${base}: ${urls.length} sitemap URLs, ${linkList.length} internal links, ${REDIRECTS.length} redirects, ${NOT_FOUND.length} unknown routes`);
console.log(`passed checks: ${passed.count}, failures: ${failures.length}`);
for (const f of failures) console.log('  FAIL', f);
process.exit(failures.length ? 1 : 0);
