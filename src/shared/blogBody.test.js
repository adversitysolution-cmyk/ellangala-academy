// Run: node src/shared/blogBody.test.js
import assert from 'node:assert/strict';
import { hasSplitBody, blogArticleParts, blogEditorBody, blogDisplayMeta, syncBlogDetails } from './blogBody.js';

// Admin-created post, edited after creation (live BLOG-2027-0001 / BLOG-2026-0001 shape):
// details still hold the creation-time copy; the page must show the edit.
const edited = {
  title: 'New title', category: 'Mind Training', content: '<p>Edited article text</p>', excerpt: 'x',
  details: { headerTitle: 'Old title', title: 'Old title', category: 'Old category', text1: '<p>Original text</p>', date: 'Dec 28, 2026' }
};
assert.equal(hasSplitBody(edited.details), false);
assert.equal(blogArticleParts(edited).text1, '<p>Edited article text</p>');
assert.deepEqual(blogDisplayMeta(edited), { title: 'New title', headerTitle: 'New title', category: 'Mind Training' });
assert.equal(blogEditorBody(edited), '<p>Edited article text</p>');

// Imported split article (live PERMA post shape): content is a short summary;
// the page keeps the details layout and the editor gets the whole article.
const split = {
  title: 'The PERMA Model Explained', content: '<p>Short summary</p>',
  details: { title: 'The PERMA Model Explained', text1: '<p>Intro</p>', heading2: 'The Five <Pillars>', text2: 'Positive Emotion is…', text3: 'The most useful thing…', quote: 'Pull quote' }
};
assert.equal(hasSplitBody(split.details), true);
assert.deepEqual(blogArticleParts(split), { text1: '<p>Intro</p>', heading2: 'The Five <Pillars>', text2: 'Positive Emotion is…', text3: 'The most useful thing…' });
assert.equal(blogEditorBody(split), '<p>Intro</p><h2>The Five &lt;Pillars&gt;</h2><p>Positive Emotion is…</p><p>The most useful thing…</p>');

// Saving from admin rewrites details to match the editor (keeps date and pull quote).
const synced = syncBlogDetails({ ...split.details, date: 'Nov 15, 2026' }, { title: 'T2', category: 'C2', author: 'A2', image: '/i.webp', content: '<p>Whole body</p>' });
assert.equal(synced.text1, '<p>Whole body</p>');
assert.equal(synced.heading2, '');
assert.equal(synced.text2, '');
assert.equal(synced.title, 'T2');
assert.equal(synced.headerTitle, 'T2');
assert.equal(synced.category, 'C2');
assert.equal(synced.date, 'Nov 15, 2026');
assert.equal(synced.quote, 'Pull quote');
assert.equal(hasSplitBody(synced), false);
// After that save, the page shows the edited body.
assert.equal(blogArticleParts({ content: '<p>Whole body</p>', details: synced }).text1, '<p>Whole body</p>');
// A save without a body (e.g. publish toggle) leaves details alone.
assert.equal(syncBlogDetails(split.details, { status: 'published' }), split.details);

// Built-in posts without details.
assert.equal(blogArticleParts({ content: '', excerpt: 'Only excerpt' }).text1, 'Only excerpt');

// details stored as a JSON string.
assert.equal(syncBlogDetails(JSON.stringify({ date: 'Jan 1, 2027', text1: 'old' }), { content: '<p>new</p>' }).date, 'Jan 1, 2027');

console.log('blogBody tests passed');
