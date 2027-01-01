// Run: node src/shared/blogImage.test.js
import assert from 'node:assert/strict';
import { resolveBlogImage, DEFAULT_BLOG_IMAGE } from './blogImage.js';
const builtIn = [{ id: 'perma', slug: 'perma', title: 'PERMA', image: '/assets/images/blog/built-in.webp' }];
assert.equal(resolveBlogImage({ id: 'perma', image: '/uploads/new-cover.webp' }, builtIn), '/uploads/new-cover.webp', 'admin image wins');
assert.equal(resolveBlogImage({ id: 'perma', image: '/assets/images/blog/blog-mind-gym.png' }, builtIn), '/assets/images/blog/built-in.webp', 'placeholder falls back to built-in');
assert.equal(resolveBlogImage({ id: 'x', title: 'perma ' }, builtIn), '/assets/images/blog/built-in.webp', 'match by title');
assert.equal(resolveBlogImage({ id: 'x' }, builtIn), DEFAULT_BLOG_IMAGE);
assert.equal(resolveBlogImage(null), DEFAULT_BLOG_IMAGE);
console.log('blogImage tests passed');
