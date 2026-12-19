import {
  getDbBlogs,
  getDbBlogBySlug,
  getDbBlogById,
  saveDbBlog,
  deleteDbBlog
} from '../db/store.js';
import { blogContent } from '../../src/contents/blog.content.js';
import { generateContentSeo } from '../lib/seoGenerator.js';
import { invalidateBlogSnapshot } from '../lib/prerenderInvalidation.js';
import { asyncRouter } from '../lib/asyncRouter.js';

const router = asyncRouter();

// Built-in posts (src/contents/blog.content.js) shaped like DB rows, keeping
// their real dates and keywords so lists sort correctly and schema/sitemap
// get proper dates.
function staticBlogRecord(b) {
  const image = b.image || b.img || '/assets/images/blog/blog-mind-gym.png';
  return {
    id: b.id,
    slug: b.slug || b.id,
    title: b.title,
    excerpt: b.excerpt || '',
    content: b.details?.text1 ? `${b.details.text1}\n\n${b.details.text2 || ''}\n\n${b.details.text3 || ''}` : b.excerpt,
    category: b.category || 'Positive Psychology',
    image,
    author: b.author ? b.author.replace(/^By\s+/, '') : 'Dr. Naveen Ellangala',
    status: 'published',
    readTime: b.readTime || '8 Mins Read',
    date: b.date,
    publishedAt: b.publishedAt || null,
    updatedAt: b.updatedAt || b.publishedAt || null,
    keywords: b.keywords || [],
    details: b.details || null,
    seo: { title: `${b.title} | Ellangala’s Academy`, description: b.excerpt, image, noindex: false }
  };
}

// Newest first, whether a post came from the DB or the built-in list.
function blogTimestamp(b) {
  for (const v of [b.publishedAt, b.createdAt, b.details?.date, b.date]) {
    const t = v ? new Date(v).getTime() : NaN;
    if (!Number.isNaN(t)) return t;
  }
  return 0;
}

// Public: GET /api/blogs (Returns published blogs by default)
router.get(['/blogs', '/admin/blogs'], async (req, res) => {
  let dbBlogs = [];
  try {
    dbBlogs = await getDbBlogs();
  } catch (_) {}

  const staticBlogs = (blogContent.list?.posts || []).map(staticBlogRecord);

  const allMerged = [];
  const seen = new Set();

  for (const b of dbBlogs) {
    allMerged.push(b);
    seen.add(b.id);
    if (b.slug) seen.add(b.slug);
  }

  for (const sb of staticBlogs) {
    if (!seen.has(sb.id) && !seen.has(sb.slug)) {
      allMerged.push(sb);
      seen.add(sb.id);
      seen.add(sb.slug);
    }
  }

  allMerged.sort((a, b) => blogTimestamp(b) - blogTimestamp(a));
  res.json(req.adminEmail ? allMerged : allMerged.filter((record) => (record.status || 'published') === 'published'));
});

// Public: GET /api/blogs/:slug
router.get(['/blogs/:slug', '/admin/blogs/:slug'], async (req, res) => {
  const { slug } = req.params;
  let blog = null;
  try {
    blog = await getDbBlogBySlug(slug);
  } catch (_) {}

  if (!blog) {
    const match = (blogContent.list?.posts || []).find(
      (b) => b.slug === slug || b.id === slug || String(b.id) === String(slug)
    );
    if (match) {
      blog = staticBlogRecord(match);
    }
  }

  if (!blog) {
    return res.status(404).json({ error: 'Blog post not found' });
  }

  if (blog.status !== 'published' && !req.adminEmail) {
    return res.status(404).json({ error: 'Blog post not found' });
  }

  const generatedSeo = generateContentSeo({
    type: 'blog',
    title: blog.title,
    slug: blog.slug,
    description: blog.excerpt,
    image: blog.image,
    customSeo: blog.seo
  });

  res.json({
    ...blog,
    seo: generatedSeo
  });
});

// Admin: POST /api/admin/blogs
router.post('/admin/blogs', async (req, res) => {
  try {
    const newRecord = await saveDbBlog(req.body);
    invalidateBlogSnapshot(newRecord.id, newRecord.slug);
    res.status(201).json(newRecord);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin: PUT /api/admin/blogs/:id
router.put('/admin/blogs/:id', async (req, res) => {
  try {
    const previous = await getDbBlogById(req.params.id);
    const updated = await saveDbBlog({ ...req.body, id: req.params.id });
    invalidateBlogSnapshot(updated.id, updated.slug, previous?.slug);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin: DELETE /api/admin/blogs/:id
router.delete('/admin/blogs/:id', async (req, res) => {
  const previous = await getDbBlogById(req.params.id);
  const success = await deleteDbBlog(req.params.id);
  if (success) {
    invalidateBlogSnapshot(req.params.id, previous?.slug);
    res.json({ success: true, message: 'Blog post deleted successfully' });
  } else {
    res.status(404).json({ error: 'Blog post not found' });
  }
});

// Admin: PATCH /api/admin/blogs/:id/publish
router.patch('/admin/blogs/:id/publish', async (req, res) => {
  const existing = await getDbBlogById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Blog post not found' });

  const updated = await saveDbBlog({ ...existing, status: 'published' });
  invalidateBlogSnapshot(updated.id, updated.slug);
  res.json(updated);
});

// Admin: PATCH /api/admin/blogs/:id/unpublish
router.patch('/admin/blogs/:id/unpublish', async (req, res) => {
  const existing = await getDbBlogById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Blog post not found' });

  const updated = await saveDbBlog({ ...existing, status: 'draft' });
  invalidateBlogSnapshot(updated.id, updated.slug);
  res.json(updated);
});

export default router;
