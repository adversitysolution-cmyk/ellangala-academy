// Explicit, hand-verified subject-matter matches between a book and a
// program that cover the same topic — not a fuzzy/guessed mapping, so a
// book only gets a "related program" link where the correspondence is
// real (same core subject, confirmed against both content files).
export const bookToProgramSlug = {
  'positive-parenting': { slug: 'positive-parenting', type: 'workshop' },
  'bhagavadgeetha-for-meaningful-life': { slug: 'bhagavadgita-for-daily-life', type: 'workshop' },
  'the-student-success-mindset': { slug: 'student-success-mindset', type: 'workshop' },
  'spiritual-psychology-for-daily-life': { slug: 'spiritual-psychology-purposeful-life', type: 'workshop' }
};

export const programSlugToBook = Object.fromEntries(
  Object.entries(bookToProgramSlug).map(([bookId, program]) => [program.slug, bookId])
);

// Articles that expand on a program's subject, linked from that program's page
// as further reading (and so the article gets crawlable internal links).
export const programSlugToArticles = {
  'positive-psychology-meaningful-life': [
    { slug: 'positive-psychology-for-a-positive-life', title: 'Positive Psychology for a Positive Life' }
  ],
  'the-art-of-mind-training': [
    { slug: 'positive-psychology-for-a-positive-life', title: 'Positive Psychology for a Positive Life' }
  ],
  'mind-and-emotional-wellness': [
    { slug: 'positive-psychology-for-a-positive-life', title: 'Positive Psychology for a Positive Life' }
  ]
};
