import test from 'node:test';
import assert from 'node:assert/strict';
import { preloadKannadaFont } from './kannadaFontPreload.js';

const head = `<head>
  <link rel="preload" href="/assets/fonts/self-hosted/kumbh-sans-latin.woff2?v=20261229" as="font" type="font/woff2" crossorigin />
  <style>
    @font-face { font-family: 'Noto Sans Kannada'; src: url(/assets/fonts/self-hosted/noto-sans-kannada-kannada.woff2?v=20261229) format('woff2'); }
  </style>
</head>`;
const kannadaPreload = '<link rel="preload" href="/assets/fonts/self-hosted/noto-sans-kannada-kannada.woff2?v=20261229" as="font" type="font/woff2" crossorigin />';

test('pages with Kannada text preload the Kannada font, before the other font preloads', () => {
  const out = preloadKannadaFont(head, '<h1>ನಾವು ಸಂತೋಷವಾಗಿರೋದು ಹೇಗೆ?</h1>');
  assert.ok(out.includes(kannadaPreload));
  assert.ok(out.indexOf(kannadaPreload) < out.indexOf('kumbh-sans-latin.woff2'));
});

test('English-only pages are unchanged', () => {
  assert.equal(preloadKannadaFont(head, '<h1>Positive Workshops</h1>'), head);
});

test('idempotent, and a page without the self-hosted font face is unchanged', () => {
  const once = preloadKannadaFont(head, 'ಕನ್ನಡ');
  assert.equal(preloadKannadaFont(once, 'ಕನ್ನಡ'), once);
  assert.equal(preloadKannadaFont('<head></head>', 'ಕನ್ನಡ'), '<head></head>');
});
