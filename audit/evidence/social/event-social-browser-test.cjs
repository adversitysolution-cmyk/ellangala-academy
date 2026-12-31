const { chromium, devices } = require('playwright');
const origin = process.argv[2]; const results = [];
const ok = (n, p, i = '') => { results.push(p); console.log(`${p ? 'ok' : 'not ok'} - ${n}${i ? ' :: ' + i : ''}`); };
const social = [
  { platform: 'instagram', kind: 'reel', id: 'Dhm-MPhhp67', url: 'https://www.instagram.com/reel/Dhm-MPhhp67/', caption: 'Dr. Naveen introduces the Bhagavadgita series' },
  { platform: 'youtube', kind: 'video', id: 'dQw4w9WgXcQ', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', caption: 'Highlights from the last batch' }
];
(async () => {
  const b = await chromium.launch();
  for (const [name, opts] of [['desktop', { viewport: { width: 1366, height: 900 } }], ['mobile', devices['iPhone 13']]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage();
    const third = []; const csp = []; const errs = [];
    p.on('request', (r) => { if (/instagram\.com|youtube|ytimg|cdninstagram|fbcdn/.test(r.url())) third.push(r.url()); });
    p.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text().slice(0, 160)); });
    p.on('pageerror', (e) => errs.push(e.message));
    // Event data from the API with promotional posts added (DB-free local run).
    await p.route(/\/api\/events\/[^/?]+$/, async (route) => {
      const res = await route.fetch(); const ev = await res.json(); route.fulfill({ json: { ...ev, socialMedia: social } });
    });
    await p.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(origin + '/events/EVT-2026-0001', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    const cards = await p.locator('.event-social__card').count();
    ok(`${name}: two cards rendered`, cards === 2, String(cards));
    const ytThumbs = third.filter((u) => /ytimg/.test(u)); const players = third.filter((u) => !/ytimg/.test(u));
    ok(`${name}: no Instagram/YouTube player or script requests before tap`, players.length === 0, players.slice(0, 2).join(' '));
    ok(`${name}: only the YouTube thumbnail image is fetched before tap`, ytThumbs.length <= 1, ytThumbs.join(' '));
    ok(`${name}: real links to the posts (no-JS / crawler fallback)`, (await p.locator('a[href="https://www.instagram.com/reel/Dhm-MPhhp67/"]').count()) >= 1);
    ok(`${name}: captions visible as text`, (await p.locator('.event-social__caption').first().innerText()).includes('Bhagavadgita series'));
    const ld = await p.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent).join(''));
    ok(`${name}: Event JSON-LD links the posts (subjectOf)`, ld.includes('"subjectOf"') && ld.includes('instagram.com/reel/Dhm-MPhhp67'));
    const card = p.locator('.event-social__card').first(); await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
    const clsBefore = await p.evaluate(() => window.__cls);
    await card.click(); await p.waitForTimeout(2500);
    const src = await p.locator('.event-social-lightbox iframe').getAttribute('src');
    ok(`${name}: tap opens the Instagram player in a dialog`, src === 'https://www.instagram.com/reel/Dhm-MPhhp67/embed/' && (await p.locator('[role="dialog"][aria-modal="true"]').count()) === 1, src);
    ok(`${name}: close button has focus`, await p.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Close video'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(`${name}: Escape closes the player`, (await p.locator('.event-social-lightbox').count()) === 0);
    ok(`${name}: no layout shift from opening/closing the player`, (await p.evaluate(() => window.__cls)) - clsBefore < 0.001);
    ok(`${name}: no CSP violations`, csp.length === 0, csp.join(' | '));
    ok(`${name}: no page errors`, errs.length === 0, errs.join(' | '));
    ok(`${name}: no horizontal overflow`, await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await p.screenshot({ path: `social-${name}.png` });
    await p.locator('.event-social__poster').first().scrollIntoViewIfNeeded().catch(() => {});
    await ctx.close();
  }
  await b.close(); const f = results.filter((x) => !x).length; console.log(`\n${results.length - f} passed, ${f} failed`); process.exit(f ? 1 : 0);
})();
