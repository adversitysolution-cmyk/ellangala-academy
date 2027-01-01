import { siteConfig } from '../siteConfig.js';
import { plainTextFromHtml, truncateMetaDescription } from '../seoTextHelpers.js';
import { feedPostPlainText } from '../../shared/feedPostBody.js';

export function generateOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": ["EducationalOrganization", "LocalBusiness"],
    "@id": `${siteConfig.url}/#organization`,
    "name": siteConfig.name,
    "legalName": siteConfig.legalName,
    "url": siteConfig.url,
    "logo": `${siteConfig.url}/assets/images/resources/footer-logo.png`,
    "image": `${siteConfig.url}/assets/images/team/naveen-ellangala.jpg`,
    "description": siteConfig.defaultDescription,
    "email": siteConfig.contact.email,
    "telephone": siteConfig.contact.phone,
    "priceRange": "₹₹",
    "openingHours": siteConfig.contact.openingHours || "Mo-Fr 08:00-18:30",
    "openingHoursSpecification": [
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        "opens": "08:00",
        "closes": "18:30"
      }
    ],
    "address": {
      "@type": "PostalAddress",
      "streetAddress": siteConfig.contact.streetAddress || "410, C Block, Radiant Karel, Nayandahalli",
      "addressLocality": siteConfig.contact.city || "Bengaluru",
      "addressRegion": siteConfig.contact.state || "Karnataka",
      "postalCode": siteConfig.contact.postalCode || "560039",
      "addressCountry": "IN"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": 12.9352,
      "longitude": 77.5186
    },
    "hasMap": "https://maps.google.com/maps?q=Radiant+Karel,+Nayandahalli,+Bengaluru,+Karnataka+560039",
    "areaServed": [
      {
        "@type": "City",
        "name": "Bengaluru"
      },
      {
        "@type": "State",
        "name": "Karnataka"
      },
      {
        "@type": "State",
        "name": "Kerala"
      },
      {
        "@type": "Country",
        "name": "India"
      }
    ],
    "founder": {
      "@type": "Person",
      "@id": `${siteConfig.url}/founder/#person`,
      "name": siteConfig.founder.name,
      "jobTitle": siteConfig.founder.title
    },
    "contactPoint": {
      "@type": "ContactPoint",
      "telephone": siteConfig.contact.phone,
      "contactType": "customer service",
      "email": siteConfig.contact.email,
      "areaServed": ["Bengaluru", "Karnataka", "Kerala", "IN"],
      "availableLanguage": ["English", "Kannada"]
    },
    ...(siteConfig.organizationSocialLinks?.length ? { "sameAs": siteConfig.organizationSocialLinks } : {})
  };
}

export function generateLocalBusinessSchema() {
  return generateOrganizationSchema();
}

