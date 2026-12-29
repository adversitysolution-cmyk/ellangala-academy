// HTTP-level SEO routing checks against the real Express app (plan tests T02,
// T03, T04): redirect status and one-hop Location, query preservation,
// real 404s without a canonical tag, and no soft 404s for known aliases.
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import './test-helpers/restoreDataFilesOnExit.mjs';

process.env.PORT = '0';
process.env.ACADEMY_PRIVATE_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'academy-seo-test-'));
for (const key of ['DB_HOST', 'DB_USER', 'DB_NAME']) delete process.env[key];

const { default: app } = await import('./index.js');
const server = app.listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const port = server.address().port;

function get(pathname, host = 'ellangala.com') {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: pathname, method: 'GET',
      headers: { Host: host, Accept: 'text/html', 'X-Forwarded-Proto': 'https' } }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, location: res.headers.location || null, body }));
    });
    req.on('error', reject);
    req.end();
  });
}
const canonicals = (body) => [...body.matchAll(/<link[^>]+rel="canonical"[^>]*>/g)].map((m) => m[0]);

let failures = 0;
async function check(name, fn) {
  try { await fn(); console.log(`ok - ${name}`); } catch (err) { failures++; console.error(`not ok - ${name}\n  ${err.message}`); }
}

try {
  await check('legacy URL: one 301 hop to the real page, query string kept', async () => {
    const r = await get('/about-us?utm_source=newsletter');
    assert.equal(r.status, 301);
    assert.equal(r.location, '/about?utm_source=newsletter');
  });
  await check('www + legacy URL: single hop straight to the canonical origin', async () => {
    const r = await get('/about-us', 'www.ellangala.com');
    assert.equal(r.status, 301);
    assert.equal(r.location, 'https://ellangala.com/about');
  });
  await check('www + trailing slash: single hop', async () => {
    const r = await get('/founder/', 'www.ellangala.com');
    assert.equal(r.status, 301);
    assert.equal(r.location, 'https://ellangala.com/founder');
  });
  await check('www + /insights alias: single hop to the blog article', async () => {
    const r = await get('/insights/perma-model-five-pillars-flourishing-life/', 'www.ellangala.com');
    assert.equal(r.status, 301);
    assert.equal(r.location, 'https://ellangala.com/blog/perma-model-five-pillars-flourishing-life');
  });
  await check('www on a normal page: single hop to the canonical host', async () => {
    const r = await get('/about', 'www.ellangala.com');
    assert.equal(r.status, 301);
    assert.equal(r.location, 'https://ellangala.com/about');
  });
  await check('canonical host, normal page: no redirect', async () => {
    const r = await get('/about');
    assert.equal(r.status, 200);
  });
  for (const [alias, target] of [['/meditation-music', '/meditation'], ['/videos-on-talks', '/videos']]) {
    await check(`former soft 404 ${alias} redirects to ${target}`, async () => {
      const r = await get(alias);
      assert.equal(r.status, 301);
      assert.equal(r.location, target);
      const t = await get(target);
      assert.equal(t.status, 200);
    });
  }
  for (const p of ['/no-such-page-audit', '/blog/no-such-article-audit', '/events/EVT-0000-0000']) {
    await check(`unknown URL ${p}: real 404, noindex, no canonical tag`, async () => {
      const r = await get(p);
      assert.equal(r.status, 404);
      assert.match(r.body, /<meta name="robots" content="noindex/);
      assert.deepEqual(canonicals(r.body), []);
    });
  }
  await check('indexable page: exactly one absolute self canonical', async () => {
    const r = await get('/about');
    const tags = canonicals(r.body);
    assert.equal(tags.length, 1, tags.join('\n'));
    assert.match(tags[0], /href="https:\/\/ellangala\.com\/about"/);
  });
} finally {
  server.close();
}
console.log(failures ? `\n${failures} check(s) failed` : '\nall SEO routing checks passed');
process.exit(failures ? 1 : 0);
