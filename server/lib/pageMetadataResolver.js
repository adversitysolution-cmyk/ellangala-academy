import { siteConfig } from '../../src/seo/siteConfig.js';
import { homeContent } from '../../src/contents/home.content.js';
import { shopContent } from '../../src/contents/shop.content.js';
import { programsData } from '../../src/contents/programsData.content.js';
import { serviceDetailsContent } from '../../src/contents/serviceDetails.content.js';
import { blogContent } from '../../src/contents/blog.content.js';
import { mindGymAppFaqs } from '../../src/contents/mindGymAppFaq.content.js';
import { videos as videoList } from '../../src/contents/videos.content.js';
import { buildSeoTitle, fitSeoTitle, truncateMetaDescription, eventSeo, feedPostSeo, blogSeo } from '../../src/seo/seoTextHelpers.js';
import { blogSeoOverrides } from '../../src/seo/seoOverrides.js';
import { getStore, getDbProductById, getDbProducts } from '../db/store.js';
import { getCommunityPostById } from '../db/communityStore.js';
import {
  generateOrganizationSchema,
  generatePersonSchema,
  generateBreadcrumbSchema,
  generateBookSchema,
  generateEventSchema,
  generateArticleSchema,
  generateScholarlyArticleSchema,
  generateFAQSchema,
  generateCommunityPostSchema,
  generateDigitalResourceSchema,
  generateMobileAppSchema,
  generateProductCatalogSchema,
  generateVideoCollectionSchema
} from '../../src/seo/schemas/schemaGenerators.js';
import { getPageFaqData } from '../../src/contents/faq.content.js';
import { canonicalProgramPath } from './canonicalRedirects.js';
import { STATIC_PAGE_SEO } from '../../src/seo/staticPageSeo.js';

export async function resolvePageMetadata(pathname = '/') {
  const meta = await resolvePageMetadataInner(pathname);
  const cleanPath = pathname.split('?')[0].replace(/\/+$/, '') || '/';
  const shared = !meta.is404 && STATIC_PAGE_SEO[cleanPath];
  return shared ? { ...meta, ...shared } : meta;
}

