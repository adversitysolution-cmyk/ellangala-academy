if (!window.__PRERENDER__) {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', 'G-D88P4F0878', { send_page_view: true, page_location: location.href });
  let timer;
  function startAnalytics() {
    clearTimeout(timer);
    window.removeEventListener('pointerdown', startAnalytics);
    window.removeEventListener('keydown', startAnalytics);
    if (document.getElementById('academy-gtm')) return;
    for (const [id, url] of [
      ['academy-gtm', 'https://www.googletagmanager.com/gtm.js?id=GTM-KWG628JN'],
      ['academy-ga4', 'https://www.googletagmanager.com/gtag/js?id=G-D88P4F0878']
    ]) {
      const script = document.createElement('script');
      script.id = id;
      script.async = true;
      script.src = url;
      document.head.append(script);
    }
  }
  // Every page (not only the homepage) loads Tag Manager after the first
  // interaction or shortly after load: GTM's ~0.5 MB of script was the largest
  // main-thread cost on mobile (Lighthouse TBT, Search Console INP). The
  // config above is queued immediately, so the page view is still recorded.
  window.addEventListener('pointerdown', startAnalytics, { once: true, passive: true });
  window.addEventListener('keydown', startAnalytics, { once: true });
  window.addEventListener('load', () => { timer = setTimeout(startAnalytics, 1800); }, { once: true });
}
