import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import sharp from 'sharp';
import { ensureOptimizedVariant, optimizedUploadImages } from './optimizedImages.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uploads-'));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));

// Photo-like PNG (smooth gradients + grain) compresses poorly as PNG, as the
// real admin-uploaded blog covers do.
async function makePng(name, width = 2000, height = 1200) {
  const px = Buffer.alloc(width * height * 3);
  let seed = 7;
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 3) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const grain = (seed >> 16) % 24;
      px[i] = (x * 255 / width + grain) & 255;
      px[i + 1] = (y * 255 / height + grain) & 255;
      px[i + 2] = ((x + y) * 128 / (width + height) + grain) & 255;
    }
  }
  await sharp(px, { raw: { width, height, channels: 3 } }).png().toFile(path.join(dir, name));
}

test('creates a smaller, resized WebP once and reuses it', async () => {
  await makePng('photo.png');
  const first = await ensureOptimizedVariant(dir, 'photo.png');
  assert.ok(first && first.endsWith('photo.png.webp'));
  const meta = await sharp(first).metadata();
  assert.equal(meta.format, 'webp');
  assert.equal(meta.width, 1600);
  assert.ok(fs.statSync(first).size < fs.statSync(path.join(dir, 'photo.png')).size);
  const mtime = fs.statSync(first).mtimeMs;
  assert.equal(await ensureOptimizedVariant(dir, 'photo.png'), first);
  assert.equal(fs.statSync(first).mtimeMs, mtime, 'cached variant is reused');
});

test('keeps the original when WebP would not be smaller', async () => {
  // Sharp-edged line art: a palette PNG is ~1 KB, lossy WebP far larger.
  const w = 500, h = 500, px = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = (x + y) % 2 ? 255 : 0, i = (y * w + x) * 3;
    px[i] = v; px[i + 1] = 255 - v; px[i + 2] = v;
  }
  await sharp(px, { raw: { width: w, height: h, channels: 3 } }).png({ palette: true }).toFile(path.join(dir, 'flat.png'));
  assert.equal(await ensureOptimizedVariant(dir, 'flat.png'), null);
  assert.ok(fs.existsSync(path.join(dir, '.optimized', 'flat.png.webp.skip')), 'decision cached');
  assert.equal(await ensureOptimizedVariant(dir, 'flat.png'), null);
});

function run(middleware, reqPath, accept) {
  return new Promise((resolve) => {
    const headers = {};
    const req = { method: 'GET', path: reqPath, get: (h) => (h.toLowerCase() === 'accept' ? accept : undefined) };
    const res = {
      setHeader: (k, v) => { headers[k] = v; },
      sendFile: (file, opts) => resolve({ sent: file, headers: { ...headers, ...opts.headers } })
    };
    middleware(req, res, () => resolve({ next: true, headers }));
  });
}

test('middleware serves WebP only to browsers that accept it, never outside uploads', async () => {
  const mw = optimizedUploadImages(dir);
  const webp = await run(mw, '/photo.png', 'image/avif,image/webp,*/*');
  assert.ok(webp.sent.endsWith('.webp'));
  assert.equal(webp.headers['Content-Type'], 'image/webp');
  assert.equal(webp.headers.Vary, 'Accept');
  assert.ok((await run(mw, '/photo.png', 'image/png,*/*')).next, 'no WebP support: original');
  assert.ok((await run(mw, '/missing.png', 'image/webp')).next, 'missing file: falls through');
  assert.ok((await run(mw, '/..%2F..%2Fetc%2Fpasswd.png', 'image/webp')).next, 'path traversal refused');
  assert.ok((await run(mw, '/doc.pdf', 'image/webp')).next, 'non-image untouched');
});
