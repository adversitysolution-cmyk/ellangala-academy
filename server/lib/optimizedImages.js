import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

// Admin-uploaded PNG/JPG images are served as they were uploaded (one blog
// cover was a 2.3 MB PNG shown on every article). For browsers that accept
// WebP, serve a resized, compressed WebP from the *same URL* instead, so no
// page or stored URL changes. Variants are generated once and cached on disk
// next to the uploads; the original file is never modified.
const MAX_WIDTH = 1600;
const WEBP_QUALITY = 90;
const SOURCE_TYPES = /\.(png|jpe?g)$/i;
const inFlight = new Map();

function variantPathFor(uploadsDir, relativePath) {
  return path.join(uploadsDir, '.optimized', `${relativePath}.webp`);
}

// Returns the cached WebP path, or null when the WebP would not be smaller.
export async function ensureOptimizedVariant(uploadsDir, relativePath) {
  const source = path.join(uploadsDir, relativePath);
  const target = variantPathFor(uploadsDir, relativePath);
  const marker = `${target}.skip`;

  const sourceStat = await fs.promises.stat(source);
  for (const [file, result] of [[target, target], [marker, null]]) {
    const stat = await fs.promises.stat(file).catch(() => null);
    if (stat && stat.mtimeMs >= sourceStat.mtimeMs) return result;
  }

  if (!inFlight.has(target)) {
    inFlight.set(target, (async () => {
      await fs.promises.mkdir(path.dirname(target), { recursive: true });
      const buffer = await sharp(source)
        .rotate()
        .resize({ width: MAX_WIDTH, withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY, smartSubsample: true })
        .toBuffer();
      if (buffer.length >= sourceStat.size) {
        await fs.promises.writeFile(marker, '');
        return null;
      }
      const temp = `${target}.${process.pid}.tmp`;
      await fs.promises.writeFile(temp, buffer);
      await fs.promises.rename(temp, target);
      return target;
    })().finally(() => inFlight.delete(target)));
  }
  return inFlight.get(target);
}

export function optimizedUploadImages(uploadsDir) {
  const root = path.resolve(uploadsDir) + path.sep;
  return async (req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method) || !SOURCE_TYPES.test(req.path)) return next();
    res.setHeader('Vary', 'Accept');
    if (!/image\/webp/i.test(req.get('Accept') || '')) return next();

    let relativePath;
    try {
      relativePath = decodeURIComponent(req.path).replace(/^\/+/, '');
    } catch {
      return next();
    }
    const source = path.resolve(uploadsDir, relativePath);
    if (!source.startsWith(root) || relativePath.split('/').some((part) => part.startsWith('.'))) return next();

    try {
      const variant = await ensureOptimizedVariant(uploadsDir, relativePath);
      if (!variant) return next();
      res.setHeader('Cache-Control', 'public, max-age=2592000');
      return res.sendFile(variant, { headers: { 'Content-Type': 'image/webp' }, lastModified: true });
    } catch {
      // Missing file, unreadable image, etc.: fall back to the original.
      return next();
    }
  };
}