async function resolvePageMetadataInner(pathname = '/') {
  const cleanPath = pathname.split('?')[0].replace(/\/+$/, '') || '/';
  const baseDomain = siteConfig.url || 'https://ellangala.com';

  // 1. Home Page
  if (cleanPath === '/') {
    return {
      title: siteConfig.defaultTitle,
      description: siteConfig.defaultDescription,
      canonical: `${baseDomain}/`,
      image: siteConfig.defaultOgImage,
      type: 'website',
      preloadImages: [
        { src: homeContent.slider[0].mobileBgImage, media: '(width < 768px)' },
        { src: homeContent.slider[0].bgImage, media: '(width >= 768px)' }
      ],
      schemas: [generateOrganizationSchema()]
    };
  }

  // 2. Founder Profile Page
  if (cleanPath === '/founder') {
    return {
      title: 'Dr. Naveen Ellangala | Founder, Ellangala’s Academy',
      description: 'Explore the biography, 16+ years of experience, publications, research, and mind training vision of Dr. Naveen Ellangala, Founder of Ellangala’s Academy.',
      canonical: `${baseDomain}/founder`,
      image: `${baseDomain}/assets/images/team/naveen-ellangala.png`,
      type: 'profile',
      schemas: [
        generatePersonSchema(),
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Dr. Naveen Ellangala', path: '/founder' }
        ])
      ]
    };
  }

  // 3. About Page
  if (cleanPath === '/about') {
    return {
      title: 'Positive Psychology & Mind Training | About Us',
      description: 'Learn about the mission, philosophy, and practical mind-training initiatives at Ellangala’s Academy founded by Dr. Naveen Ellangala.',
      canonical: `${baseDomain}/about`,
      image: siteConfig.defaultOgImage,
      type: 'website',
      schemas: [
        generateOrganizationSchema(),
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'About Us', path: '/about' }
        ])
      ]
    };
  }

  // 3b. Doctoral Research Page
  if (cleanPath === '/research' || cleanPath === '/doctoral-research' || cleanPath === '/perma-purandaradasa-research') {
    return {
      title: 'PERMA Model Research | Dr. Naveen Ellangala',
      description: 'Explore Dr. Naveen Ellangala’s doctoral research formulating a PERMA Model of Positive Psychology based on the literary works of Saint Purandaradasa.',
      canonical: `${baseDomain}/research`,
      image: `${baseDomain}/assets/images/team/naveen-ellangala.png`,
      type: 'article',
      schemas: [
        generateScholarlyArticleSchema(),
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Research', path: '/research' }
        ])
      ]
    };
  }

  // 4. Positive Workshops
  if (cleanPath === '/positive-workshops' || cleanPath === '/workshops') {
    return {
      title: 'Positive Workshops in Bengaluru & Karnataka',
      description: 'Interactive positive psychology, spiritual psychology, parenting, teaching, and workplace workshops by Dr. Naveen Ellangala across Bengaluru and Karnataka.',
      canonical: `${baseDomain}/positive-workshops`,
      image: `${baseDomain}/assets/images/services/positive-psychology.png`,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Positive Workshops', path: '/positive-workshops' }
        ])
      ]
    };
  }

  // 5. Positive Mentoring
  if (
    cleanPath === '/positive-mentoring' ||
    cleanPath === '/mentoring' ||
    cleanPath === '/1-on-1-mentoring' ||
    cleanPath === '/one-on-one-mentoring'
  ) {
    return {
      title: 'Positive Mentoring in Bengaluru & Online',
      description: 'Tailored 1-on-1 positive mentoring for students, parents, educators, and professionals by Dr. Naveen Ellangala, in Bengaluru, Karnataka and online.',
      canonical: `${baseDomain}/positive-mentoring`,
      image: `${baseDomain}/assets/images/services/therapy-v1-img1.png`,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Positive Mentoring', path: '/positive-mentoring' }
        ])
      ]
    };
  }

  // 6. MindGym & MindGym App
  if (cleanPath === '/mindgym' || cleanPath === '/mind-gym-programs') {
    return {
      title: 'Positive MindGym | Mind Training & Mental Fitness',
      description: 'Daily mental fitness workouts, cognitive drills, emotional hygiene routines, and guided practice created by Dr. Naveen Ellangala.',
      canonical: `${baseDomain}/mindgym`,
      image: `${baseDomain}/assets/images/services/mind-gym.png`,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Positive MindGym', path: '/mindgym' }
        ])
      ]
    };
  }

  if (cleanPath === '/mindgym/app') {
    return {
      title: 'Positive MindGym App | Daily Mind Training & Coaching',
      description: 'Free mind-training app for iOS & Android with guided breathwork, daily affirmations, and 1-on-1 coaching with Dr. Naveen Ellangala. Plans from ₹199/month.',
      canonical: `${baseDomain}/mindgym/app`,
      image: `${baseDomain}/assets/images/services/mind-gym.png`,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'MindGym', path: '/mindgym' },
          { name: 'App', path: '/mindgym/app' }
        ]),
        generateFAQSchema(mindGymAppFaqs),
        generateMobileAppSchema()
      ]
    };
  }

  // 7. Resources & Shop
  if (cleanPath === '/resources' || cleanPath === '/shop') {
    let catalogProducts = shopContent?.shop?.products || [];
    try {
      const dbProducts = await getDbProducts();
      if (Array.isArray(dbProducts) && dbProducts.length > 0) {
        const byId = new Map(catalogProducts.map((p) => [p.id, p]));
        for (const p of dbProducts) byId.set(p.id, p);
        catalogProducts = Array.from(byId.values());
      }
    } catch (_) {
      // static fallback already assigned above
    }
    return {
      title: '17 Published Books | Dr. Naveen Ellangala',
      description: 'Explore 17 published books, workbooks, and affirmation card sets on Positive Psychology, Bhagavad Gita for daily life, and purposeful living.',
      canonical: `${baseDomain}/resources`,
      image: `${baseDomain}/assets/images/books/Bhagavadgeetha for Meaningful Life.png`,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Resources', path: '/resources' }
        ]),
        generateProductCatalogSchema(catalogProducts)
      ]
    };
  }

  // 8. Individual Book / Shop Detail (`/shop/:id`, `/resources/:id`, `/shop-details`, etc.)
  if (
    cleanPath === '/shop-details' ||
    cleanPath === '/resources-details' ||
    cleanPath === '/services-details' ||
    cleanPath === '/service-details' ||
    cleanPath === '/personal-counselling'
  ) {
    return {
      title:
        cleanPath.includes('shop') || cleanPath.includes('resources')
          ? 'Book & Resource Details | Ellangala’s Academy'
          : 'Program & Service Details | Ellangala’s Academy',
      description: siteConfig.defaultDescription,
      canonical: `${baseDomain}${cleanPath}`,
      image: siteConfig.defaultOgImage,
      type: 'website'
    };
  }

  const shopMatch = cleanPath.match(/^\/(?:shop|resources|shop-details|resources-details)\/([a-zA-Z0-9_-]+)$/);
  if (shopMatch) {
    const productId = shopMatch[1].toLowerCase();
    // Products are DB-backed (the admin product editor writes to the
    // `products` table), so the DB is checked first and the static seed
    // list in shop.content.js is only a fallback — otherwise any product
    // added or edited purely through the admin panel gets no SEO metadata.
    let product = null;
    try {
      product = await getDbProductById(productId);
    } catch (_) {
      product = null;
    }
    if (!product) {
      product = (shopContent?.shop?.products || []).find(
        p => p.id?.toLowerCase() === productId || p.slug?.toLowerCase() === productId
      );
    }
    if (product && (!product.status || product.status === 'published')) {
      const bookImg = product.image || product.img || siteConfig.defaultOgImage;
      const desc = product.englishDescription || product.description || `Read ${product.title} by Dr. Naveen Ellangala. Published work exploring Positive Psychology and purposeful living.`;
      return {
        title: buildSeoTitle(product.title, ' | Dr. Naveen Ellangala'),
        description: truncateMetaDescription(desc),
        canonical: `${baseDomain}/shop/${product.id}`,
        image: bookImg.startsWith('http') ? bookImg : `${baseDomain}${bookImg.startsWith('/') ? bookImg : '/' + bookImg}`,
        type: 'book',
        schemas: [
          generateBookSchema(product),
          generateBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Resources', path: '/resources' },
            { name: product.title, path: `/shop/${product.id}` }
          ])
        ]
      };
    }
  }

  // 9. Program Details (`/programs/:slug`, `/services/:slug`, `/mentoring/:slug`, `/mindgym/:slug`)
  const programMatch = cleanPath.match(/^\/(?:programs|services|mentoring|mindgym)\/([a-zA-Z0-9_-]+)$/);
  if (programMatch) {
    const slug = programMatch[1];
    const program = programsData?.[slug];
    if (program) {
      const heroImg = program.heroImage || siteConfig.defaultOgImage;
      // One canonical per program regardless of which prefix was requested
      // (the other prefixes 301 to it; see canonicalRedirects.js).
      const programPath = canonicalProgramPath(slug) || cleanPath;
      return {
        title: buildSeoTitle(program.title),
        description: truncateMetaDescription(program.shortPositioning || program.whatIs?.content) || siteConfig.defaultDescription,
        canonical: `${baseDomain}${programPath}`,
        image: heroImg.startsWith('http') ? heroImg : `${baseDomain}${heroImg.startsWith('/') ? heroImg : '/' + heroImg}`,
        type: 'website',
        schemas: [
          generateBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Programs', path: '/positive-workshops' },
            { name: program.title, path: programPath }
          ])
        ]
      };
    }
    const service = serviceDetailsContent?.[slug];
    if (service) {
      const serviceImg = service.image || siteConfig.defaultOgImage;
      const servicePath = service.path || cleanPath;
      return {
        title: fitSeoTitle(service.title),
        description: truncateMetaDescription(service.tagline || service.text1) || siteConfig.defaultDescription,
        canonical: `${baseDomain}${servicePath}`,
        image: serviceImg.startsWith('http') ? serviceImg : `${baseDomain}${serviceImg.startsWith('/') ? serviceImg : '/' + serviceImg}`,
        type: 'website',
        schemas: [
          generateBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: service.headerTitle || service.title, path: servicePath }
          ])
        ]
      };
    }
  }

  // 10. Events Listing & Event Details (`/events` & `/events/:slug`)
  if (cleanPath === '/events') {
    return {
      title: 'Events & Live Mind Training Workshops | Ellangala’s Academy',
      description: 'Discover upcoming interactive webinars, offline workshops, and training series conducted by Dr. Naveen Ellangala.',
      canonical: `${baseDomain}/events`,
      image: siteConfig.defaultOgImage,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Events', path: '/events' }
        ])
      ]
    };
  }

  const eventMatch = cleanPath.match(/^\/events\/([a-zA-Z0-9_-]+)(?:\/register)?$/);
  if (eventMatch) {
    const eventSlug = eventMatch[1];
    const isRegister = cleanPath.endsWith('/register');
    try {
      const store = await getStore();
      const event = (store?.events || []).find(e => e.slug === eventSlug || e.id === eventSlug);
      if (event && ['published', 'completed', 'cancelled'].includes(event.status)) {
        const eventImg = event.seo?.image || event.image || siteConfig.defaultOgImage;
        const eventMeta = eventSeo(event, { register: isRegister });
        return {
          title: eventMeta.title,
          description: eventMeta.description || siteConfig.defaultDescription,
          canonical: `${baseDomain}/events/${event.id}${isRegister ? '/register' : ''}`,
          image: eventImg.startsWith('http') ? eventImg : `${baseDomain}${eventImg.startsWith('/') ? eventImg : '/' + eventImg}`,
          type: 'event',
          noindex: isRegister || Boolean(event.seo?.noindex),
          schemas: [
            generateEventSchema(event),
            generateBreadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: 'Events', path: '/events' },
              { name: event.title, path: `/events/${event.id}` }
            ]),
            Array.isArray(event.faqs) && event.faqs.length > 0
              ? generateFAQSchema(event.faqs.map(f => ({ q: f.question, a: f.answer })))
              : null
          ]
        };
      }
    } catch {
      // Ignore DB error and fallback
    }
    if (isRegister) {
      return {
        title: 'Event Registration | Ellangala’s Academy',
        description: siteConfig.defaultDescription,
        canonical: `${baseDomain}${cleanPath}`,
        image: siteConfig.defaultOgImage,
        type: 'website',
        noindex: true
      };
    }
  }

  // 11. Blog Listing & Blog Details (`/blog`, `/insights`, `/insights/:slug`, `/blog/:id`)
  if (cleanPath === '/blog' || cleanPath === '/insights') {
    return {
      title: 'Blog & Insights | Positive Psychology Articles',
      description: 'Read insightful articles on mental fitness, parenting, emotional hygiene, mindfulness, and the intersection of Indian wisdom with modern psychology.',
      canonical: `${baseDomain}/blog`,
      image: siteConfig.defaultOgImage,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' }
        ])
      ]
    };
  }

  if (cleanPath === '/blog-details') {
    return {
      title: 'Blog Article | Ellangala’s Academy',
      description: siteConfig.defaultDescription,
      canonical: `${baseDomain}/blog`,
      image: siteConfig.defaultOgImage,
      type: 'website'
    };
  }

  const blogMatch = cleanPath.match(/^\/(?:insights|blog|blog-details)\/([a-zA-Z0-9_-]+)$/);
  if (blogMatch) {
    const blogSlug = blogMatch[1];
    let blog = null;
    try {
      const store = await getStore();
      blog = (store?.blogs || []).find(b => b.slug === blogSlug || b.id === blogSlug);
    } catch {
      // fallback to static
    }
    if (!blog && blogContent?.list?.posts) {
      blog = blogContent.list.posts.find(p => p.slug === blogSlug || p.id === blogSlug);
    }
    if (blog && (!blog.status || blog.status === 'published')) {
      const blogImg = blog.image || blog.img || siteConfig.defaultOgImage;
      const coverImg = blogCoverImage(blog);
      return {
        // The article's cover photo is its Largest Contentful Paint element
        // (15 s on mobile in Lighthouse) but is only discovered after the app
        // renders: preload it from the server HTML. Listed before the shared
        // banner so it is requested first.
        preloadImages: coverImg ? [{ src: coverImg, media: 'all' }] : [],
        title: blogSeo(blog, blogSeoOverrides).title,
        description: blogSeo(blog, blogSeoOverrides).description || siteConfig.defaultDescription,
        canonical: `${baseDomain}/blog/${blog.slug || blog.id}`,
        image: blogImg.startsWith('http') ? blogImg : `${baseDomain}${blogImg.startsWith('/') ? blogImg : '/' + blogImg}`,
        type: 'article',
        noindex: Boolean(blog.seo?.noindex),
        schemas: [
          generateArticleSchema(blog),
          generateBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Blog', path: '/blog' },
            { name: blog.title, path: `/blog/${blog.slug || blog.id}` }
          ])
        ]
      };
    }
  }

  // 12. Contact, FAQ, Verify Certificate
  if (cleanPath === '/contact') {
    return {
      title: 'Contact Us | Ellangala’s Academy',
      description: 'Get in touch with Dr. Naveen Ellangala and the Ellangala’s Academy team for inquiries, workshop bookings, and program enrollments.',
      canonical: `${baseDomain}/contact`,
      image: siteConfig.defaultOgImage,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Contact Us', path: '/contact' }
        ])
      ]
    };
  }

  if (cleanPath === '/faq') {
    return {
      title: 'Frequently Asked Questions | Ellangala’s Academy',
      description: 'Find answers to common questions about workshops, positive mentoring, MindGym sessions, book orders, and enrollment at Ellangala’s Academy.',
      canonical: `${baseDomain}/faq`,
      image: siteConfig.defaultOgImage,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'FAQ', path: '/faq' }
        ])
      ]
    };
  }

  // 12b. Legal / Trust Pages
  const legalPages = {
    '/privacy-policy': {
      title: 'Privacy Policy | Ellangala’s Academy',
      description: 'How Ellangala’s Academy collects, uses, and protects the personal information of students, workshop participants, book buyers, and website visitors.',
      name: 'Privacy Policy'
    },
    '/terms': {
      title: 'Terms of Use | Ellangala’s Academy',
      description: 'The terms and conditions for using ellangala.com, enrolling in workshops and mentoring, and purchasing books and resources from Ellangala’s Academy.',
      name: 'Terms of Use'
    },
    '/refund-policy': {
      title: 'Refund & Cancellation Policy | Ellangala’s Academy',
      description: 'Refund and cancellation terms for workshop and mentoring enrolments, event registrations, and book orders at Ellangala’s Academy.',
      name: 'Refund & Cancellation Policy'
    },
    '/shipping-policy': {
      title: 'Shipping Policy | Ellangala’s Academy',
      description: 'Shipping timelines, charges, and delivery areas for physical book orders placed on ellangala.com.',
      name: 'Shipping Policy'
    }
  };
  if (legalPages[cleanPath]) {
    const page = legalPages[cleanPath];
    return {
      title: page.title,
      description: page.description,
      canonical: `${baseDomain}${cleanPath}`,
      image: siteConfig.defaultOgImage,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: page.name, path: cleanPath }
        ])
      ]
    };
  }

  if (cleanPath === '/verify-certificate' || cleanPath.startsWith('/verify/c/')) {
    return {
      title: 'Verify Certificate Authenticity | Ellangala’s Academy',
      description: 'Official online verification portal for workshop and program completion certificates issued by Ellangala’s Academy.',
      canonical: `${baseDomain}/verify-certificate`,
      image: siteConfig.defaultOgImage,
      type: 'website',
      noindex: cleanPath.startsWith('/verify/c/'),
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Verify Certificate', path: '/verify-certificate' }
        ])
      ]
    };
  }

  // 12b. Community Post Details & Feed OpenGraph Metadata
  if (['/feed/saved', '/feed/profile', '/community/saved', '/community/profile'].includes(cleanPath)) {
    return {
      title: 'Ellangala Feed | Saved & Profile | Ellangala’s Academy',
      description: 'View your saved reflections and activity on Ellangala Feed.',
      canonical: `${baseDomain}/feed`,
      image: `${baseDomain}/assets/images/og-share-card.jpg`,
      type: 'website',
      noindex: true
    };
  }

  const feedPostMatch = cleanPath.match(/^\/(?:feed|community)\/(?:posts\/)?([a-zA-Z0-9_-]+)$/);
  if (feedPostMatch) {
    const postId = feedPostMatch[1];
    let post = null;
    try {
      post = await getCommunityPostById(postId, { includeDrafts: false });
    } catch { }
    if (post) {
      const postSlug = post.slug || post.id;
      const rawImg = post.mediaUrls?.[0]?.mediaUrl;
      const postImg = rawImg
        ? (rawImg.startsWith('http') ? rawImg : `${baseDomain}${rawImg.startsWith('/') ? rawImg : '/' + rawImg}`)
        : `${baseDomain}/assets/images/og-share-card.jpg`;

      const postMeta = feedPostSeo(post);
      return {
        title: postMeta.title,
        description: postMeta.description || 'Explore daily positive psychology wisdom, mind training reflections, and mental fitness insights by Dr. Naveen Ellangala.',
        canonical: `${baseDomain}/feed/posts/${postSlug}`,
        image: postImg,
        type: 'article',
        noindex: postMeta.noindex,
        schemas: [
          generateCommunityPostSchema(post),
          generateBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Daily Feed', path: '/feed' },
            { name: post.title || 'Wisdom Reflection', path: `/feed/posts/${postSlug}` }
          ])
        ]
      };
    }
  }

  if (cleanPath === '/feed' || cleanPath === '/community') {
    return {
      title: 'Ellangala Feed | Daily Mind Training & Wisdom',
      description: 'Explore daily positive psychology insights, guided mental workouts, life reflections, and interactive mind training discussions with Dr. Naveen Ellangala.',
      canonical: `${baseDomain}/feed`,
      image: `${baseDomain}/assets/images/og-share-card.jpg`,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Daily Feed', path: '/feed' }
        ])
      ]
    };
  }

  // 12c. Free Resources & Video Hubs
  if (cleanPath === '/free-resources' || cleanPath === '/resources/free-downloads') {
    const canonicalUrl = `${baseDomain}/free-resources`;
    return {
      title: 'Free Bhagavad Gita Workbook | Ellangala’s Academy',
      description: 'Download the free Bhagavad Gita for a Meaningful Life workbook by Dr. Naveen Ellangala, in English and Kannada, blending spiritual wisdom with psychology.',
      canonical: canonicalUrl,
      image: siteConfig.defaultOgImage,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Bhagavad Gita for a Meaningful Life', path: '/free-resources' }
        ]),
        generateDigitalResourceSchema({
          id: 'english',
          name: 'Bhagavad Gita for a Meaningful Life (English)',
          description: 'A free reflection workbook taking readers chapter by chapter through the Bhagavad Gita, from spiritual and psychological perspectives.',
          pageUrl: '/free-resources',
          fileUrl: '/assets/pdfs/bhagavad-gita-for-meaningful-life-english.pdf',
          inLanguage: 'en'
        }),
        generateDigitalResourceSchema({
          id: 'kannada',
          name: 'ಅರ್ಥಪೂರ್ಣ ಜೀವನಕ್ಕಾಗಿ ಭಗವದ್ಗೀತೆ (Bhagavad Gita for a Meaningful Life, Kannada)',
          description: 'ಆಧ್ಯಾತ್ಮಿಕ ಮತ್ತು ಮನೋವಿಜ್ಞಾನದ ನೆಲೆಯಲ್ಲಿ ಭಗವದ್ಗೀತೆಯ ಅಧ್ಯಾಯವಾರು ಪ್ರತಿಬಿಂಬ ಕಾರ್ಯಪುಸ್ತಕ.',
          pageUrl: '/free-resources',
          fileUrl: '/assets/pdfs/bhagavad-gita-for-meaningful-life-kannada.pdf',
          inLanguage: 'kn'
        })
      ]
    };
  }

  if (cleanPath === '/meditation-music' || cleanPath === '/resources/meditation' || cleanPath === '/meditation') {
    return {
      title: 'Meditation & Mind Training Music | Ellangala’s Academy',
      description: 'Explore uplifting and calming meditation audio, contemplative frequencies, and soothing compositions.',
      canonical: `${baseDomain}/meditation`,
      image: siteConfig.defaultOgImage,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Meditation & Music', path: '/meditation' }
        ])
      ]
    };
  }

  if (cleanPath === '/videos-on-talks' || cleanPath === '/resources/videos' || cleanPath === '/videos') {
    return {
      title: 'Videos & Keynote Talks | Dr. Naveen Ellangala',
      description: 'Watch keynote talks, free masterclasses, and mind training lectures by Dr. Naveen Ellangala on wellness, positive psychology, and resilience.',
      canonical: `${baseDomain}/videos`,
      image: siteConfig.defaultOgImage,
      type: 'website',
      schemas: [
        generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Videos', path: '/videos' }
        ]),
        generateVideoCollectionSchema(videoList)
      ]
    };
  }

  // 12d. Cart, Checkout, Order Tracking & Protected Admin Pages
  if (
    ['/cart', '/checkout', '/track-order', '/login'].includes(cleanPath) ||
    cleanPath === '/admin' ||
    cleanPath.startsWith('/admin/')
  ) {
    return {
      title: cleanPath.startsWith('/admin') || cleanPath === '/login'
        ? 'Admin Portal | Ellangala’s Academy'
        : `${cleanPath.slice(1).replace(/-/g, ' ').toUpperCase()} | Ellangala’s Academy`,
      description: siteConfig.defaultDescription,
      canonical: `${baseDomain}${cleanPath}`,
      image: siteConfig.defaultOgImage,
      type: 'website',
      noindex: true
    };
  }

  // 13. Default 404 Fallback for Unknown URLs
  return {
    is404: true,
    title: `Page Not Found (404) | ${siteConfig.name}`,
    description: 'The requested page could not be found. Explore our positive psychology workshops, books, and resources.',
    canonical: `${baseDomain}${cleanPath === '/' ? '/' : cleanPath}`,
    image: siteConfig.defaultOgImage,
    type: 'website',
    noindex: true,
    schemas: [generateOrganizationSchema()]
  };
}