export function generatePersonSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${siteConfig.url}/founder/#person`,
    "name": "Dr. Naveen Ellangala",
    "honorificPrefix": "Dr.",
    "jobTitle": "Positive Psychologist, Holistic Life Coach, Psychotherapist, Author & Mind Trainer",
    "description": "Positive Psychologist, Holistic Life Coach, Psychotherapist, International Certified NLP Counsellor, CBT Practitioner, Motivational Speaker, Writer, Poet, Hypnotherapist, Yoga Teacher, and author of 17 books, with over 16 years of experience in mental wellbeing, self-awareness, and meaningful living.",
    "url": `${siteConfig.url}/founder`,
    "image": siteConfig.founder.image,
    "hasCredential": [
      {
        "@type": "EducationalOccupationalCredential",
        "credentialCategory": "degree",
        "name": "Ph.D. in Positive Psychology",
        "description": "Doctoral research: 'A Study and Formulation of a PERMA Model of Positive Psychology Based on the Literary Works of Saint Purandaradasa'"
      },
      {
        "@type": "EducationalOccupationalCredential",
        "credentialCategory": "degree",
        "name": "M.Sc. in Psychology"
      },
      {
        "@type": "EducationalOccupationalCredential",
        "credentialCategory": "degree",
        "name": "M.B.A. in Human Resources (HR)"
      },
      {
        "@type": "EducationalOccupationalCredential",
        "credentialCategory": "certificate",
        "name": "N.L.P (Neuro Linguistic Programming) Practitioner & Counsellor"
      },
      {
        "@type": "EducationalOccupationalCredential",
        "credentialCategory": "certificate",
        "name": "C.B.T (Cognitive Behaviour Therapy) Practitioner"
      },
      {
        "@type": "EducationalOccupationalCredential",
        "credentialCategory": "certificate",
        "name": "Clinical Hypnotherapist"
      },
      {
        "@type": "EducationalOccupationalCredential",
        "credentialCategory": "certificate",
        "name": "Y.I.C (Yoga Instructor Course) Certified Teacher"
      },
      {
        "@type": "EducationalOccupationalCredential",
        "credentialCategory": "certificate",
        "name": "Psychotherapy & Reflexology Practitioner"
      }
    ],
    "award": [
      "Samskrithi Puraskritharu Prashasthi — Megamarati Kannada Matu Sahithya Vedike, Bangalore",
      "Kuvempu Rajya Prashasthi — Balaku Trust, Bangalore",
      "Samaja Seva Prashasthi — Vishwa Kannada Sahithya Mattu Samskrithika Samsthe, Bangalore",
      "Praja Vibhushana Rastra Prashasthi — Karunadu Seva Trust(R), Mysore",
      "Navaparva Satya Sachi Prashasthi — Nava Parva Foundation(R), Bangalore",
      "Best Educationalist — Jidayu Staffing Force Private Limited",
      "Rajyotsava Prashasthi — Kasturi Shrigannada Vedike, Mandya"
    ],
    "worksFor": {
      "@type": "EducationalOrganization",
      "@id": `${siteConfig.url}/#organization`,
      "name": siteConfig.name,
      "url": siteConfig.url
    },
    "memberOf": [
      {
        "@type": "Organization",
        "name": "International Mental Health Forum"
      },
      {
        "@type": "Organization",
        "name": "Jnanakoota Foundation",
        "url": "http://jnanakoota.org/"
      }
    ],
    "knowsAbout": [
      "Positive Psychology",
      "PERMA Model of Wellbeing",
      "Literary Works & Philosophy of Saint Purandaradasa",
      "Mind Training & Emotional Hygiene",
      "Mental Fitness & Resilience",
      "Cognitive Behaviour Therapy (CBT)",
      "Neuro Linguistic Programming (NLP)",
      "Spiritual Psychology & Indian Wisdom",
      "Positive Parenting & Child Psychology"
    ],
    "alumniOf": [
      {
        "@type": "EducationalOrganization",
        "name": "Bangalore University",
        "sameAs": "https://bangaloreuniversity.karnataka.gov.in/"
      },
      {
        "@type": "EducationalOrganization",
        "name": "Mangalore University",
        "sameAs": "https://www.mangaloreuniversity.ac.in/"
      },
      {
        "@type": "EducationalOrganization",
        "name": "S-VYASA Yoga University (Swami Vivekananda Yoga Anusandhana Samsthana)",
        "sameAs": "https://svyasa.edu.in/"
      }
    ],
    "sameAs": siteConfig.socialLinks
  };
}

export function generateBreadcrumbSchema(items = []) {
  const itemListElement = items.map((item, index) => ({
    "@type": "ListItem",
    "position": index + 1,
    "name": item.name,
    "item": item.path.startsWith('http') ? item.path : `${siteConfig.url}${item.path.startsWith('/') ? item.path : '/' + item.path}`
  }));

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": itemListElement
  };
}

export function generateCourseSchema(program) {
  const isMentoring = program.type === 'mentoring';
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    "name": program.title,
    "description": program.shortPositioning || program.whatIs?.content,
    "image": program.heroImage ? `${siteConfig.url}${program.heroImage}` : undefined,
    "inLanguage": ["en", "kn"],
    "provider": {
      "@type": "EducationalOrganization",
      "@id": `${siteConfig.url}/#organization`,
      "name": siteConfig.name,
      "sameAs": siteConfig.url
    },
    "hasCourseInstance": {
      "@type": "CourseInstance",
      "courseMode": isMentoring ? ["Onsite", "Online"] : ["Onsite", "Online"],
      "courseWorkload": isMentoring ? "1-on-1 session" : "Group workshop",
      "location": {
        "@type": "Place",
        "name": "Bengaluru, Karnataka, India"
      },
      "instructor": {
        "@type": "Person",
        "@id": `${siteConfig.url}/founder/#person`,
        "name": "Dr. Naveen Ellangala"
      }
    }
  };
}

