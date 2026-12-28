// The date a blog card shows: the publish date, else creation date, else the
// display date of built-in posts (e.g. "Dec 19, 2026").
export function blogPostDate(post) {
  return post?.publishedAt || post?.createdAt || post?.date || null;
}

function timestamp(post) {
  const value = blogPostDate(post);
  if (!value) return NaN;
  return new Date(value).getTime();
}

// Newest first, by the same date the card displays. Posts without a usable
// date go last; ties and undated posts keep their original order.
export function sortBlogPostsNewestFirst(posts) {
  return (posts || [])
    .map((post, index) => ({ post, index, time: timestamp(post) }))
    .sort((a, b) => {
      const aDated = !Number.isNaN(a.time);
      const bDated = !Number.isNaN(b.time);
      if (aDated && bDated && a.time !== b.time) return b.time - a.time;
      if (aDated !== bDated) return aDated ? -1 : 1;
      return a.index - b.index;
    })
    .map(({ post }) => post);
}
