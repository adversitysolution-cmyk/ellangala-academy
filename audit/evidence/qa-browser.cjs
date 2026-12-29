// Browser QA against a local production build (plan tests T01, T04, T08, T12, T13, T09-visible).
const { chromium } = require('playwright');
const origin = process.argv[2];
const results = []; const ok = (name, pass, info = '') => { results.push({ name, pass, info }); console.log(`${pass ? 'ok' : 'not ok'} - ${name}${info ? ' :: ' + info : ''}`); };
(async () => {
  const b = await chromium.launch();
  // 1. First load + client navigation: snapshot must never show on another page.
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon|net::ERR/.test(m.text())) errs.push(m.text()); });
    await p.goto(origin + '/positive-workshops', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    ok('first load: workshops H1', (await p.locator('h1').first().textContent()).includes('Positive Workshops'));
    ok('first load: exactly one page-wrapper', (await p.locator('#root .page-wrapper').count()) === 1);
    await p.evaluate(() => { const a = document.createElement('a'); a.href = '/founder'; a.id = 'qa-nav'; document.body.appendChild(a); });
    await p.evaluate(() => window.history.pushState({}, '', '/founder')); await p.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate')));
    await p.waitForTimeout(2500);
    const h1 = (await p.locator('h1').allTextContents()).join(' ');
    ok('client navigation shows the new page, not the snapshot', /NAVEEN|Naveen/.test(h1) && !h1.includes('Positive Workshops'), h1.slice(0, 60));
    await p.goBack(); await p.waitForTimeout(2500);
    ok('back navigation renders workshops again', (await p.locator('h1').allTextContents()).join(' ').includes('Positive Workshops'));
    ok('no page errors during load and navigation', errs.length === 0, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // 2. Article and event pages become interactive (real React content, links work).
  for (const path of ['/blog/positive-psychology-for-a-positive-life', '/events/EVT-2026-0001']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(origin + path, { waitUntil: 'networkidle' }); await p.waitForTimeout(2000);
    ok(`${path}: one page-wrapper after data load`, (await p.locator('#root .page-wrapper').count()) === 1);
    ok(`${path}: no page errors`, errs.length === 0, errs.slice(0, 2).join(' | '));
    await ctx.close();
  }
  // 3. Mobile menu opens (INP-relevant interaction still wired after the snapshot handover).
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    await p.goto(origin + '/about', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    const toggler = p.locator('.mobile-nav__toggler').first();
    if (await toggler.count()) { await toggler.click(); await p.waitForTimeout(800); ok('mobile menu opens', await p.locator('.mobile-nav__wrapper, .mobile-nav__content').first().isVisible()); }
    else ok('mobile menu toggler present', false);
    await ctx.close();
  }
  // 4. Layout: no horizontal overflow on representative widths.
  for (const w of [360, 390, 768, 1440]) for (const path of ['/', '/founder', '/events/EVT-2026-0001', '/blog/positive-psychology-for-a-positive-life']) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); const p = await ctx.newPage();
    await p.goto(origin + path, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(`no horizontal overflow ${w}px ${path}`, o <= 0, `overflow=${o}`); await ctx.close();
  }
  // 5. Counters show real figures in server HTML (TRUST-02) and event pages show no invented values (EVT-01).
  {
    const html = await (await fetch(origin + '/')).text();
    const counters = [...html.matchAll(/class="odometer" data-count="(\d+)">\s*([^<]*)</g)].map((m) => [m[1], m[2].trim()]);
    ok('home counters: HTML text equals data-count (no "00")', counters.length > 0 && counters.every(([a, t]) => a === t), JSON.stringify(counters));
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage();
    await p.goto(origin + '/events/EVT-2026-0001', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    const text = await p.locator('#root').innerText();
    ok('event page: no default "12 Days" unless set on the event', !/12 Days/.test(text) || false, '');
    const firstPara = await p.evaluate(() => { const blocks = [...document.querySelectorAll('.rich-text-content')].map((e) => e.innerText.trim()).filter(Boolean); return { n: blocks.length, dup: blocks.length === 2 && blocks[0] === blocks[1] }; });
    ok('event page: description not rendered twice', !firstPara.dup, JSON.stringify(firstPara));
    const ld = await p.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent).join('\n'));
    ok('event JSON-LD parses and has no meeting-link text', ld.length > 0 && !/Whatsapp/i.test(ld) && ld.split('\n').every((x) => { try { JSON.parse(x); return true; } catch { return x.trim() === ''; } }));
    await ctx.close();
  }
  await b.close();
  const failed = results.filter((r) => !r.pass); console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
  require('fs').writeFileSync(process.argv[3], JSON.stringify(results, null, 1)); process.exit(failed.length ? 1 : 0);
})();
