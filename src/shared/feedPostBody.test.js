// Run: node src/shared/feedPostBody.test.js
import assert from 'node:assert/strict';
import { isHtmlContent, plainTextToHtml, feedPostHtml, feedPostPlainText, feedPostExcerpt } from './feedPostBody.js';

// Live POST-2027-DD55F330 shape: paragraphs, single line breaks and "-" bullets.
const legacy = '(Discussion Forum)\n\nFirst line.\nSecond line of the same paragraph.\n\nIn this forum you can:\n\n-Ask questions.\n-Discuss chapters.\n- Share experiences.\n\n1. One\n2) Two\n\nA < B & "quoted"';
assert.equal(isHtmlContent(legacy), false);
assert.equal(
  plainTextToHtml(legacy),
  '<p>(Discussion Forum)</p>'
  + '<p>First line.<br>Second line of the same paragraph.</p>'
  + '<p>In this forum you can:</p>'
  + '<ul><li>Ask questions.</li><li>Discuss chapters.</li><li>Share experiences.</li></ul>'
  + '<ol><li>One</li><li>Two</li></ol>'
  + '<p>A &lt; B &amp; &quot;quoted&quot;</p>'
);
// A lone dash or a sentence starting with a number word is not a list.
assert.equal(plainTextToHtml('-\n2027 is here'), '<p>-<br>2027 is here</p>');
// Paragraph text followed directly by bullets on the next lines.
assert.equal(plainTextToHtml('You can:\n- a\n- b\nThanks'), '<p>You can:</p><ul><li>a</li><li>b</li></ul><p>Thanks</p>');

// Editor HTML passes through (non-breaking spaces cleaned, empty paragraphs dropped).
const html = '<p>Hello&nbsp;world</p><p><br></p><ul><li>One</li></ul>';
assert.equal(isHtmlContent(html), true);
assert.equal(feedPostHtml(html), '<p>Hello world</p><ul><li>One</li></ul>');
assert.equal(feedPostHtml(legacy).startsWith('<p>(Discussion Forum)</p>'), true);

// Plain text for excerpts and share messages.
assert.equal(feedPostPlainText('<p>Hi <strong>there</strong></p><ul><li>One</li><li>Two &amp; three</li></ul>'), 'Hi there\n• One\n• Two & three');
assert.equal(feedPostPlainText(legacy), legacy);
assert.equal(feedPostExcerpt('<p>' + 'word '.repeat(60) + '</p>', 40), 'word word word word word word word word…');
assert.equal(feedPostExcerpt('Short'), 'Short');
assert.equal(feedPostHtml(''), '');

// Editor leftovers are cleaned: non-breaking spaces and the cursor marker.
assert.equal(feedPostHtml('<p><strong>EDIT&nbsp;CHECK</strong><span class="ql-cursor">\ufeff</span></p>'), '<p><strong>EDIT CHECK</strong></p>');

console.log('feedPostBody tests passed');
