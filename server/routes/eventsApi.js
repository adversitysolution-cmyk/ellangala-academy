import {
  getDbEvents,
  getDbEventBySlug,
  getDbEventById,
  saveDbEvent,
  deleteDbEvent
} from '../db/store.js';
import { generateContentSeo } from '../lib/seoGenerator.js';
import { asyncRouter } from '../lib/asyncRouter.js';
import { invalidateEventSnapshot } from '../lib/prerenderInvalidation.js';
import { normalizeSocialMedia } from '../../src/shared/socialMedia.js';

const router = asyncRouter();
const publicEventStatuses = new Set(['published', 'cancelled', 'completed']);

// Public: GET /api/events (Returns published events by default)
router.get(['/events', '/admin/events'], async (req, res) => {
  const all = await getDbEvents();
  const events = req.adminEmail ? all : all.filter((event) => publicEventStatuses.has(event.status));
  res.json(events);
});

// Public: GET /api/events/:slug
router.get(['/events/:slug', '/admin/events/:slug'], async (req, res) => {
  const { slug } = req.params;
  const event = await getDbEventBySlug(slug);

  if (!event || (!req.adminEmail && !publicEventStatuses.has(event.status))) {
    return res.status(404).json({ error: 'Event not found' });
  }

  const generatedSeo = generateContentSeo({
    type: 'event',
    title: event.title,
    slug: event.id,
    description: event.shortDescription || event.description,
    image: event.image,
    customSeo: event.seo
  });

  res.json({
    ...event,
    seo: generatedSeo
  });
});

// Social media links: only clean Instagram/YouTube post links are stored
// (pasted embed code is reduced to its link; no third-party HTML is kept).
function withCleanSocialMedia(body) {
  if (!('socialMedia' in (body || {}))) return { body };
  const { items, error } = normalizeSocialMedia(body.socialMedia);
  return error ? { error } : { body: { ...body, socialMedia: items } };
}

// Admin: POST /api/admin/events
router.post('/admin/events', async (req, res) => {
  const clean = withCleanSocialMedia(req.body);
  if (clean.error) return res.status(400).json({ error: clean.error });
  req.body = clean.body;
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  if (!req.body.date || req.body.date < today) {
    return res.status(400).json({ error: 'Event date cannot be in the past.' });
  }
  try {
    const newRecord = await saveDbEvent(req.body);
    invalidateEventSnapshot(newRecord.slug, newRecord.id);
    res.status(201).json(newRecord);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin: PUT /api/admin/events/:id
router.put('/admin/events/:id', async (req, res) => {
  const clean = withCleanSocialMedia(req.body);
  if (clean.error) return res.status(400).json({ error: clean.error });
  req.body = clean.body;
  try {
    const existing = await getDbEventById(req.params.id);
    const updated = await saveDbEvent({ ...req.body, id: req.params.id });
    invalidateEventSnapshot(existing?.slug, updated.slug, updated.id);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin: DELETE /api/admin/events/:id
router.delete('/admin/events/:id', async (req, res) => {
  const existing = await getDbEventById(req.params.id);
  const success = await deleteDbEvent(req.params.id);
  if (success) {
    invalidateEventSnapshot(existing?.slug, req.params.id);
    res.json({ success: true, message: 'Event deleted successfully' });
  } else {
    res.status(404).json({ error: 'Event not found' });
  }
});

// Admin: PATCH /api/admin/events/:id/publish
router.patch('/admin/events/:id/publish', async (req, res) => {
  const existing = await getDbEventById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Event not found' });

  const updated = await saveDbEvent({ ...existing, status: 'published' });
  invalidateEventSnapshot(updated.slug, updated.id);
  res.json(updated);
});

// Admin: PATCH /api/admin/events/:id/unpublish
router.patch('/admin/events/:id/unpublish', async (req, res) => {
  const existing = await getDbEventById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Event not found' });

  const updated = await saveDbEvent({ ...existing, status: 'draft' });
  invalidateEventSnapshot(updated.slug, updated.id);
  res.json(updated);
});

export default router;