export function generateVideoCollectionSchema(videos = []) {
  const itemListElement = videos
    .filter((v) => v && v.id)
    .map((v, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "item": {
        "@type": "VideoObject",
        "name": v.title,
        "description": v.title,
        "thumbnailUrl": `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
        "embedUrl": `https://www.youtube.com/embed/${v.id}`,
        "contentUrl": `https://www.youtube.com/watch?v=${v.id}`,
        "publisher": v.channel ? { "@type": "Organization", "name": v.channel } : undefined
      }
    }));

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "itemListElement": itemListElement
  };
}

export function generateProductCatalogSchema(products = []) {
  const itemListElement = products
    .filter((p) => p && p.id)
    .map((p, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "url": `${siteConfig.url}/shop/${p.id}`,
      "name": p.title
    }));

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "itemListElement": itemListElement
  };
}

export function generateBookSchema(book) {
  if (!book) return null;
  const bookSlug = book.id || book.slug;
  const rawImg = book.image || book.img || '';
  const fullImage = rawImg.startsWith('http')
    ? rawImg
    : `${siteConfig.url}${rawImg.startsWith('/') ? rawImg : '/' + rawImg}`;
  const languageCode = book.inLanguage || (book.language === 'Kannada' ? 'kn' : 'en');
  const descriptionText = book.englishDescription || book.description || book.title;

  return {
    "@context": "https://schema.org",
    "@type": ["Book", "Product"],
    "@id": `${siteConfig.url}/shop/${bookSlug}/#book`,
    "name": book.title,
    "sku": bookSlug,
    "brand": {
      "@type": "Organization",
      "name": siteConfig.name
    },
    "author": {
      "@type": "Person",
      "@id": `${siteConfig.url}/founder/#person`,
      "name": book.author || siteConfig.founder.name,
      "url": `${siteConfig.url}/founder`
    },
    "inLanguage": languageCode,
    "publisher": book.publisher || siteConfig.name,
    "url": `${siteConfig.url}/shop/${bookSlug}`,
    "image": fullImage,
    "description": descriptionText,
    "offers": {
      "@type": "Offer",
      "priceCurrency": "INR",
      "price": book.numericPrice ? String(book.numericPrice) : (book.price?.replace(/[^0-9.]/g, '') || "0"),
      "availability": book.inStock === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      "url": `${siteConfig.url}/shop/${bookSlug}`
    }
  };
}

// EVT-01: only times the event actually has. A missing start time was
// published as 10:00 and a missing end as 13:00; Schema.org accepts a plain
// date, so an event with no confirmed time gets date-only values.
const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;
function eventStartDate(event) {
  return HH_MM.test(event.startTime || '') ? `${event.date}T${event.startTime}:00+05:30` : event.date;
}
function eventEndDate(event) {
  const endDay = event.endDate && event.endDate >= event.date ? event.endDate : event.date;
  // An end time is only meaningful next to a start time (EVT-2026-0005 has
  // no start time and a default end of 00:00).
  if (!HH_MM.test(event.startTime || '') || !HH_MM.test(event.endTime || '')) return endDay;
  const end = `${endDay}T${event.endTime}:00+05:30`;
  return new Date(end) > new Date(eventStartDate(event)) ? end : endDay;
}

