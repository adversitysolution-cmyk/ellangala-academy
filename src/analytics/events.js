// Conversion events for the site's existing GA4 tag (gtag is defined in
// public/assets/js/analytics.js and queues until Tag Manager loads).
// Privacy: only these whitelisted, non-personal parameters are ever sent —
// never names, phone numbers, emails, messages or payment details.
const ALLOWED_PARAMS = new Set(['form', 'program', 'event_id', 'paid']);

export function trackEvent(name, params = {}) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function' || window.__PRERENDER__) return;
  const safe = {};
  for (const [key, value] of Object.entries(params)) {
    if (ALLOWED_PARAMS.has(key) && value !== undefined && value !== null && value !== '') {
      safe[key] = typeof value === 'string' ? value.slice(0, 100) : value;
    }
  }
  try {
    window.gtag('event', name, safe);
  } catch {
    // Analytics must never break a form.
  }
}
