// One email rule for the browser and the server, so a form never accepts an
// address the API then rejects (or the reverse). Deliberately simple: a local
// part, one @, and a domain with a dot — no spaces. Browsers' own
// type="email" check accepts "name@host" with no dot, which is never a real
// inbox for our members.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;
export const MAX_EMAIL_LENGTH = 254;
// Same rule for <input pattern> (browsers anchor it), so the native form check
// matches isValidEmail().
export const EMAIL_INPUT_PATTERN = '[^\\s@]+@[^\\s@]+\\.[^\\s@.]{2,}';
export const EMAIL_INPUT_TITLE = 'Please enter a valid email address, for example name@gmail.com';

export function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function isValidEmail(value) {
  const email = normalizeEmail(value);
  return email.length <= MAX_EMAIL_LENGTH && EMAIL_RE.test(email);
}

// Returns an error message, or '' when the value is acceptable.
export function emailError(value, { required = true, label = 'email address' } = {}) {
  const email = normalizeEmail(value);
  if (!email) return required ? `Please enter your ${label}.` : '';
  return isValidEmail(email) ? '' : `Please enter a valid ${label} (for example name@gmail.com).`;
}