// Same image the article page shows as its cover (resolveBlogImg in
// src/pages/BlogDetails.jsx): a built-in post's image wins over the record's
// own, then the record's image, then the default. Keep the two in step, or
// the preload fetches an image the page never uses.
const DEFAULT_BLOG_COVER = '/assets/images/blog/blog-mind-gym.webp';
function blogCoverImage(item) {
  const posts = blogContent?.list?.posts || [];
  const title = (item.title || '').trim().toLowerCase();
  const match = posts.find((b) => b.id === item.id || b.slug === item.slug || (b.title && title && b.title.trim().toLowerCase() === title));
  const src = (match && (match.image || match.img))
    || (typeof item.image === 'string' && item.image.trim())
    || (typeof item.img === 'string' && item.img.trim())
    || DEFAULT_BLOG_COVER;
  return src.startsWith('/') ? src : null;
}

const PAGE_HEADER_BANNER = '/assets/images/backgrounds/page-header-hero-bg.webp';
const NO_BANNER_PATHS = /^\/(?:$|founder$|mindgym\/app$|feed(?:\/|$)|community(?:\/|$)|admin(?:\/|$)|login$)/;

function usesPageHeaderBanner(canonical) {
  try {
    return !NO_BANNER_PATHS.test(new URL(canonical).pathname);
  } catch {
    return false;
  }
}

