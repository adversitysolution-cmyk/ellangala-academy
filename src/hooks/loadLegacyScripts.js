const sources = [
  '/assets/vendors/jquery/jquery-3.6.0.min.js',
  '/assets/vendors/bootstrap/js/bootstrap.bundle.min.js',
  '/assets/vendors/jarallax/jarallax.min.js',
  '/assets/vendors/jquery-ajaxchimp/jquery.ajaxchimp.min.js',
  '/assets/vendors/jquery-appear/jquery.appear.min.js',
  '/assets/vendors/jquery-circle-progress/jquery.circle-progress.min.js',
  '/assets/vendors/jquery-magnific-popup/jquery.magnific-popup.min.js',
  '/assets/vendors/jquery-validate/jquery.validate.min.js',
  '/assets/vendors/nouislider/nouislider.min.js',
  '/assets/vendors/odometer/odometer.min.js',
  '/assets/vendors/swiper/swiper.min.js',
  '/assets/vendors/tiny-slider/tiny-slider.min.js',
  '/assets/vendors/wnumb/wNumb.min.js',
  '/assets/vendors/wow/wow.js',
  '/assets/vendors/isotope/isotope.js',
  '/assets/vendors/countdown/countdown.min.js',
  '/assets/vendors/owl-carousel/owl.carousel.min.js',
  '/assets/vendors/bxslider/jquery.bxslider.min.js',
  '/assets/vendors/bootstrap-select/js/bootstrap-select.min.js',
  '/assets/vendors/vegas/vegas.min.js',
  '/assets/vendors/jquery-ui/jquery-ui.js',
  '/assets/vendors/timepicker/timePicker.js',
  '/assets/vendors/circleType/jquery.circleType.js',
  '/assets/vendors/circleType/jquery.lettering.min.js',
  '/assets/vendors/polyglot-language-switcher/jquery.polyglot.language.switcher.js',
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
