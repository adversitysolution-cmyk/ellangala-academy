import test from 'node:test';
import assert from 'node:assert/strict';

const {
  createCommunityUser,
  authenticateCommunityUser,
  getCommunityUserByToken,
  requestCommunityPasswordReset,
  resetCommunityPasswordWithCode,
  adminSetCommunityUserPassword,
  deleteCommunityUser,
  maskEmail
} = await import('./db/communityStore.js');

const created = [];
test.after(async () => {
  for (const id of created) await deleteCommunityUser(id);
});

async function makeUser(phone, email) {
  const user = await createCommunityUser({ name: `Reset Tester ${phone.slice(-4)}`, phone, email, password: 'oldPass1' });
  created.push(user.id);
  return user;
}

test('maskEmail hides most of the local part', () => {
  assert.equal(maskEmail('vijay@example.com'), 'vi***@example.com');
  assert.equal(maskEmail('ab@x.in'), 'a***@x.in');
  assert.equal(maskEmail('not-an-email'), '');
});

test('emailed code resets the password and signs out the old session', async () => {
  const user = await makeUser('9000011111', 'reset.tester@example.com');
  const sent = [];
  const result = await requestCommunityPasswordReset('  Reset.Tester@Example.com ', async (msg) => { sent.push(msg); return true; });

  assert.equal(result.channel, 'email');
  assert.equal(result.maskedEmail, 're**********@example.com');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'reset.tester@example.com');
  assert.match(sent[0].code, /^\d{6}$/);

  await assert.rejects(
    resetCommunityPasswordWithCode({ identifier: 'reset.tester@example.com', code: sent[0].code === '000000' ? '111111' : '000000', newPassword: 'newPass1' }),
    /incorrect or has expired/
  );

  const updated = await resetCommunityPasswordWithCode({ identifier: 'reset.tester@example.com', code: sent[0].code, newPassword: 'newPass1' });
  assert.equal(updated.id, user.id);
  assert.ok(updated.token);
  assert.equal(await getCommunityUserByToken(user.token), null, 'old session token no longer works');

  await assert.rejects(authenticateCommunityUser({ identifier: '9000011111', password: 'oldPass1' }), /Invalid/);
  const loggedIn = await authenticateCommunityUser({ identifier: '9000011111', password: 'newPass1' });
  assert.equal(loggedIn.id, user.id);

  // A code works once only.
  await assert.rejects(
    resetCommunityPasswordWithCode({ identifier: 'reset.tester@example.com', code: sent[0].code, newPassword: 'again123' }),
    /incorrect or has expired/
  );
});

test('code is invalidated after too many wrong attempts', async () => {
  await makeUser('9000022222', 'lockout@example.com');
  let code;
  await requestCommunityPasswordReset('lockout@example.com', async (msg) => { code = msg.code; return true; });
  const wrong = code === '123456' ? '654321' : '123456';
  for (let i = 0; i < 5; i++) {
    await assert.rejects(resetCommunityPasswordWithCode({ identifier: 'lockout@example.com', code: wrong, newPassword: 'newPass1' }));
  }
  await assert.rejects(
    resetCommunityPasswordWithCode({ identifier: 'lockout@example.com', code, newPassword: 'newPass1' }),
    /incorrect or has expired/
  );
});

test('unknown, shared or invalid emails get the contact-us fallback or an error', async () => {
  await makeUser('9000033333', '');
  await makeUser('9000066666', 'shared@example.com');
  await makeUser('9000077777', 'shared@example.com');
  const send = async () => { throw new Error('should not send'); };
  assert.deepEqual(await requestCommunityPasswordReset('nobody@example.com', send), { channel: 'none' });
  assert.deepEqual(await requestCommunityPasswordReset('shared@example.com', send), { channel: 'none' });
  assert.deepEqual(await requestCommunityPasswordReset('9000033333', send), { channel: 'none' });
  await assert.rejects(requestCommunityPasswordReset('', send), /email address/);
  await assert.rejects(requestCommunityPasswordReset('bad@email', send), /valid email/);
});

test('a mobile number still works for older clients', async () => {
  await makeUser('9000088888', 'legacy@example.com');
  let code;
  const res = await requestCommunityPasswordReset('9000088888', async (msg) => { code = msg.code; return true; });
  assert.equal(res.channel, 'email');
  const user = await resetCommunityPasswordWithCode({ phone: '9000088888', code, newPassword: 'newPass1' });
  assert.ok(user.token);
});

test('failed email send is reported and stores no code', async () => {
  await makeUser('9000044444', 'bounce@example.com');
  await assert.rejects(requestCommunityPasswordReset('bounce@example.com', async () => false), /could not send/);
  await assert.rejects(
    resetCommunityPasswordWithCode({ identifier: 'bounce@example.com', code: '000000', newPassword: 'newPass1' }),
    /incorrect or has expired/
  );
});

test('admin can set a new password directly', async () => {
  const user = await makeUser('9000055555', '');
  await assert.rejects(adminSetCommunityUserPassword(user.id, 'ab'), /at least 4/);
  await adminSetCommunityUserPassword(user.id, 'tempPass9');
  assert.equal(await getCommunityUserByToken(user.token), null);
  const loggedIn = await authenticateCommunityUser({ identifier: '9000055555', password: 'tempPass9' });
  assert.equal(loggedIn.id, user.id);
});
