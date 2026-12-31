// Run: node src/shared/socialMedia.test.js
import assert from 'node:assert/strict';
import { parseSocialLink, extractSocialUrl, normalizeSocialMedia, socialEmbedUrl, socialPoster, socialAspect } from './socialMedia.js';

// The owner's reel share link: tracking parameters are dropped.
const reel = parseSocialLink('https://www.instagram.com/reel/Dhm-MPhhp67/?utm_source=ig_web_copy_link&bqrl=MzRlODBiNWFlZA==&avpt=MzRlODBiNWFlZA==');
assert.deepEqual(reel, { platform: 'instagram', kind: 'reel', id: 'Dhm-MPhhp67', url: 'https://www.instagram.com/reel/Dhm-MPhhp67/' });

// The owner's pasted Instagram embed code: only the permalink is kept.
const embedCode = `<blockquote class="instagram-media" data-instgrm-captioned data-instgrm-permalink="https://www.instagram.com/reel/Dhm-MPhhp67/?utm_source=ig_embed&amp;utm_campaign=loading" data-instgrm-version="14"><a href="https://www.instagram.com/reel/Dhm-MPhhp67/?utm_source=ig_embed&amp;utm_campaign=loading">View</a></blockquote>
<script async src="//www.instagram.com/embed.js"></script>`;
assert.equal(extractSocialUrl(embedCode), 'https://www.instagram.com/reel/Dhm-MPhhp67/?utm_source=ig_embed&utm_campaign=loading');
assert.equal(parseSocialLink(embedCode).url, 'https://www.instagram.com/reel/Dhm-MPhhp67/');

// Other Instagram forms.
assert.equal(parseSocialLink('instagram.com/p/C1a2B3c4D5e/').url, 'https://www.instagram.com/p/C1a2B3c4D5e/');
assert.equal(parseSocialLink('https://www.instagram.com/dr.naveen_ellangala/reel/Dhm-MPhhp67/').id, 'Dhm-MPhhp67');
assert.equal(parseSocialLink('https://www.instagram.com/reels/Dhm-MPhhp67').kind, 'reel');
assert.ok(parseSocialLink('https://www.instagram.com/dr.naveen_ellangala/').error, 'a profile is not a post');

// YouTube forms.
const yt = 'dQw4w9WgXcQ';
for (const link of [`https://www.youtube.com/watch?v=${yt}&t=42s`, `https://youtu.be/${yt}?si=abc`, `https://m.youtube.com/watch?v=${yt}`,
  `https://www.youtube.com/embed/${yt}`, `<iframe src="https://www.youtube.com/embed/${yt}?si=x" title="x"></iframe>`]) {
  assert.deepEqual(parseSocialLink(link), { platform: 'youtube', kind: 'video', id: yt, url: `https://www.youtube.com/watch?v=${yt}` }, link);
}
assert.deepEqual(parseSocialLink(`https://youtube.com/shorts/${yt}?feature=share`), { platform: 'youtube', kind: 'short', id: yt, url: `https://www.youtube.com/shorts/${yt}` });

// Rejected: other sites, junk, scripts.
assert.ok(parseSocialLink('https://www.facebook.com/watch?v=123').error);
assert.ok(parseSocialLink('javascript:alert(1)').error);
assert.ok(parseSocialLink('<script>alert(1)</script>').error);
assert.ok(parseSocialLink('').error);

// Server normalisation: captions are plain text and capped; duplicates dropped; errors name the row.
const { items } = normalizeSocialMedia([
  { url: 'https://www.instagram.com/reel/Dhm-MPhhp67/?igsh=x', caption: '<b>Series 8</b> introduction' },
  { url: 'https://www.instagram.com/reel/Dhm-MPhhp67/', caption: 'duplicate' },
  { url: `https://youtu.be/${yt}`, caption: 'x'.repeat(500) }
]);
assert.equal(items.length, 2);
assert.equal(items[0].caption, 'Series 8 introduction');
assert.equal(items[1].caption.length, 200);
assert.match(normalizeSocialMedia([{ url: 'https://example.com/x' }]).error, /link 1/);
assert.deepEqual(normalizeSocialMedia(undefined), { items: [] });
assert.ok(normalizeSocialMedia('nope').error);
assert.ok(normalizeSocialMedia(Array(11).fill({ url: `https://youtu.be/${yt}` })).error);

// Rendering helpers.
assert.equal(socialEmbedUrl(reel), 'https://www.instagram.com/reel/Dhm-MPhhp67/embed/');
assert.equal(socialEmbedUrl({ platform: 'youtube', id: yt }), `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&modestbranding=1`);
assert.equal(socialPoster({ platform: 'youtube', id: yt }, '/x.jpg'), `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`);
assert.equal(socialPoster(reel, '/cover.jpg'), '/cover.jpg');
assert.equal(socialAspect(reel), '9 / 16');
assert.equal(socialAspect({ platform: 'youtube', kind: 'video' }), '16 / 9');

console.log('socialMedia tests passed');
