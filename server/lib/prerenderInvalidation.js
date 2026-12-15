import fs from 'node:fs';
import path from 'node:path';

const prerenderedRoot = path.resolve(import.meta.dirname, '..', '..', process.env.ACADEMY_DIST_DIR || 'dist', 'prerendered');

function invalidateSnapshots(list, detail, identifiers) {
  const pages = [list];
  for (const identifier of identifiers) {
    if (identifier && /^[a-zA-Z0-9_-]+$/.test(identifier)) pages.push(`${detail}/${identifier}`);
  }

  for (const route of new Set(pages)) {
    try {
      fs.unlinkSync(path.join(prerenderedRoot, route, 'index.html'));
    } catch (error) {
      if (error.code !== 'ENOENT') console.warn('Could not invalidate prerendered page:', route, error.message);
    }
  }
}

export function invalidateEventSnapshot(...identifiers) {
  invalidateSnapshots('events', 'events', identifiers);
}

export function invalidateBlogSnapshot(...identifiers) {
  invalidateSnapshots('blog', 'blog', identifiers);
}

export function invalidateProductSnapshot(...identifiers) {
  invalidateSnapshots('resources', 'shop', identifiers);
}