export function generateEventSchema(event) {
  if (!event) return null;
  const isOnline = event.mode === 'Online';
  return {
    "@context": "https://schema.org",
    "@type": "EducationEvent",
    "@id": `${siteConfig.url}/events/${event.id}/#event`,
    "name": event.title,
    // Plain text: the admin editor stores rich HTML (<p>, <strong>, &nbsp;),
    // which was being emitted verbatim (~6 KB per event).
    "description": truncateMetaDescription(plainTextFromHtml(event.shortDescription || event.description), 500),
    "image": (event.image || siteConfig.defaultOgImage).startsWith('http')
      ? (event.image || siteConfig.defaultOgImage)
      : `${siteConfig.url}${(event.image || siteConfig.defaultOgImage).startsWith('/') ? (event.image || siteConfig.defaultOgImage) : '/' + (event.image || siteConfig.defaultOgImage)}`,
    "startDate": eventStartDate(event),
    // Promotional posts (admin: Social Media & Promotion), as plain links:
    // no VideoObject, because upload dates are not known.
    ...(Array.isArray(event.socialMedia) && event.socialMedia.length ? {
      "subjectOf": event.socialMedia.map((m) => ({
        "@type": m.platform === 'instagram' ? "SocialMediaPosting" : "CreativeWork",
        "url": m.url,
        ...(m.caption ? { "name": m.caption } : {})
      }))
    } : {}),
    // Multi-day series end on their own endDate (it was always the start day).
    "endDate": eventEndDate(event),
    "eventStatus": event.status === 'cancelled'
      ? "https://schema.org/EventCancelled"
      : "https://schema.org/EventScheduled",
    "eventAttendanceMode": isOnline
      ? "https://schema.org/OnlineEventAttendanceMode"
      : (event.mode === 'Hybrid' ? "https://schema.org/MixedEventAttendanceMode" : "https://schema.org/OfflineEventAttendanceMode"),
    "location": isOnline
      ? {
        "@type": "VirtualLocation",
        // The public event page, never the meeting link: that field is for
        // registrants (and held plain text such as "Whatsapp Group ...").
        "url": `${siteConfig.url}/events/${event.id}`
      }
      : {
        "@type": "Place",
        "name": event.venue || siteConfig.name,
        "address": {
          "@type": "PostalAddress",
          "streetAddress": event.address || "Nayandahalli, Outer Ring Road",
          "addressLocality": event.city || "Bengaluru",
          "addressRegion": "Karnataka",
          "country": "IN"
        }
      },
    "organizer": {
      "@type": "Organization",
      "@id": `${siteConfig.url}/#organization`,
      "name": siteConfig.name,
      "url": siteConfig.url
    },
    "performer": {
      "@type": "Person",
      "@id": `${siteConfig.url}/founder/#person`,
      "name": event.speaker || siteConfig.founder.name
    },
    "offers": {
      "@type": "Offer",
      "price": event.priceType === 'Free' ? "0" : (event.price || "0"),
      "priceCurrency": "INR",
      "availability": event.registrationOpen ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      "url": `${siteConfig.url}/events/${event.id}/register`
    }
  };
}

// ISO date (YYYY-MM-DD…) for schema.org, from whatever date the post carries:
// DB posts have publishedAt/createdAt timestamps, built-in posts a display
// string like "Nov 15, 2024". Returns undefined rather than inventing one.
function toSchemaDate(...candidates) {
  for (const value of candidates) {
    if (!value) continue;
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return undefined;
}

export function generateArticleSchema(article) {
  if (!article) return null;
  const url = `${siteConfig.url}/blog/${article.slug || article.id}`;
  const rawImage = article.image || article.img || siteConfig.defaultOgImage || '';
  const authorName = String(
    (typeof article.author === 'object' ? article.author?.name : article.author) || siteConfig.founder.name
  ).replace(/^By\s+/i, '');
  const datePublished = toSchemaDate(article.publishedAt, article.details?.publishedAt, article.createdAt, article.date, article.details?.date);
  const dateModified = toSchemaDate(article.updatedAt, article.details?.updatedAt) || datePublished;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    "url": url,
    "headline": article.title,
    "description": article.excerpt || article.title,
    "image": rawImage.startsWith('http') ? rawImage : `${siteConfig.url}${rawImage.startsWith('/') ? '' : '/'}${rawImage}`,
    "inLanguage": "en-IN",
    ...(article.category ? { "articleSection": article.category } : {}),
    ...(Array.isArray(article.keywords) && article.keywords.length ? { "keywords": article.keywords.join(', ') } : {}),
    "author": {
      "@type": "Person",
      "@id": `${siteConfig.url}/founder/#person`,
      "name": authorName,
      "url": `${siteConfig.url}/founder`
    },
    "publisher": {
      "@type": "Organization",
      "@id": `${siteConfig.url}/#organization`,
      "name": siteConfig.name,
      "logo": {
        "@type": "ImageObject",
        "url": `${siteConfig.url}/assets/images/resources/logo-1.png`
      }
    },
    ...(datePublished ? { "datePublished": datePublished, "dateModified": dateModified } : {}),
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": url
    }
  };
}

