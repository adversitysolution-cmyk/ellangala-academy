const { chromium, devices } = require('playwright'); const fs = require('fs');
const origin = process.argv[2]; const B = JSON.parse(fs.readFileSync('blogs-now.json', 'utf8'));
const byId = Object.fromEntries(B.map((b) => [b.id, b])); let fails = 0;
const ok = (n, p, i = '') => { if (!p) fails++; console.log(`${p ? 'ok' : 'not ok'} - ${n}${i ? ' :: ' + i : ''}`); };
const strip = (h) => (h || '').replace(/<[^>]+>|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
async function blogPage(b, opts, post) {
  const ctx = await b.newContext(opts); const p = await ctx.newPage();
  await p.route(/\/api\/blogs\/[^/?]+(\?.*)?$/, (r) => r.fulfill({ json: post }));
  await p.route(/\/api\/blogs(\?.*)?$/, (r) => r.fulfill({ json: B }));
  await p.goto(`${origin}/blog/${post.slug || post.id}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
  return { ctx, p };
}
(async () => {
  const b = await chromium.launch();
  // 1. Edited admin post: the page shows the edited content, not the creation-time copy.
  const edited = byId['BLOG-2027-0001'];
  { const { ctx, p } = await blogPage(b, { viewport: { width: 1280, height: 900 } }, edited);
    const body = await p.locator('.blog-details__content-text1 .text1').innerText();
    const contentText = strip(edited.content), oldText = strip(edited.details.text1);
    const extra = contentText.replace(oldText.slice(0, 200), '').slice(-80).trim();
    ok('edited post shows the edited text (content), not details.text1', body.replace(/\s+/g, ' ').includes(contentText.slice(-60).trim()), `tail="${contentText.slice(-40)}"`);
    ok('edited post: H2 is the current title', (await p.locator('.blog-list-page__single-content h2').first().innerText()).trim() === edited.title.trim());
    ok('no "Comments" on the article', !(await p.locator('#root').innerText()).match(/\b\d+\s+Comments?\b/i));
    // Share menu (desktop)
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    await p.locator('.share-trigger').click(); await p.waitForTimeout(300);
    const items = await p.locator('.share-menu__bubble .share-menu__icon').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    ok('desktop share opens a row of 5 icon buttons (labelled)', items.length === 5 && items.every(Boolean), items.join(', '));
    const rows = await p.locator('.share-menu__bubble .share-menu__icon').evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size);
    ok('icons are in one horizontal row', rows === 1, String(rows));
    ok('icons carry no visible text', (await p.locator('.share-menu__bubble').innerText()).trim() === '');
    const canon = `https://ellangala.com/blog/${edited.slug || edited.id}`;
    const wa = await p.locator('.share-menu__bubble a.is-whatsapp').getAttribute('href');
    ok('WhatsApp link carries the canonical URL', decodeURIComponent(wa).includes(canon), decodeURIComponent(wa).slice(-70));
    const fb = await p.locator('.share-menu__bubble a.is-facebook').getAttribute('href');
    ok('Facebook link carries the canonical URL', fb.includes(encodeURIComponent(canon)));
    await p.locator('.share-menu__bubble .is-copy').click(); await p.waitForTimeout(300);
    ok('Copy link copies the canonical URL', (await p.evaluate(() => navigator.clipboard.readText())) === canon);
    ok('copy icon confirms with a tick', (await p.locator('.share-menu__bubble .is-copied').count()) === 1);
    await p.keyboard.press('Escape'); await p.waitForTimeout(1600);
    ok('bubble closes', (await p.locator('.share-menu__bubble').count()) === 0);
    await ctx.close(); }
  // 2. Split imported article keeps its full layout.
  const perma = byId['perma-model-five-pillars-flourishing-life'];
  { const { ctx, p } = await blogPage(b, { viewport: { width: 1280, height: 900 } }, perma);
    const txt = (await p.locator('.blog-details__content').innerText()).replace(/\s+/g, ' ');
    ok('split article shows its middle heading', txt.includes(perma.details.heading2));
    ok('split article shows text2 and text3', txt.includes(strip(perma.details.text2).slice(0, 40)) && txt.includes(strip(perma.details.text3).slice(0, 40)));
    await ctx.close(); }
  // 3. Mobile: the device share sheet is used.
  { const ctx = await b.newContext(devices['iPhone 13']); const p = await ctx.newPage();
    await p.addInitScript(() => { window.__shared = null; navigator.share = async (d) => { window.__shared = d; }; });
    await p.route(/\/api\/blogs\/[^/?]+(\?.*)?$/, (r) => r.fulfill({ json: edited })); await p.route(/\/api\/blogs(\?.*)?$/, (r) => r.fulfill({ json: B }));
    await p.goto(`${origin}/blog/${edited.slug || edited.id}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
    await p.locator('.share-trigger').tap(); await p.waitForTimeout(300);
    const shared = await p.evaluate(() => window.__shared);
    ok('mobile share uses the device share sheet with title + URL', shared && shared.url === `https://ellangala.com/blog/${edited.slug || edited.id}` && shared.title === edited.title, JSON.stringify(shared || {}).slice(0, 120));
    await ctx.close(); }
  // 4. No "0 Comments" on the blog list and home page.
  for (const path of ['/blog', '/']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); await p.route(/\/api\/blogs(\?.*)?$/, (r) => r.fulfill({ json: B }));
    await p.goto(origin + path, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    const n = ((await p.locator('#root').innerText()).match(/\b\d+\s+Comments?\b/gi) || []).length;
    ok(`no "N Comments" on ${path}`, n === 0, String(n)); await p.close();
  }
  // 5. Admin editor loads the whole split article (not the 173-character summary).
  { const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(() => localStorage.setItem('ellangala_admin_session', JSON.stringify({ user: { email: 'admin@example.com', name: 'Admin' } })));
    const a = await ctx.newPage(); await a.route('**/api/**', (r) => { const u = r.request().url(); if (u.includes('/api/admin/blogs/')) return r.fulfill({ json: perma }); if (u.includes('/api/admin/profile')) return r.fulfill({ json: { name: 'Admin' } }); return r.fulfill({ json: [] }); });
    await a.goto(`${origin}/admin/blogs/${perma.id}/edit`, { waitUntil: 'networkidle' }); await a.waitForSelector('.ql-editor'); await a.waitForTimeout(800);
    const ed = (await a.locator('.ql-editor').innerText()).replace(/\s+/g, ' ');
    ok('admin editor loads the whole split article', ed.includes(perma.details.heading2) && ed.includes(strip(perma.details.text3).slice(0, 40)) && ed.length > 1500, `${ed.length} chars`);
    await ctx.close(); }
  await b.close(); console.log(`\n${fails ? fails + ' failed' : 'all passed'}`); process.exit(fails ? 1 : 0);
})();
