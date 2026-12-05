import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const prerenderedRoot = path.join(__dirname, '..', '..', 'dist', 'prerendered');

// Events are the one public-route content type that can change at runtime
// (everything else — programs, shop, blog — is static content bundled at
// build time, so its prerendered snapshots are already in sync with every
// deploy). Rather than regenerating a snapshot inside the live API process
// (which would mean running a headless browser on every admin save), this
// just deletes the now-possibly-stale snapshot file so the catch-all route
// in server/index.js falls back to the normal dynamic SPA-shell path —
// correct immediately, at the cost of that one route losing the "fully
// static" optimization until scripts/prerender.mjs next runs.
// Pass both identifiers when known — the snapshot file is keyed by
// whichever one (`event.slug || event.id`) scripts/prerender.mjs used, and
// callers here don't always have both at hand.
export function invalidateEventSnapshot(...slugsOrIds) {
  const paths = [path.join(prerenderedRoot, 'events', 'index.html')];
  for (const identifier of slugsOrIds) {
    if (!identifier) continue;
    const candidate = path.join(prerenderedRoot, 'events', identifier, 'index.html');
    if (candidate.startsWith(prerenderedRoot + path.sep)) {
      paths.push(candidate);
    }
  }
  for (const p of paths) {
    try {
      if (fs.existsSync(p)) fs.unlinkSync(p);
    } catch (err) {
      console.warn('Could not invalidate prerendered snapshot', p, err.message);
    }
  }
}
