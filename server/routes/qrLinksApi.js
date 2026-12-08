import QRCode from 'qrcode';
import {
  getDbQrLinks,
  saveDbQrLink,
  deleteDbQrLink
} from '../db/store.js';
import { asyncRouter } from '../lib/asyncRouter.js';

const router = asyncRouter();

const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || 'https://ellangala.com').replace(/\/$/, '');

export const redirectUrlFor = (slug) => `${PUBLIC_BASE_URL}/q/${slug}`;

// The slug (not the destination) is what the QR code encodes, so regenerating it
// here always produces the same image as long as the slug hasn't changed.
async function withQr(link) {
  const redirectUrl = redirectUrlFor(link.slug);
  const qrDataUrl = await QRCode.toDataURL(redirectUrl, { margin: 1, width: 480, errorCorrectionLevel: 'M' });
  return { ...link, redirectUrl, qrDataUrl };
}

// Admin: GET /api/admin/qr-links
router.get('/admin/qr-links', async (req, res) => {
  const links = await getDbQrLinks();
  res.json(await Promise.all(links.map(withQr)));
});

// Admin: POST /api/admin/qr-links  { label, slug?, targetUrl }
router.post('/admin/qr-links', async (req, res) => {
  try {
    const created = await saveDbQrLink(req.body);
    res.status(201).json(await withQr(created));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin: PUT /api/admin/qr-links/:id  { label, targetUrl, active }
// The slug is intentionally not editable here — it's what keeps the printed QR permanent.
router.put('/admin/qr-links/:id', async (req, res) => {
  try {
    const updated = await saveDbQrLink({ label: req.body.label, targetUrl: req.body.targetUrl, active: req.body.active, id: req.params.id });
    res.json(await withQr(updated));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin: DELETE /api/admin/qr-links/:id
router.delete('/admin/qr-links/:id', async (req, res) => {
  const ok = await deleteDbQrLink(req.params.id);
  if (ok) return res.json({ success: true });
  res.status(404).json({ error: 'QR link not found' });
});

export default router;
