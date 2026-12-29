const { chromium } = require('playwright');
(async () => { const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true }); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(() => { window.__samples = []; const t0 = performance.now(); const tick = () => { const r = document.getElementById('root'); window.__samples.push([Math.round(performance.now()), r ? (r.innerText || '').length : -1]); if (performance.now() - t0 < 9000) setTimeout(tick, 100); }; document.addEventListener('DOMContentLoaded', tick); setTimeout(tick, 0); });
  await page.goto(process.argv[2], { waitUntil: 'load', timeout: 120000 }); await page.waitForTimeout(4000);
  const s = await page.evaluate(() => window.__samples);
  let prev = null; const out = []; for (const [t, n] of s) { const bucket = n === 0 ? 'EMPTY' : n < 0 ? 'none' : n < 400 ? 'little(' + n + ')' : 'content(' + n + ')'; const k = bucket.split('(')[0]; if (k !== prev) { out.push(t + 'ms ' + bucket); prev = k; } }
  console.log(process.argv[2].replace('https://ellangala.com', ''), '|', out.join(' -> ')); await b.close(); })();
