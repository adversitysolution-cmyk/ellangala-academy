// Run: node src/shared/articleHtml.test.js
import assert from 'node:assert/strict';
import { normalizeArticleHtml } from './articleHtml.js';

// Non-breaking spaces between words become normal spaces, so lines can wrap.
assert.equal(
  normalizeArticleHtml('<p>ಭಗವದ್ಗೀತೆ&nbsp;ಕೇವಲ&nbsp;ಒಂದು\u00a0ಧಾರ್ಮಿಕ&#160;ಗ್ರಂಥವಲ್ಲ.</p>'),
  '<p>ಭಗವದ್ಗೀತೆ ಕೇವಲ ಒಂದು ಧಾರ್ಮಿಕ ಗ್ರಂಥವಲ್ಲ.</p>'
);
// Mixed runs collapse to a single space; plain spacing is left alone.
assert.equal(normalizeArticleHtml('<p>a &nbsp;&nbsp; b  c</p>'), '<p>a b  c</p>');

// Empty headings and paragraphs (the editor's blank lines) are dropped.
assert.equal(
  normalizeArticleHtml('<h1></h1><h1></h1><h3><strong>Title</strong>...</h3><p></p><p>&nbsp;</p><p><br></p><p><strong> </strong></p><p>Body</p>'),
  '<h3><strong>Title</strong>...</h3><p>Body</p>'
);
// Elements with attributes are handled; non-empty content is kept as is.
assert.equal(normalizeArticleHtml('<p class="ql-align-center"><br></p><p class="ql-align-center">Hi</p>'), '<p class="ql-align-center">Hi</p>');
assert.equal(normalizeArticleHtml('<p>Line<br>break</p>'), '<p>Line<br>break</p>');

// Tolerates missing input.
assert.equal(normalizeArticleHtml(undefined), '');
assert.equal(normalizeArticleHtml(''), '');

// The live 28 Dec post: no &nbsp; left and no empty blocks.
const live = '<h1></h1><h1></h1><h3><strong>ತಿಳಿದುಕೊಳ್ಳುವುದರಿಂದ&nbsp;ಬದುಕಿನಲ್ಲಿ</strong>...</h3><p>ಪ್ರಾಚೀನ&nbsp;ಭಾರತೀಯ</p><p></p><h2><strong>ಶಕ್ತಿ&nbsp;ಏನು?</strong></h2>';
const cleaned = normalizeArticleHtml(live);
assert.ok(!cleaned.includes('&nbsp;'));
assert.ok(!/<(p|h1)><\/\1>/.test(cleaned));

console.log('articleHtml tests passed');
