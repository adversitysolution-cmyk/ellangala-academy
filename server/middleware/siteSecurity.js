import { createHash } from 'node:crypto';
import { siteConfig } from '../../src/seo/siteConfig.js';

const production = process.env.NODE_ENV === 'production';
const origins = new Set([
  siteConfig.url,
  'https://www.ellangala.com',
  ...[process.env.PUBLIC_BASE_URL, ...(process.env.CORS_ALLOWED_ORIGINS || '').split(',')]
    .map((value) => {
      try {
        const url = new URL(value?.trim());
        return ['http:', 'https:'].includes(url.protocol) ? url.origin : null;
      } catch {
        return null;
      }
    })
    .filter(Boolean)
]);
const localOrigin = /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;
const styleOnloadHash = createHash('sha256').update("this.media='all'").digest('base64');
const policy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self' https://*.razorpay.com",
  `script-src 'self' 'unsafe-hashes' 'sha256-${styleOnloadHash}' https://www.googletagmanager.com https://checkout.razorpay.com https://cdn.razorpay.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' https: data: blob:",
  "media-src 'self' https: blob:",
  "frame-src 'self' https://*.razorpay.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.google.com https://maps.google.com https://www.googletagmanager.com",
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.razorpay.com"
].join('; ');

export function isAllowedOrigin(origin) {
  return origins.has(origin) || (!production && localOrigin.test(origin));
}

export function applySecurityHeaders(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': policy
  });
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000');
  next();
}

export function requireSameOriginWrite(req, res, next) {
  const origin = req.get('Origin');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)
    && (req.get('Sec-Fetch-Site') === 'cross-site' || (origin && !isAllowedOrigin(origin)))) {
    return res.status(403).json({ error: 'That request origin is not allowed.' });
  }
  next();
}
