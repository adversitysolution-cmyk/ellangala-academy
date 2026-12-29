import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveCanonicalRedirect, canonicalProgramPath } from './canonicalRedirects.js';

const target = async (path, query) => (await resolveCanonicalRedirect(path, query))?.target ?? null;

test('static aliases go to their canonical page', async () => {
  assert.equal(await target('/workshops'), '/positive-workshops');
  assert.equal(await target('/workshops/'), '/positive-workshops', 'trailing slash handled in the same hop');
  assert.equal(await target('/1-on-1-mentoring'), '/positive-mentoring');
  assert.equal(await target('/services-details'), '/mindgym/mind-gym');
  assert.equal(await target('/community'), '/feed');
  assert.equal(await target('/index.html'), '/');
  assert.equal(await target('/meditation-music'), '/meditation', 'had no client route: soft 404');
  assert.equal(await target('/videos-on-talks'), '/videos', 'had no client route: soft 404');
});

test('pattern aliases keep the slug', async () => {
  assert.equal(await target('/blog-details/abc'), '/blog/abc');
  assert.equal(await target('/shop-details/mind-your-mind'), '/shop/mind-your-mind');
  assert.equal(await target('/resources/mind-your-mind'), '/shop/mind-your-mind');
  assert.equal(await target('/community/posts/POST-1'), '/feed/posts/POST-1');
  assert.equal(await target('/feed/POST-1'), '/feed/posts/POST-1');
});

test('real pages are never redirected', async () => {
  for (const p of ['/', '/resources', '/resources/meditation', '/feed', '/feed/saved', '/feed/posts/POST-1',
    '/programs/positive-parenting', '/mentoring/student-mentoring', '/mindgym/mind-gym', '/mindgym/app', '/events/EVT-2026-0001', '/blog/x']) {
    assert.equal(await target(p), null, p);
  }
});

test('programs have one canonical prefix', async () => {
  assert.equal(canonicalProgramPath('positive-parenting'), '/programs/positive-parenting');
  assert.equal(canonicalProgramPath('student-mentoring'), '/mentoring/student-mentoring');
  assert.equal(canonicalProgramPath('toolkit'), '/mindgym/toolkit');
  assert.equal(canonicalProgramPath('no-such-program'), null);
  assert.equal(await target('/services/positive-parenting'), '/programs/positive-parenting');
  assert.equal(await target('/mentoring/positive-parenting'), '/programs/positive-parenting');
  assert.equal(await target('/programs/student-mentoring'), '/mentoring/student-mentoring');
  assert.equal(await target('/programs/no-such-program'), null, 'unknown slug falls through to the 404 page');
});

test('WordPress ?p= on the homepage is dropped, other queries are not touched', async () => {
  assert.deepEqual(await resolveCanonicalRedirect('/', { p: '12' }), { target: '/', dropQuery: ['p', 'page_id'] });
  assert.equal(await target('/', { utm_source: 'x' }), null);
});

test('event slug URLs go to the event ID (seed data)', async () => {
  assert.equal(await target('/events/bhagavadgita-for-meaningful-life'), '/events/EVT-2026-0001');
  assert.equal(await target('/events/bhagavadgita-for-meaningful-life/register'), '/events/EVT-2026-0001/register');
  assert.equal(await target('/events/no-such-event'), null);
});
