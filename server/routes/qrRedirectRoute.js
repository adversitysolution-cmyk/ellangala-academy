import { Router } from 'express';
import { getDbQrLinkBySlug, incrementQrLinkClick } from '../db/store.js';

const router = Router();

// Public: GET /q/:slug — the permanent URL printed on a QR code.
// Looks up the current destination and 302s there, so the destination can
// change without ever reprinting the QR image itself.
router.get('/q/:slug', async (req, res) => {
  try {
    const link = await getDbQrLinkBySlug(req.params.slug);
    if (!link || !link.active) return res.redirect(302, '/');
    incrementQrLinkClick(link.slug).catch(() => {});
    return res.redirect(302, link.targetUrl);
  } catch {
    return res.redirect(302, '/');
  }
});

export default router;
