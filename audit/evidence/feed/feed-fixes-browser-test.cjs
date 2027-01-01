const { chromium, devices } = require('playwright'); const fs = require('fs');
const origin = process.argv[2]; let fails = 0;
const ok = (n, p, i = '') => { if (!p) fails++; console.log(`${p ? 'ok' : 'not ok'} - ${n}${i ? ' :: ' + i : ''}`); };
const live = JSON.parse(fs.readFileSync('feed-now.json', 'utf8')).posts.find((p) => p.id === 'POST-2027-DD55F330');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage();
  await p.goto(origin + '/login'); await p.fill('input[type=email]', 'qa-admin@example.test'); await p.fill('input[type=password]', 'Local-QA-Pass-2027!');
  await p.click('button[type=submit]'); await p.waitForTimeout(2500);
  // Seed a copy of the live Kannada post (plain text) through the admin API.
  const created = await (await ctx.request.post(origin + '/api/admin/community/posts', { headers: { Origin: origin }, data: { title: live.title, content: live.content, categoryId: live.categoryId, categoryName: live.categoryName, postType: 'text', status: 'published', isPinned: true } })).json();
  const id = created.id; const before = await (await ctx.request.get(`${origin}/api/community/posts/${id}`)).json();
  const pub0 = (before.post || before).publishedAt, pin0 = (before.post || before).pinnedAt;
  await new Promise((r) => setTimeout(r, 1500));
  // Feed page: legacy text renders as paragraphs + bullet list.
  const v = await ctx.newPage(); await v.goto(`${origin}/feed/posts/${id}`, { waitUntil: 'networkidle' }); await v.waitForTimeout(1500);
  const lis = await v.locator('.community-feed-post-body ul > li').count(); const ps = await v.locator('.community-feed-post-body p').count();
  ok('legacy post: "-" lines show as a bullet list', lis >= 5, `${lis} items, ${ps} paragraphs`);
  const body = v.locator('.community-feed-post-body'); const bb = await body.boundingBox();
  await v.screenshot({ path: 'feed-after-desktop.png', clip: { x: bb.x - 20, y: bb.y - 90, width: bb.width + 40, height: Math.min(bb.height + 110, 1100) } });
  // Admin editor loads it formatted.
  await p.goto(`${origin}/admin/community/${id}/edit`, { waitUntil: 'networkidle' }); await p.waitForSelector('.feed-editor .ql-editor'); await p.waitForTimeout(800);
  ok('admin editor is a rich-text editor with toolbar', (await p.locator('.feed-editor .ql-toolbar button').count()) >= 6);
  ok('editor shows the bullets as a list', (await p.locator('.feed-editor .ql-editor li').count()) >= 5);
  await p.screenshot({ path: 'feed-admin-editor.png', fullPage: false });
  // Edit: add a bold line at the start.
  await p.locator('.feed-editor .ql-editor').click(); await p.keyboard.press('Control+Home');
  await p.keyboard.press('Control+b'); await p.keyboard.type('EDIT CHECK QA'); await p.keyboard.press('Control+b'); await p.keyboard.press('Enter');
  await p.getByRole('button', { name: /Preview Card/ }).click(); await p.waitForTimeout(500); await p.screenshot({ path: 'feed-admin-preview.png' }); ok('live preview in the form uses the feed styling', (await p.locator('.community-feed-post-body strong', { hasText: 'EDIT CHECK QA' }).count()) >= 1, String(await p.locator('.community-feed-post-body').count()));
  await p.getByRole('button', { name: /Close Preview/ }).click(); await p.waitForTimeout(300);
  await p.locator('button[type=submit]').first().click(); await p.waitForTimeout(2500);
  const after = await (await ctx.request.get(`${origin}/api/community/posts/${id}`)).json(); const a = after.post || after;
  ok('edit saved', /<strong>EDIT CHECK QA<\/strong>/.test(a.content) && !a.content.includes('ql-cursor') && !a.content.includes('&nbsp;'), a.content.slice(0, 90));
  ok('publish date unchanged by edit', a.publishedAt === pub0, `${pub0} -> ${a.publishedAt}`);
  ok('pin time unchanged by edit', a.pinnedAt === pin0, `${pin0} -> ${a.pinnedAt}`);
  await v.reload({ waitUntil: 'networkidle' }); await v.waitForTimeout(1500);
  ok('feed page shows the edit in bold', (await v.locator('.community-feed-post-body strong', { hasText: 'EDIT CHECK QA' }).count()) === 1);
  ok('feed page keeps the list after the edit', (await v.locator('.community-feed-post-body li').count()) >= 5);
  // Feed list: long post folded with Read more.
  const l = await ctx.newPage(); await l.goto(`${origin}/feed`, { waitUntil: 'networkidle' }); await l.waitForTimeout(2000);
  const card = l.locator('.community-feed-post-body-wrap').filter({ hasText: 'EDIT CHECK QA' }).first();
  ok('feed list: long post folded with "Read more"', (await card.locator('.community-feed-post-more').count()) === 1);
  await card.locator('.community-feed-post-more').click(); await l.waitForTimeout(300);
  ok('Read more expands', (await card.locator('.is-folded').count()) === 0);
  ok('no raw HTML tags visible in the feed', !/<\/?(p|strong|li)>/.test(await l.locator('#root').innerText()));
  // Admin list shows plain text, not tags.
  await p.goto(`${origin}/admin/feed`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  ok('admin list shows no HTML tags', !/<\/?(p|strong|li)>/.test(await p.locator('main, #root').first().innerText()));
  // Mobile
  const m = await b.newContext(devices['iPhone 13']); const mp = await m.newPage(); await mp.goto(`${origin}/feed/posts/${id}`, { waitUntil: 'networkidle' }); await mp.waitForTimeout(1500);
  ok('mobile: no horizontal overflow', await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const mb = await mp.locator('.community-feed-post-body').boundingBox(); await mp.screenshot({ path: 'feed-after-mobile.png', fullPage: true, clip: { x: 0, y: mb.y - 80, width: 390, height: Math.min(mb.height + 100, 1300) } });
  await ctx.request.delete(`${origin}/api/admin/community/posts/${id}`, { headers: { Origin: origin } });
  await b.close(); console.log(fails ? `${fails} failed` : 'all passed'); process.exit(fails ? 1 : 0); })();
