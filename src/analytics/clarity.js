import Clarity from '@microsoft/clarity';

// Microsoft Clarity (heatmaps + session recordings) for the public site.
// Project: https://clarity.microsoft.com, ID below. Clarity masks form inputs
// by default, but admin and login screens show members' personal data, so
// they are never recorded.
export const CLARITY_PROJECT_ID = 'zwf9o2b7pg';

const PRIVATE_PATHS = /^\/(admin|login)(\/|$)/;

export function startClarity() {
  if (typeof window === 'undefined') return;
  // Only the live site: not local dev, previews or the build-time prerenderer.
  if (window.__PRERENDER__ || window.location.hostname !== 'ellangala.com') return;
  if (PRIVATE_PATHS.test(window.location.pathname)) return;

  const init = () => Clarity.init(CLARITY_PROJECT_ID);
  // Start after the page has loaded so it never competes with first paint.
  const whenIdle = () =>
    'requestIdleCallback' in window ? window.requestIdleCallback(init, { timeout: 4000 }) : setTimeout(init, 1500);
  if (document.readyState === 'complete') whenIdle();
  else window.addEventListener('load', whenIdle, { once: true });
}