export function buildHeadTagsHtml(meta) {
  const allSchemas = [...(meta.schemas || [])];
  // A page that already supplies its own FAQPage schema (e.g. an event with
  // its own FAQs) keeps that one - adding the generic catalog FAQs here too
  // would inject a second FAQPage schema that doesn't match what's visible.
  const hasOwnFaqSchema = allSchemas.some(s => s && s['@type'] === 'FAQPage');
  if (meta.canonical && !hasOwnFaqSchema) {
    try {
      const parsedPath = new URL(meta.canonical).pathname || '/';
      const pageFaq = getPageFaqData(parsedPath);
      if (pageFaq && pageFaq.faqs && pageFaq.faqs.length > 0) {
        const faqSchema = generateFAQSchema(pageFaq.faqs);
        if (faqSchema) {
          allSchemas.push(faqSchema);
        }
      }
    } catch (_) {}
  }

  const schemasHtml = allSchemas
    .filter(Boolean)
    .map(s => `<script type="application/ld+json">${JSON.stringify(s).replace(/</g, '\\u003c')}</script>`)
    .join('\n    ');

  const robotsContent = meta.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  // Every tag below carries data-ssr-seo so the client can remove this
  // server-rendered copy once React/Helmet mounts and takes over the head
  // for the current route - without it, Helmet's own tags end up duplicated
  // alongside these for any crawler or browser that executes JavaScript.
  const schemasHtmlTagged = schemasHtml.replace(/<script type="application\/ld\+json">/g, '<script type="application/ld+json" data-ssr-seo="true">');

  // Inner pages open with the shared PageHeader banner, which is a CSS
  // background the browser only discovers after the app renders; it was the
  // Largest Contentful Paint element (9-10 s on mobile in Lighthouse).
  // Preloading it from the server HTML starts the download immediately.
  // Pages without the banner (home, founder, MindGym app, feed, admin) skip it.
  const preloadImages = [...(meta.preloadImages ?? [])];
  if (usesPageHeaderBanner(meta.canonical) && !preloadImages.some((img) => img.src === PAGE_HEADER_BANNER)) {
    preloadImages.push({ src: PAGE_HEADER_BANNER, media: 'all' });
  }
  const preloadHtml = preloadImages.map(({ src, media }) =>
    `<link rel="preload" as="image" href="${escapeHtml(src)}" media="${escapeHtml(media)}" fetchpriority="high" data-ssr-seo="true" />`
  ).join('\n    ');

  return `
    ${preloadHtml}<title data-ssr-seo="true">${escapeHtml(meta.title)}</title>
    <meta name="description" content="${escapeHtml(meta.description)}" data-ssr-seo="true" />
    ${meta.is404 ? '' : `<link rel="canonical" href="${escapeHtml(meta.canonical)}" data-ssr-seo="true" />`}
    <meta name="robots" content="${robotsContent}" data-ssr-seo="true" />

    <!-- Open Graph / Social Media -->
    <meta property="og:site_name" content="${escapeHtml(siteConfig.name)}" data-ssr-seo="true" />
    <meta property="og:title" content="${escapeHtml(meta.title)}" data-ssr-seo="true" />
    <meta property="og:description" content="${escapeHtml(meta.description)}" data-ssr-seo="true" />
    <meta property="og:url" content="${escapeHtml(meta.canonical)}" data-ssr-seo="true" />
    <meta property="og:type" content="${escapeHtml(meta.type || 'website')}" data-ssr-seo="true" />
    <meta property="og:image" content="${escapeHtml(meta.image || siteConfig.defaultOgImage)}" data-ssr-seo="true" />
    <meta property="og:locale" content="en_US" data-ssr-seo="true" />

    <!-- Twitter / X Cards -->
    <meta name="twitter:card" content="summary_large_image" data-ssr-seo="true" />
    <meta name="twitter:site" content="${escapeHtml(siteConfig.twitterHandle)}" data-ssr-seo="true" />
    <meta name="twitter:title" content="${escapeHtml(meta.title)}" data-ssr-seo="true" />
    <meta name="twitter:description" content="${escapeHtml(meta.description)}" data-ssr-seo="true" />
    <meta name="twitter:image" content="${escapeHtml(meta.image || siteConfig.defaultOgImage)}" data-ssr-seo="true" />

    <!-- Schema.org JSON-LD Structured Data -->
    ${schemasHtmlTagged}
  `.trim();
}

export function buildPageSummaryHtml(meta) {
  return `<main class="page-summary">
    <h1>${escapeHtml(meta.title.split(' | ')[0])}</h1>
    <p>${escapeHtml(meta.description)}</p>
    <nav aria-label="Explore Ellangala’s Academy">
      <a href="/">Home</a>
      <a href="/positive-workshops">Workshops</a>
      <a href="/positive-mentoring">Mentoring</a>
      <a href="/mindgym">MindGym</a>
      <a href="/resources">Books</a>
      <a href="/contact">Contact</a>
    </nav>
  </main>`;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
