// On-page SEO + accessibility audit of every sitemap URL. Read-only, sequential.
const { chromium } = require('playwright'); const fs = require('fs');
const origin = process.argv[2]; const out = process.argv[3];
const collect = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none' && !e.closest('.visually-hidden, .sr-only'); };
  const txt = (e) => (e.textContent || '').replace(/\s+/g, ' ').trim();
  const meta = (n) => document.querySelector(`meta[name="${n}"], meta[property="${n}"]`)?.content || '';
  const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter((h) => !h.closest('.mobile-nav__wrapper, .search-popup, .preloader, [aria-hidden="true"], .owl-item.cloned, .swiper-slide-duplicate'));
  const levels = hs.map((h) => +h.tagName[1]); const skips = [];
  for (let i = 1; i < levels.length; i++) if (levels[i] > levels[i - 1] + 1) skips.push(`h${levels[i - 1]}→h${levels[i]} "${txt(hs[i]).slice(0, 40)}"`);
  const imgs = [...document.querySelectorAll('img')].filter((i) => !i.closest('.owl-item.cloned, .swiper-slide-duplicate, .mobile-nav__wrapper, .preloader'));
  const file = (s) => decodeURIComponent((s || '').split('?')[0].split('/').pop());
  const links = [...document.querySelectorAll('a[href]')].filter((a) => !a.closest('.mobile-nav__wrapper, .owl-item.cloned'));
  const name = (e) => (e.getAttribute('aria-label') || e.getAttribute('title') || txt(e) || [...e.querySelectorAll('img')].map((i) => i.alt).join(' ')).trim();
  const lds = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { const j = JSON.parse(s.textContent); return [].concat(j['@graph'] || j).map((x) => x['@type']).flat().join('+'); } catch { return 'INVALID'; } });
  return {
    lang: document.documentElement.lang, title: document.title, titleLen: document.title.length,
    desc: meta('description'), descLen: meta('description').length, ogImage: meta('og:image'), viewport: !!document.querySelector('meta[name="viewport"]'),
    h1: [...document.querySelectorAll('h1')].map((h) => ({ t: txt(h).slice(0, 70), hidden: !vis(h) })),
    h2: hs.filter((h) => h.tagName === 'H2').map((h) => txt(h).slice(0, 50)), emptyHeadings: hs.filter((h) => !txt(h)).map((h) => h.tagName + '.' + String(h.className).split(' ')[0]), skips,
    imgCount: imgs.length,
    imgNoAlt: imgs.filter((i) => !i.hasAttribute('alt')).map((i) => file(i.currentSrc || i.src)),
    imgEmptyAltVisibleLarge: imgs.filter((i) => i.getAttribute('alt') === '' && vis(i) && i.getBoundingClientRect().width >= 120).map((i) => file(i.currentSrc || i.src)),
    imgAltFilename: imgs.filter((i) => i.alt && (/\.(png|jpe?g|webp|svg|gif)$/i.test(i.alt) || /^(image|img|photo|picture|logo|banner)\d*$/i.test(i.alt.trim()))).map((i) => i.alt),
    imgNoSize: imgs.filter((i) => vis(i) && !(i.getAttribute('width') && i.getAttribute('height')) && !getComputedStyle(i).aspectRatio.includes('/') ).length,
    linksNoName: links.filter((a) => !name(a) && vis(a)).map((a) => a.getAttribute('href')).slice(0, 8),
    linksVague: links.filter((a) => /^(click here|here|read more|more|learn more|link)$/i.test(txt(a))).map((a) => `${txt(a)}→${a.getAttribute('href')}`).slice(0, 8), linksVagueCount: links.filter((a) => /^(click here|here|read more|more|learn more|link)$/i.test(txt(a))).length,
    blankNoopener: links.filter((a) => a.target === '_blank' && !/noopener|noreferrer/.test(a.rel)).map((a) => a.getAttribute('href')).slice(0, 6),
    buttonsNoName: [...document.querySelectorAll('button, [role="button"]')].filter((b) => !name(b) && vis(b)).map((b) => b.className.toString().split(' ')[0] || b.tagName).slice(0, 6),
    iframesNoTitle: [...document.querySelectorAll('iframe')].filter((f) => !f.title).map((f) => f.src.slice(0, 60)),
    jsonld: lds,
  };
};
(async () => {
  const urls = require('fs').readFileSync(process.argv[4], 'utf8').trim().split('\n').filter((u) => !u.endsWith('.pdf'));
  const b = await chromium.launch(); const res = [];
  for (const u of urls) {
    const url = u.replace('https://ellangala.com', origin);
    const r = { url: u.replace('https://ellangala.com', '') || '/' };
    try {
      const raw = await (await fetch(url)).text();
      const p1 = await b.newPage({ viewport: { width: 1366, height: 900 } });
      await p1.setContent(raw.replace(/<script(?![^>]*application\/ld\+json)[\s\S]*?<\/script>/g, ''), { waitUntil: 'domcontentloaded' });
      r.server = await p1.evaluate(collect); await p1.close();
      const p2 = await b.newPage({ viewport: { width: 1366, height: 900 } });
      await p2.goto(url, { waitUntil: 'networkidle', timeout: 60000 }); await p2.waitForTimeout(1200);
      await p2.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
      r.rendered = await p2.evaluate(collect); await p2.close();
    } catch (e) { r.error = String(e.message).split('\n')[0]; }
    res.push(r); process.stdout.write('.'); await new Promise((s) => setTimeout(s, 300));
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1)); await b.close(); console.log(' done', res.length);
})();
