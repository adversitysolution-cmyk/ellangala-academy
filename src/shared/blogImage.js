// Cover image of a blog post, shared by the blog list, article page and
// sidebar. The image set in admin wins; before, a built-in post's bundled
// image always won, so changing a post's image in admin never showed.
// The server's default placeholder counts as "no image".
const PLACEHOLDERS = new Set(['/assets/images/blog/blog-mind-gym.png']);
export const DEFAULT_BLOG_IMAGE = '/assets/images/blog/blog-mind-gym.webp';

export function resolveBlogImage(item, builtInPosts = []) {
  if (!item) return DEFAULT_BLOG_IMAGE;
  for (const candidate of [item.image, item.img]) {
    if (typeof candidate === 'string' && candidate.trim() && !PLACEHOLDERS.has(candidate.trim())) return candidate.trim();
  }
  const title = (item.title || '').trim().toLowerCase();
  const match = builtInPosts.find((b) => b.id === item.id || b.slug === item.slug || (title && (b.title || '').trim().toLowerCase() === title));
  return (match && (match.image || match.img)) || DEFAULT_BLOG_IMAGE;
}
