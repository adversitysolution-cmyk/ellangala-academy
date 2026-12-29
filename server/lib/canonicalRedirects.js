import { programsData } from '../../src/contents/programsData.content.js';
import { serviceDetailsContent } from '../../src/contents/serviceDetails.content.js';
import { getStore } from '../db/store.js';
import { redirectTarget } from './redirectTarget.js';

// One-hop 301s from alias URLs to the single canonical URL of the same page.
//
// These routes all rendered a full copy of another page with HTTP 200 and a
// <link rel="canonical"> pointing elsewhere (Search Console: "Alternate page
// with proper canonical tag" / "Duplicate without user-selected canonical"),
// and some aliases were self-canonical copies of a canonical page ("Google
// chose a different canonical"). A permanent redirect consolidates them.
// Only proven-equivalent aliases are listed; query strings are preserved.

const EXACT = new Map([
  ['/workshops', '/positive-workshops'],
  ['/mentoring', '/positive-mentoring'],
  ['/1-on-1-mentoring', '/positive-mentoring'],
  ['/one-on-one-mentoring', '/positive-mentoring'],
  ['/mind-gym-programs', '/mindgym'],
  ['/doctoral-research', '/research'],
  ['/perma-purandaradasa-research', '/research'],
  ['/blog-details', '/blog'],
  ['/resources/videos', '/videos'],
  ['/resources/free-downloads', '/free-resources'],
  // Both render the default "Mind Gym Centre" service page.
  ['/services-details', '/mindgym/mind-gym'],
  ['/service-details', '/mindgym/mind-gym'],
  // No product selected: the catalog is the closest equivalent.
  ['/shop-details', '/resources'],
  ['/resources-details', '/resources'],
  ['/community', '/feed'],
  ['/community/saved', '/feed/saved'],
  ['/community/profile', '/feed/profile'],
  ['/index.html', '/'],
  // Server metadata described these as the meditation/videos pages, but the
  // app has no route for them, so visitors and Google got a rendered 404 on
  // an HTTP 200 (soft 404).
  ['/meditation-music', '/meditation'],
  ['/videos-on-talks', '/videos']
]);

// /resources/<x> is a product alias except for these real /resources pages.
const RESOURCE_PAGES = new Set(['videos', 'meditation', 'free-downloads']);
const FEED_PAGES = new Set(['posts', 'saved', 'profile']);

// Canonical URL of a program/service page, matching the sitemap:
// workshops under /programs, mentoring under /mentoring, MindGym pages under
// their own declared path.
export function canonicalProgramPath(slug) {
  const program = programsData?.[slug];
  if (program) return `/${program.type === 'mentoring' ? 'mentoring' : 'programs'}/${program.slug || slug}`;
  const service = serviceDetailsContent?.[slug];
  if (service?.path && /^\/mindgym\//.test(service.path)) return service.path;
  return null;
}

const isEventId = (value) => /^EVT-\d{4}-\d{4}$/i.test(value);

async function canonicalEventPath(slug, suffix) {
  if (isEventId(slug)) return null;
  try {
    const store = await getStore();
    const event = (store?.events || []).find((e) => e.slug === slug);
    if (event?.id && event.id !== slug) return `/events/${event.id}${suffix}`;
  } catch {
    // Store unavailable: leave the request alone rather than guess.
  }
  return null;
}

export async function resolveCanonicalRedirect(rawPath, query = {}) {
  const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;

  // WordPress-era query URLs on the homepage (/?p=123, /?page_id=4).
  if (path === '/' && (query.p !== undefined || query.page_id !== undefined)) return { target: '/', dropQuery: ['p', 'page_id'] };

  if (EXACT.has(path)) return { target: EXACT.get(path) };

  let m;
  if ((m = path.match(/^\/blog-details\/([A-Za-z0-9_-]+)$/))) return { target: `/blog/${m[1]}` };
  if ((m = path.match(/^\/(?:shop-details|resources-details)\/([A-Za-z0-9_-]+)$/))) return { target: `/shop/${m[1]}` };
  if ((m = path.match(/^\/resources\/([A-Za-z0-9_-]+)$/)) && !RESOURCE_PAGES.has(m[1])) return { target: `/shop/${m[1]}` };
  if ((m = path.match(/^\/community\/posts\/([A-Za-z0-9_-]+)$/))) return { target: `/feed/posts/${m[1]}` };
  if ((m = path.match(/^\/feed\/([A-Za-z0-9_-]+)$/)) && !FEED_PAGES.has(m[1])) return { target: `/feed/posts/${m[1]}` };

  if ((m = path.match(/^\/(programs|services|mentoring|mindgym)\/([A-Za-z0-9_-]+)$/))) {
    const canonical = canonicalProgramPath(m[2]);
    if (canonical && canonical !== path) return { target: canonical };
  }

  if ((m = path.match(/^\/events\/([A-Za-z0-9_-]+)(\/register)?$/))) {
    const target = await canonicalEventPath(m[1], m[2] || '');
    if (target) return { target };
  }

  return null;
}

export function canonicalRedirects() {
  return async (req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method)) return next();
    const p = req.path;
    if (p.startsWith('/api/') || p.startsWith('/assets/') || p.startsWith('/uploads/')) return next();
    let result;
    try {
      result = await resolveCanonicalRedirect(p, req.query || {});
    } catch {
      return next();
    }
    if (!result) return next();
    const params = new URLSearchParams(req._parsedUrl?.search || '');
    for (const key of result.dropQuery || []) params.delete(key);
    const qs = params.toString();
    return res.redirect(301, redirectTarget(req, result.target + (qs ? `?${qs}` : ''), { keepQuery: false }));
  };
}
