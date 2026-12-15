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

  await assert.rejects(authenticateCommunityUser({ identifier: '9000011111', password: 'oldPass1' }), /Incorrect email or password/);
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

test('unknown or invalid emails get the contact-us fallback or an error', async () => {
  const send = async () => { throw new Error('should not send'); };
  assert.deepEqual(await requestCommunityPasswordReset('nobody@example.com', send), { channel: 'none' });
  assert.deepEqual(await requestCommunityPasswordReset('9123477777', send), { channel: 'none' });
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
  const user = await makeUser('9000055555', 'admin.reset@example.com');
  await assert.rejects(adminSetCommunityUserPassword(user.id, 'ab'), /at least 4/);
  await adminSetCommunityUserPassword(user.id, 'tempPass9');
  assert.equal(await getCommunityUserByToken(user.token), null);
  const loggedIn = await authenticateCommunityUser({ identifier: '9000055555', password: 'tempPass9' });
  assert.equal(loggedIn.id, user.id);
});

test('signup requires a valid, unique email and stores it lowercased', async () => {
  await assert.rejects(
    createCommunityUser({ name: 'No Email', phone: '9000099991', password: 'pass1234' }),
    /enter your email address/
  );
  await assert.rejects(
    createCommunityUser({ name: 'Bad Email', phone: '9000099992', email: 'bad@gmail', password: 'pass1234' }),
    /valid email address/
  );
  const user = await makeUser('9000099993', '  Unique.Member@Gmail.com ');
  assert.equal(user.email, 'unique.member@gmail.com');
  await assert.rejects(
    createCommunityUser({ name: 'Dup', phone: '9000099994', email: 'UNIQUE.member@gmail.com', password: 'pass1234' }),
    /already exists/
  );
});

test('members sign in with email (any case); wrong password gets one clear message', async () => {
  const user = await makeUser('9000099995', 'signin.member@gmail.com');
  const loggedIn = await authenticateCommunityUser({ identifier: ' SignIn.Member@gmail.com ', password: 'oldPass1' });
  assert.equal(loggedIn.id, user.id);
  await assert.rejects(
    authenticateCommunityUser({ identifier: 'signin.member@gmail.com', password: 'nope' }),
    /Incorrect email or password/
  );
  await assert.rejects(
    authenticateCommunityUser({ identifier: 'signin.member@gmail', password: 'oldPass1' }),
    /valid email address/
  );
  // Older accounts can still use their mobile number.
  const byPhone = await authenticateCommunityUser({ identifier: '9000099995', password: 'oldPass1' });
  assert.equal(byPhone.id, user.id);
});

test('profile email can be changed or added but not removed or duplicated', async () => {
  const a = await makeUser('9000099996', 'profile.a@gmail.com');
  await makeUser('9000099997', 'profile.b@gmail.com');
  const { updateCommunityUserProfile } = await import('./db/communityStore.js');
  await assert.rejects(updateCommunityUserProfile(a.token, { email: '' }), /enter your email/);
  await assert.rejects(updateCommunityUserProfile(a.token, { email: 'Profile.B@gmail.com' }), /Another account/);
  const updated = await updateCommunityUserProfile(a.token, { email: 'Profile.A2@Gmail.com' });
  assert.equal(updated.email, 'profile.a2@gmail.com');
  const again = await authenticateCommunityUser({ identifier: 'profile.a2@gmail.com', password: 'oldPass1' });
  assert.equal(again.id, a.id);
});
