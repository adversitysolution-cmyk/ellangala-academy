// Run: node src/shared/blogOrder.test.js
import assert from 'node:assert/strict';
import { sortBlogPostsNewestFirst } from './blogOrder.js';

const ids = (posts) => posts.map((p) => p.id);

// A newly published post (only in the API list, so merged in last) comes first.
assert.deepEqual(
  ids(sortBlogPostsNewestFirst([
    { id: 'builtin-dec19', publishedAt: '2026-12-19T09:00:00+05:30' },
    { id: 'aug27', publishedAt: '2026-08-27T10:00:00.000Z' },
    { id: 'sep02', publishedAt: '2026-09-02T10:00:00.000Z' },
    { id: 'new-dec28', publishedAt: '2026-12-28T03:00:00.000Z' }
  ])),
  ['new-dec28', 'builtin-dec19', 'sep02', 'aug27']
);

// publishedAt wins over createdAt and the display date, matching what the card shows.
assert.deepEqual(
  ids(sortBlogPostsNewestFirst([
    { id: 'a', date: 'Nov 15, 2024', publishedAt: '2026-01-01T00:00:00Z' },
    { id: 'b', date: 'Dec 01, 2026', createdAt: '2025-01-01T00:00:00Z' }
  ])),
  ['a', 'b']
);

// Display-only dates ("Nov 15, 2024") are understood.
assert.deepEqual(
  ids(sortBlogPostsNewestFirst([{ id: 'old', date: 'Nov 02, 2024' }, { id: 'new', date: 'Nov 20, 2024' }])),
  ['new', 'old']
);

// Undated or unparseable posts go last, in their original order; ties keep order.
assert.deepEqual(
  ids(sortBlogPostsNewestFirst([
    { id: 'undated1' },
    { id: 'tie1', publishedAt: '2026-05-01T00:00:00Z' },
    { id: 'garbage', date: 'not a date' },
    { id: 'tie2', publishedAt: '2026-05-01T00:00:00Z' },
    { id: 'undated2' }
  ])),
  ['tie1', 'tie2', 'undated1', 'garbage', 'undated2']
);

// Does not mutate its input; tolerates missing input.
const input = [{ id: 'x', date: 'Jan 1, 2020' }, { id: 'y', date: 'Jan 1, 2021' }];
sortBlogPostsNewestFirst(input);
assert.deepEqual(ids(input), ['x', 'y']);
assert.deepEqual(sortBlogPostsNewestFirst(undefined), []);

console.log('blogOrder tests passed');
