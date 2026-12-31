// Optional section: an event with no social links shows nothing (no heading, no empty box).
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); let fails = 0;
  for (const [label, patch] of [['field missing', (ev) => { const { socialMedia, ...rest } = ev; return rest; }], ['empty list', (ev) => ({ ...ev, socialMedia: [] })]]) {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
    await p.route(/\/api\/events\/[^/?]+$/, async (r) => { const ev = await (await r.fetch()).json(); r.fulfill({ json: patch(ev) }); });
    await p.goto(process.argv[2] + '/events/EVT-2026-0001', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    const n = await p.locator('.event-social, #event-social-title').count();
    const txt = (await p.locator('#root').innerText()).includes('Watch & Follow');
    const pass = n === 0 && !txt; if (!pass) fails++;
    console.log(`${pass ? 'ok' : 'not ok'} - no links (${label}): no "Watch & Follow" section (${n} elements)`);
    await p.close();
  }
  await b.close(); process.exit(fails ? 1 : 0); })();
