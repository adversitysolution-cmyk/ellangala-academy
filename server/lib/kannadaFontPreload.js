// PERF-01: the self-hosted Kannada font (index.html) is not preloaded on every
// page, only on snapshots whose content has Kannada text. Without the
// preload it arrived ~3 s after first paint on slow mobile and the Kannada
// text re-flowed (layout shift, late LCP). The URL is read from the page's own
// @font-face rule so a version query added at build time is kept.
const KANNADA_TEXT = /[\u0C80-\u0CFF]/;
const KANNADA_FONT_URL = /url\((\/assets\/fonts\/self-hosted\/noto-sans-kannada-[^)]+\.woff2[^)]*)\)/;
export function preloadKannadaFont(html, content) {
  const href = html.match(KANNADA_FONT_URL)?.[1];
  if (!href || !KANNADA_TEXT.test(content) || html.includes(`rel="preload" href="${href}"`)) return html;
  return html.replace(/<link rel="preload" href="\/assets\/fonts\/self-hosted\//,
    (first) => `<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin />\n  ${first}`);
}
