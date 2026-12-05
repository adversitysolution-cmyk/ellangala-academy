import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function useUterpyPlugins() {
  const location = useLocation();

  useEffect(() => {
    // Skipped during the build-time prerender capture (scripts/prerender.mjs
    // sets this flag before the app loads) so the captured snapshot is pure
    // React/Helmet output. These plugins mutate the DOM directly (carousel
    // cloning, WOW.js classes); capturing their output would make the static
    // HTML diverge from what React's own hydration produces, causing a
    // hydration mismatch on every real visit. The plugins still run normally
    // for every real visitor immediately after hydration, same as today.
    if (typeof window !== 'undefined' && window.__PRERENDER__) {
      return;
    }

    let attempts = 0;
    const maxAttempts = 30; // Check up to 3 seconds
    let intervalId = null;
    let activeMouseMove = null;
    let activeScroll = null;

    const runInit = () => {
      if (typeof window === 'undefined' || !window.jQuery) {
        attempts++;
        if (attempts >= maxAttempts && intervalId) {
          clearInterval(intervalId);
        }
        return false;
      }

      if (intervalId) {
        clearInterval(intervalId);
      }

      const $ = window.jQuery;

      // 1. Preloader Fadeout on Route Change
      if ($('.preloader').length) {
        $('.preloader').fadeOut(200);
      }

      // 2. Search Overlay Toggle
      if ($('.search-toggler').length) {
        $('.search-toggler').off('click').on('click', function (e) {
          e.preventDefault();
          $('.search-popup').toggleClass('active');
          $('body').toggleClass('locked');
        });
      }

      // 3. Dynamic Background Images (data-background)
      if ($('[data-background]').length) {
        $('[data-background]').each(function () {
          const bg = $(this).attr('data-background');
          if (bg) {
            $(this).css('background-image', 'url(' + bg + ')');
          }
        });
      }

      // Steps 4-6 are deferred by two animation frames. Owl Carousel's loop
      // cloning, WOW.js's entrance-animation styling, and Odometer's counter
      // text are all heavy DOM mutations that, run synchronously on mount,
      // were firing before the browser's first real paint had a chance to
      // settle — the confirmed cause of Largest Contentful Paint never
      // resolving (PageSpeed Insights reported NO_LCP on this page; a direct
      // PerformanceObserver check reproduced zero LCP entries). Letting one
      // frame paint first, then running these, fixes that with no visible
      // change to any of the animations themselves.
      const runHeavyInit = () => {
      // 4. Owl Carousels
      if ($.fn && $.fn.owlCarousel) {
        if ($('.thm-owl__carousel').length) {
          $('.thm-owl__carousel').each(function () {
            const elm = $(this);
            if (!elm.hasClass('owl-loaded')) {
              const options = elm.data('owl-options') || {};
              const wantsAutoplay = options.autoplay === true;
              // Defer the FIRST autoplay transition until after the page has
              // fully loaded. An autoplaying hero that starts swapping its
              // full-bleed slide image within the first few seconds prevents
              // the browser's Largest Contentful Paint from ever settling on
              // a final candidate (confirmed: PageSpeed/real PerformanceObserver
              // both reported zero LCP entries). Letting the first slide paint
              // and settle before any transition fixes that, with no visible
              // change to the carousel's normal behavior afterward.
              elm.owlCarousel(wantsAutoplay ? { ...options, autoplay: false } : options);
              if (wantsAutoplay) {
                const autoplayTimeout = options.autoplayTimeout || 5000;
                const startAutoplay = () => {
                  setTimeout(() => {
                    elm.trigger('play.owl.autoplay', [autoplayTimeout]);
                  }, 500);
                };
                if (document.readyState === 'complete') {
                  startAutoplay();
                } else {
                  $(window).one('load', startAutoplay);
                }
              }
            }
          });
        }

        // Testimonial Carousel One
        if ($('.testimonial-carousel__one').length) {
          const myCarousel = $('.testimonial-carousel__one');
          if (myCarousel.hasClass('owl-loaded')) {
            myCarousel.trigger('destroy.owl.carousel');
            myCarousel.removeClass('owl-loaded');
          }
          const textCountWrap = $('.carousel-number-count');
          myCarousel
            .on('initialized.owl.carousel changed.owl.carousel', function (e) {
              const carousel = e.relatedTarget;
              if (!e.namespace || !carousel) return;
              const text =
                '<span class="current-number">' +
                (carousel.relative(carousel.current()) + 1) +
                '</span>' +
                '<span class="sep">/</span>' +
                '<span class="counted-number">' +
                carousel.items().length +
                '</span>';
              textCountWrap.html(text);
            })
            .owlCarousel({
              loop: true,
              items: 3,
              margin: 30,
              dots: true,
              nav: false,
              smartSpeed: 800,
              autoplay: true,
              autoplayTimeout: 5000,
              autoplayHoverPause: true,
              touchDrag: true,
              mouseDrag: true,
              responsive: {
                0: { items: 1 },
                600: { items: 1 },
                768: { items: 1 },
                992: { items: 2 },
                1200: { items: 3 },
              },
            });

          $('.testimonial-carousel-btn .left-btn').off('click').on('click', function (e) {
            e.preventDefault();
            myCarousel.trigger('prev.owl.carousel', [500]);
          });
          $('.testimonial-carousel-btn .right-btn').off('click').on('click', function (e) {
            e.preventDefault();
            myCarousel.trigger('next.owl.carousel', [500]);
          });
        }

        // Testimonial Three Carousel
        if ($('.testimonial-three__carousel').length && !$('.testimonial-three__carousel').hasClass('owl-loaded')) {
          $('.testimonial-three__carousel').owlCarousel({
            loop: true,
            autoplay: true,
            margin: 30,
            nav: false,
            dots: true,
            smartSpeed: 500,
            autoplayTimeout: 10000,
            responsive: {
              0: { items: 1 },
              768: { items: 1 },
              992: { items: 2 },
              1200: { items: 2 },
            },
          });
        }

        if ($('.main-slider-two__carousel').length && !$('.main-slider-two__carousel').hasClass('owl-loaded')) {
          $('.main-slider-two__carousel').owlCarousel({
            loop: true,
            margin: 0,
            nav: true,
            smartSpeed: 500,
            autoHeight: false,
            autoplay: true,
            dots: false,
            animateOut: 'slideOutDown',
            animateIn: 'slideInDown',
            navContainer: '.main-slider-two .custom-nav',
            autoplayTimeout: 10000,
            navText: [
              '<span class="icon-up-arrow1 left"></span>',
              '<span class="icon-up-arrow11"></span>',
            ],
            responsive: {
              0: { items: 1 },
              600: { items: 1 },
              800: { items: 1 },
              1024: { items: 1 },
              1200: { items: 1 },
              1920: { items: 1 },
            },
          });
        }

        // 4b. Accessible names for Owl Carousel nav arrows & dots (auto-generated
        // by the plugin with no text, which Lighthouse/axe flag as link/button-name
        // violations). Covers every carousel on every page.
        const labelOwlControls = function () {
          $('.owl-carousel').each(function () {
            const $carousel = $(this);
            $carousel.find('.owl-prev').attr('aria-label', 'Previous slide');
            $carousel.find('.owl-next').attr('aria-label', 'Next slide');
            $carousel.find('.owl-dot').each(function (idx) {
              $(this).attr('aria-label', 'Go to slide ' + (idx + 1));
            });
          });
        };
        // 4c. Hide Owl Carousel's loop-mode clones from assistive tech and crawlers.
        // `loop: true` duplicates each slide's DOM (headings included) 2-4x so the
        // carousel can scroll seamlessly; those duplicates are purely visual and
        // would otherwise read as repeated headings/testimonials to screen readers
        // and anything parsing the raw DOM. Mark them aria-hidden and remove their
        // interactive elements from the tab order, matching Owl Carousel's own
        // accessibility guidance.
        const hideOwlClones = function () {
          $('.owl-carousel .owl-item.cloned').each(function () {
            const $clone = $(this);
            $clone.attr('aria-hidden', 'true');
            $clone.find('a, button, input, textarea, select').attr('tabindex', '-1');
          });
        };

        const onOwlEvent = function () {
          labelOwlControls();
          hideOwlClones();
        };
        onOwlEvent();
        $(document)
          .off('initialized.owl.carousel changed.owl.carousel', '.owl-carousel')
          .on('initialized.owl.carousel changed.owl.carousel', '.owl-carousel', onOwlEvent);
      }

      // 5. WOW.js entrance animations
      if (window.WOW) {
        new window.WOW({
          boxClass: 'wow',
          animateClass: 'animated',
          offset: 0,
          mobile: false, // Prevents hidden offscreen overflow on small screens
          live: true,
        }).init();
      }

      // 6. Odometers / Counters
      if ($('.odometer').length && window.Odometer) {
        $('.odometer').each(function () {
          const countNumber = $(this).data('count');
          $(this).html(countNumber);
        });
      }
      };

      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(() => window.requestAnimationFrame(runHeavyInit));
      } else {
        runHeavyInit();
      }

      // 7. Accordions / FAQ
      if ($('.accrodion-grp').length) {
        const accrodionGrp = $('.accrodion-grp');
        accrodionGrp.each(function () {
          const accrodionName = $(this).data('grp-name');
          const Self = $(this);
          const accordion = Self.find('.accrodion');
          Self.find('.accrodion-content').hide();
          Self.find('.accrodion.active').find('.accrodion-content').show();
          accordion.each(function () {
            $(this).find('.accrodion-title').off('click').on('click', function () {
              if ($(this).parent().hasClass('active') === false) {
                $('.accrodion-grp[' + 'data-grp-name="' + accrodionName + '"]')
                  .find('.accrodion')
                  .removeClass('active');
                $('.accrodion-grp[' + 'data-grp-name="' + accrodionName + '"]')
                  .find('.accrodion-content')
                  .slideUp();
                $(this).parent().addClass('active');
                $(this).parent().find('.accrodion-content').slideDown();
              }
            });
          });
        });
      }

      // 8. Custom Cursor Tracker (Desktop only)
      if ($('.custom-cursor__cursor').length && window.matchMedia && !window.matchMedia('(pointer: coarse)').matches) {
        const cursor = document.querySelector('.custom-cursor__cursor');
        const cursorTwo = document.querySelector('.custom-cursor__cursor-two');

        if (activeMouseMove) {
          window.removeEventListener('mousemove', activeMouseMove);
        }
        activeMouseMove = (e) => {
          if (cursor && cursorTwo) {
            cursor.style.transform = `translate3d(calc(${e.clientX}px - 50%), calc(${e.clientY}px - 50%), 0)`;
            cursorTwo.style.left = e.clientX + 'px';
            cursorTwo.style.top = e.clientY + 'px';
          }
        };

        window.addEventListener('mousemove', activeMouseMove, { passive: true });
      }

      // 9. Preloader Hiding
      if ($('.preloader').length) {
        $('.preloader').fadeOut(300);
      }

      // 10. Scroll-to-Top Visibility on Scroll
      if (activeScroll) {
        window.removeEventListener('scroll', activeScroll);
      }
      activeScroll = () => {
        if ($('.scroll-to-top').length) {
          if (window.scrollY > 100) {
            $('.scroll-to-top').fadeIn(500);
          } else {
            $('.scroll-to-top').fadeOut(500);
          }
        }
      };

      window.addEventListener('scroll', activeScroll, { passive: true });
      return true;
    };

    const initialTimer = setTimeout(() => {
      if (!runInit()) {
        intervalId = setInterval(runInit, 100);
      }
    }, 100);

    return () => {
      clearTimeout(initialTimer);
      if (intervalId) clearInterval(intervalId);
      if (activeMouseMove) window.removeEventListener('mousemove', activeMouseMove);
      if (activeScroll) window.removeEventListener('scroll', activeScroll);
    };
  }, [location.pathname]);
}