export function generateScholarlyArticleSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    "@id": `${siteConfig.url}/founder/#scholarly-article`,
    "name": "A Study and Formulation of a PERMA Model of Positive Psychology Based on the Literary Works of Saint Purandaradasa",
    "headline": "A Study and Formulation of a PERMA Model of Positive Psychology Based on the Literary Works of Saint Purandaradasa",
    "author": {
      "@type": "Person",
      "@id": `${siteConfig.url}/founder/#person`,
      "name": "Dr. Naveen Ellangala",
      "jobTitle": "Positive Psychologist & Author",
      "url": `${siteConfig.url}/founder`
    },
    "publisher": {
      "@type": "Organization",
      "@id": `${siteConfig.url}/#organization`,
      "name": siteConfig.name,
      "url": siteConfig.url
    },
    "url": `${siteConfig.url}/founder`,
    "inLanguage": ["en", "kn"],
    "description": "Original doctoral research by Dr. Naveen Ellangala formulating an indigenous cross-cultural PERMA model of Positive Psychology grounded in the 16th-century devotional compositions and philosophical teachings of Saint Purandaradasa.",
    "abstract": "This doctoral study explores the synthesis of Western Positive Psychology—specifically Martin Seligman's PERMA framework (Positive Emotions, Engagement, Relationships, Meaning, Accomplishment)—with the spiritual and ethical philosophy embedded in the literary works of Saint Purandaradasa. The research establishes an indigenous, culturally rooted model of psychological flourishing, emotional hygiene, and purposeful living, bridging classical Indian wisdom with modern behavioural science.",
    "keywords": [
      "PERMA Model",
      "Saint Purandaradasa",
      "Positive Psychology",
      "Haridasa Literature",
      "Indian Psychology",
      "Human Flourishing",
      "Dr. Naveen Ellangala",
      "Positive MindGym",
      "Emotional Hygiene",
      "Spiritual Psychology"
    ],
    "about": [
      {
        "@type": "Thing",
        "name": "Positive Psychology"
      },
      {
        "@type": "Thing",
        "name": "PERMA Model of Wellbeing"
      },
      {
        "@type": "Person",
        "name": "Saint Purandaradasa"
      },
      {
        "@type": "Thing",
        "name": "Indian Wisdom & Mind Training"
      }
    ]
  };
}

export function generateFAQSchema(faqs = []) {
  if (!faqs || faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map(faq => ({
      "@type": "Question",
      "name": faq.q,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.a
      }
    }))
  };
}

// SoftwareApplication schema for the Positive MindGym mobile app, so app-install
// rich results can show its real pricing tiers. No aggregateRating/review is
// included since that data would have to be fabricated — add it only once real
// review data exists.
export function generateMobileAppSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "MobileApplication",
    "@id": `${siteConfig.url}/mindgym/app/#app`,
    "name": "Positive MindGym",
    "operatingSystem": "iOS, Android",
    "applicationCategory": "HealthApplication",
    "applicationSubCategory": "Mental Fitness & Mindfulness",
    "url": `${siteConfig.url}/mindgym/app`,
    "image": `${siteConfig.url}/assets/images/services/mind-gym.png`,
    "description": "Daily mind-training app with guided breathwork, mood check-ins, brain-training drills, and 1-on-1 coaching sessions with Dr. Naveen Ellangala.",
    "author": {
      "@type": "Person",
      "@id": `${siteConfig.url}/founder/#person`,
      "name": siteConfig.founder.name,
      "url": `${siteConfig.url}/founder`
    },
    "publisher": {
      "@type": "Organization",
      "@id": `${siteConfig.url}/#organization`,
      "name": siteConfig.name
    },
    "offers": [
      {
        "@type": "Offer",
        "name": "Free Practice",
        "price": "0",
        "priceCurrency": "INR",
        "availability": "https://schema.org/InStock",
        "url": `${siteConfig.url}/mindgym/app`
      },
      {
        "@type": "Offer",
        "name": "Monthly Plan",
        "price": "199",
        "priceCurrency": "INR",
        "availability": "https://schema.org/InStock",
        "url": `${siteConfig.url}/mindgym/app`
      },
      {
        "@type": "Offer",
        "name": "Annual Plan",
        "price": "1999",
        "priceCurrency": "INR",
        "availability": "https://schema.org/InStock",
        "url": `${siteConfig.url}/mindgym/app`
      },
      {
        "@type": "Offer",
        "name": "Session Booking (1-on-1)",
        "price": "999",
        "priceCurrency": "INR",
        "availability": "https://schema.org/InStock",
        "url": `${siteConfig.url}/mindgym/app`
      }
    ]
  };
}

