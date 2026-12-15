import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidEmail, normalizeEmail, emailError } from './email.js';

test('accepts ordinary addresses, case and spaces normalised', () => {
  for (const e of ['vijay@gmail.com', ' Vijay.K+feed@Gmail.COM ', 'a@b.co.in', 'info@ellangala.com']) {
    assert.ok(isValidEmail(e), e);
  }
  assert.equal(normalizeEmail(' Vijay@Gmail.COM '), 'vijay@gmail.com');
});

test('rejects addresses that cannot be real inboxes', () => {
  for (const e of ['', 'vijay', 'vijay@', '@gmail.com', 'vijay@gmail', 'vi jay@gmail.com', 'a@b@c.com', 'vijay@gmail.c', 'vijay@gmail.com.', `${'a'.repeat(250)}@x.com`]) {
    assert.ok(!isValidEmail(e), e);
  }
});

test('emailError explains what is wrong', () => {
  assert.equal(emailError(''), 'Please enter your email address.');
  assert.equal(emailError('', { required: false }), '');
  assert.match(emailError('vijay@gmail'), /valid email address/);
  assert.equal(emailError('vijay@gmail.com'), '');
});
