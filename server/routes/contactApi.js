import { getDbMessages, createDbMessage } from '../db/store.js';
import { rateLimit } from '../lib/rateLimit.js';
import { asyncRouter } from '../lib/asyncRouter.js';
import { createNotification } from '../db/notificationStore.js';
import { emailError, normalizeEmail } from '../../src/shared/email.js';

const router = asyncRouter();

// Public: POST /api/contact
const contactLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 6 });

router.post('/contact', contactLimiter, async (req, res) => {
  const fields = { name: 120, email: 254, phone: 40, subject: 160, message: 5000 };
  const inquiry = {};
  for (const [field, max] of Object.entries(fields)) {
    const value = req.body?.[field] ?? '';
    if (typeof value !== 'string' || value.length > max) {
      return res.status(400).json({ error: 'A contact field is invalid or too long.' });
    }
    inquiry[field] = value.trim();
  }
  const { name, email, message } = inquiry;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email and message are required.' });
  }
  const emailProblem = emailError(email);
  if (emailProblem) return res.status(400).json({ error: emailProblem });
  const record = await createDbMessage({ ...inquiry, email: normalizeEmail(email) });

  createNotification({
    type: 'contact',
    title: 'New Contact Inquiry',
    message: `${name}: "${message.slice(0, 80)}${message.length > 80 ? '...' : ''}"`,
    authorName: name,
    authorEmail: email,
    targetUrl: '/admin/messages',
    metadata: { messageId: record.id }
  }).catch?.(() => {});

  res.status(201).json({ id: record.id });
});

// Admin: GET /api/admin/messages
router.get('/admin/messages', async (req, res) => {
  res.json(await getDbMessages());
});

export default router;