// Reusable generator for free downloadable PDF resources (workbooks, guides).
// Keeps structured data consistent as more free resources are added over time.
export function generateDigitalResourceSchema(resource) {
  if (!resource) return null;
  const pageUrl = resource.pageUrl?.startsWith('http')
    ? resource.pageUrl
    : `${siteConfig.url}${resource.pageUrl?.startsWith('/') ? resource.pageUrl : '/' + (resource.pageUrl || '')}`;
  const fileUrl = resource.fileUrl?.startsWith('http')
    ? resource.fileUrl
    : `${siteConfig.url}${resource.fileUrl?.startsWith('/') ? resource.fileUrl : '/' + (resource.fileUrl || '')}`;

  return {
    "@context": "https://schema.org",
    "@type": "DigitalDocument",
    "@id": `${pageUrl}#resource-${resource.id || resource.inLanguage || 'default'}`,
    "name": resource.name,
    "description": resource.description,
    "url": pageUrl,
    "inLanguage": resource.inLanguage || "en",
    "isAccessibleForFree": true,
    "encodingFormat": "application/pdf",
    "contentUrl": fileUrl,
    "author": {
      "@type": "Person",
      "@id": `${siteConfig.url}/founder/#person`,
      "name": resource.author || siteConfig.founder.name,
      "url": `${siteConfig.url}/founder`
    },
    "publisher": {
      "@type": "Organization",
      "@id": `${siteConfig.url}/#organization`,
      "name": siteConfig.name
    }
  };
}

export function generateCommunityPostSchema(post) {
  if (!post) return null;
  const postSlug = post.slug || post.id;
  const rawImg = post.mediaUrls?.[0]?.mediaUrl || '';
  const fullImage = rawImg
    ? (rawImg.startsWith('http') ? rawImg : `${siteConfig.url}${rawImg.startsWith('/') ? rawImg : '/' + rawImg}`)
    : siteConfig.defaultOgImage;

  return {
    "@context": "https://schema.org",
    "@type": ["Article", "SocialMediaPosting"],
    "@id": `${siteConfig.url}/feed/posts/${postSlug}/#article`,
    "headline": post.title || "Daily Positive Wisdom & Mind Training Reflection",
    "description": truncateMetaDescription(plainTextFromHtml(post.content)) || post.title || siteConfig.defaultDescription,
    "articleBody": feedPostPlainText(post.content),
    "image": fullImage,
    "datePublished": post.publishedAt || post.createdAt || new Date().toISOString(),
    "dateModified": post.updatedAt || post.publishedAt || post.createdAt || new Date().toISOString(),
    "author": {
      "@type": "Person",
      "@id": `${siteConfig.url}/founder/#person`,
      "name": post.authorName || siteConfig.founder.name,
      "jobTitle": "Positive Psychologist, Author & Founder",
      "url": `${siteConfig.url}/founder`
    },
    "publisher": {
      "@type": "EducationalOrganization",
      "@id": `${siteConfig.url}/#organization`,
      "name": siteConfig.name,
      "url": siteConfig.url,
      "logo": {
        "@type": "ImageObject",
        "url": `${siteConfig.url}/assets/images/resources/footer-logo.png`
      }
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `${siteConfig.url}/feed/posts/${postSlug}`
    },
    "keywords": [
      post.categoryName || "Daily Positive Wisdom",
      "Positive Psychology",
      "Mind Training",
      "Dr. Naveen Ellangala",
      "Mental Fitness",
      "Indian Wisdom"
    ]
  };
}
