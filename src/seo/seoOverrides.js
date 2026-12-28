// Per-article search titles/descriptions that take precedence over the
// admin-entered SEO fields. Use sparingly: only for high-impression pages
// where a reviewed snippet is needed.
//
// PROPOSED (implementation brief §6.3, Search Console Dec 2026): both pages
// get hundreds of impressions for "perma model" / "perma pillars" and
// "gita chapter 2" but almost no clicks. Titles reflect the article's
// existing content; descriptions stay the owner-written admin SEO text.
// Owner approval is required before these go live (see the PR).
export const blogSeoOverrides = {
  'perma-model-five-pillars-flourishing-life': {
    title: 'What Is the PERMA Model? Five Pillars Explained'
  },
  'bhagavad-gita-chapter-2-psychology-letting-go': {
    title: 'Bhagavad Gita Chapter 2: Meaning and Letting Go'
  }
};
