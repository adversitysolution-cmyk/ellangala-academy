// Mobile lab measurement: Slow-4G-like (150 ms RTT, 1.6 Mbps down, 750 kbps up), 4x CPU slowdown,
// 412x823 @2.625 DPR, cold cache, 3 runs per URL, median reported.
const { chromium } = require('playwright');
const [origin, runs, out, ...paths] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const results = [];
  for (const p of paths) for (let i = 0; i < Number(runs); i++) {
    const ctx = await b.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true,
      userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' });
    const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => {
      window.__lcp = []; window.__ls = 0; window.__lt = [];
      new PerformanceObserver((l) => { for (const e of l.getEntries()) { const el = e.element; window.__lcp.push({ t: e.startTime, size: e.size, url: e.url, el: el ? (el.tagName + '.' + String(el.className).split(' ')[0] + ' ' + (el.textContent || '').trim().slice(0, 40)) : '' }); } }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__ls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(e.duration); }).observe({ type: 'longtask', buffered: true });
    });
    const t0 = Date.now(); const resp = await page.goto(origin + p, { waitUntil: 'load', timeout: 120000 });
    await page.waitForTimeout(3000);
    const m = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0]; const fcp = performance.getEntriesByName('first-contentful-paint')[0];
      const res = performance.getEntriesByType('resource');
      const sum = (f) => Math.round(res.filter(f).reduce((a, r) => a + (r.transferSize || 0), 0) / 1024);
      const lcp = window.__lcp[window.__lcp.length - 1] || {};
      const preloader = document.querySelector('.preloader, .loader-wrap, #preloader');
      return { ttfb: Math.round(nav.responseStart), fcp: Math.round(fcp?.startTime || 0), lcp: Math.round(lcp.t || 0), lcpEl: lcp.el, lcpUrl: (lcp.url || '').slice(-70), cls: +window.__ls.toFixed(3),
        tbt: Math.round(window.__lt.reduce((a, d) => a + Math.max(0, d - 50), 0)), longTasks: window.__lt.length, load: Math.round(nav.loadEventEnd),
        jsKB: sum((r) => r.initiatorType === 'script' || /\.js(\?|$)/.test(r.name)), cssKB: sum((r) => /\.css(\?|$)/.test(r.name)), imgKB: sum((r) => r.initiatorType === 'img' || /\.(png|jpe?g|webp|avif|gif|svg)(\?|$)/.test(r.name)), fontKB: sum((r) => /\.(woff2?|ttf|otf)(\?|$)/.test(r.name) || r.name.includes('fonts.gstatic')), thirdKB: sum((r) => !r.name.startsWith(location.origin)), totalKB: sum(() => true), requests: res.length,
        preloader: preloader ? getComputedStyle(preloader).display + '/' + getComputedStyle(preloader).opacity : 'none' };
    });
    results.push({ path: p, run: i + 1, status: resp.status(), ...m }); process.stdout.write('.');
    await ctx.close();
  }
  require('fs').writeFileSync(out, JSON.stringify(results, null, 1));
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  console.log('\npath | TTFB FCP LCP (ms, median) | TBT | CLS | KB js/css/img/font/3p/total | LCP element');
  for (const p of paths) { const r = results.filter((x) => x.path === p); const k = (f) => med(r.map((x) => x[f]));
    console.log(`${p} | ${k('ttfb')} ${k('fcp')} ${k('lcp')} | ${k('tbt')} | ${k('cls')} | ${k('jsKB')}/${k('cssKB')}/${k('imgKB')}/${k('fontKB')}/${k('thirdKB')}/${k('totalKB')} (${k('requests')} req) | ${r[0].lcpEl} ${r[0].lcpUrl}`); }
  await b.close();
})();
