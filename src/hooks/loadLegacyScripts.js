// Only the plugins the site actually runs (see useUterpyPlugins.js): jQuery
// and Owl Carousel (testimonial/home sliders), WOW (scroll animations) and
// Odometer (number counters). 21 other theme plugins (Bootstrap JS, jQuery UI,
// timepicker, Swiper, Isotope, Vegas, ...) were downloaded and executed on
// every page but never used; the timepicker also injected javascript: links
// into every page and tripped the CSP's inline-handler rule.
const sources = [
  '/assets/vendors/jquery/jquery-3.6.0.min.js',
  '/assets/vendors/odometer/odometer.min.js',
  '/assets/vendors/wow/wow.js',
  '/assets/vendors/owl-carousel/owl.carousel.min.js',
];

export function loadLegacyStyles() {
  const template = document.getElementById('legacy-page-styles');
  if (template) {
    template.replaceWith(template.content);
  }
}

let loading;

export function loadLegacyScripts() {
  if (window.__PRERENDER__) return Promise.resolve();
  if (!loading) {
    loadLegacyStyles();
    // Dynamic scripts download in parallel and run in insertion order.
    loading = Promise.all(sources.map((src) => new Promise((resolve) => {
      const script = document.createElement('script');
      script.async = false;
      script.src = src;
      script.onload = script.onerror = resolve;
      document.head.append(script);
    })));
  }
  return loading;
}
