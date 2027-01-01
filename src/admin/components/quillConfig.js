// Rich-text editor (Quill) settings shared by the admin forms.

// Text pasted from Word, Google Docs or Kannada typing tools often has a
// non-breaking space between every word, which stops lines wrapping on the
// live page. Turn them into normal spaces as the text comes in
// (3 is Node.TEXT_NODE; the constant isn't available outside a browser).
const clipboard = {
  matchers: [[3, (node, delta) => {
    delta.ops.forEach((op) => {
      if (typeof op.insert === 'string') op.insert = op.insert.replace(/\u00a0/g, ' ');
    });
    return delta;
  }]]
};

// Blog articles.
export const ARTICLE_QUILL_MODULES = {
  toolbar: [
    [{ header: [2, 3, false] }],
    ['bold', 'italic', 'underline'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['blockquote', 'link'],
    ['clean']
  ],
  clipboard
};

// Feed posts: shorter, so no large headings.
export const FEED_QUILL_MODULES = {
  toolbar: [
    ['bold', 'italic', 'underline'],
    [{ list: 'bullet' }, { list: 'ordered' }],
    ['blockquote', 'link'],
    ['clean']
  ],
  clipboard
};
