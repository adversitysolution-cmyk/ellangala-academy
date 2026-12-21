import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { writeCardImages } from '../lib/cardImageFiles.js';
import { validateUpload, removeInvalidUploads } from '../lib/uploadValidation.js';
import { asyncRouter } from '../lib/asyncRouter.js';
import { ensureOptimizedVariant } from '../lib/optimizedImages.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const uploadsDir = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf' // certificate-template backgrounds (admin only)
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const ext = ALLOWED_TYPES[file.mimetype];
      cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES[file.mimetype]) {
      return cb(new Error('Only JPEG, PNG, WEBP, GIF or PDF files are allowed.'));
    }
    cb(null, true);
  }
});

const router = asyncRouter();

// Admin: POST /api/admin/upload (multipart/form-data, field name "image")
router.post('/admin/upload', async (req, res) => {
  try {
    await new Promise((resolve, reject) => {
      upload.single('image')(req, res, (error) => error ? reject(error) : resolve());
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }

  if (!req.file) return res.status(400).json({ error: 'No image file provided.' });
  if (!await validateUpload(req.file)) {
    await removeInvalidUploads([req.file]);
    return res.status(400).json({ error: 'File contents do not match the selected format.' });
  }
  try {
    await writeCardImages(req.file.path, path.join(uploadsDir, 'card-images'));
  } catch (error) {
    console.warn('Could not prepare uploaded image variants:', error.message);
  }
  // Warm the WebP variant now so the first visitor doesn't wait for it.
  if (/\.(png|jpe?g)$/i.test(req.file.filename)) {
    ensureOptimizedVariant(uploadsDir, req.file.filename).catch(() => {});
  }
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

export default router;
