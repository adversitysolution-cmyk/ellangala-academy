import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import test from 'node:test';
import { hashPassword, verifyPassword } from './lib/passwords.js';
import { createCheckoutProof, isValidCheckoutProof } from './lib/checkoutProof.js';

test('password hashes are salted, and older hashes are accepted only during migration', async () => {
  const password = 'a password for this test run';
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.notEqual(first, second);
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword('wrong password', first), false);
  const salt = crypto.randomBytes(16).toString('hex');
  const old = `${salt}:${crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex')}`;
  assert.equal(await verifyPassword(password, old), false);
  assert.equal(await verifyPassword(password, old, { allowLegacy: true }), true);
});

test('a checkout proof is scoped to the specific purchase and resource type', () => {
  process.env.RAZORPAY_KEY_SECRET = 'synthetic-checkout-test-key';
  const proof = createCheckoutProof('order', 'test-purchase');
  assert.equal(isValidCheckoutProof('order', 'test-purchase', proof), true);
  assert.equal(isValidCheckoutProof('order', 'a-different-purchase', proof), false);
  assert.equal(isValidCheckoutProof('enrollment', 'test-purchase', proof), false);
  assert.equal(isValidCheckoutProof('order', 'test-purchase', ''), false);
  delete process.env.RAZORPAY_KEY_SECRET;
});

test('admin cookie, logout, origin controls, and public content boundary', async (t) => {
  const stateDir = await fs.mkdtemp(path.join(os.tmpdir(), 'academy-auth-test-'));
  process.env.ACADEMY_PRIVATE_DATA_DIR = stateDir;
  process.env.ADMIN_EMAIL = 'editor@example.com';
  process.env.ADMIN_PASSWORD_HASH = await hashPassword('synthetic admin test password');
  process.env.ACADEMY_NO_LISTEN = '1';
  process.env.ACADEMY_PRERENDER = '1';
  for (const key of ['DB_HOST', 'DB_USER', 'DB_NAME']) delete process.env[key];

  const { default: app } = await import('./index.js');
  const server = app.listen(0);
  await once(server, 'listening');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(stateDir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const json = { 'Content-Type': 'application/json' };
  const credentials = { email: process.env.ADMIN_EMAIL, password: 'synthetic admin test password' };
  const post = (route, body, headers = {}) => fetch(base + route, {
    method: 'POST', headers: { ...json, ...headers }, body: JSON.stringify(body)
  });

  assert.equal((await fetch(base + '/api/admin/blogs')).status, 401);
  const publicProducts = await (await fetch(base + '/api/products?all=true')).json();
  assert(publicProducts.length > 0 && publicProducts.every((record) => record.status === 'published'));
  const publicEvents = await (await fetch(base + '/api/events?status=draft')).json();
  assert(publicEvents.every((event) => ['published', 'cancelled', 'completed'].includes(event.status)));

  assert.equal((await post('/api/admin/login', credentials, { Origin: 'https://unrelated.example' })).status, 403);
  assert.equal((await post('/api/admin/login', { ...credentials, password: 'bad password' })).status, 401);
  const login = await post('/api/admin/login', credentials, { 'X-Forwarded-Proto': 'https' });
  assert.equal(login.status, 200);
  assert.equal((await login.json()).token, undefined);
  const setCookie = login.headers.get('set-cookie');
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Strict/i);
  assert.match(setCookie, /Secure/i);
  const cookie = setCookie.split(';')[0];
  const persisted = await fs.readFile(path.join(stateDir, 'admin-sessions-v2.json'), 'utf8');
  assert(!persisted.includes(cookie.split('=')[1]));
  assert.equal((await fetch(base + '/api/admin/products', { headers: { cookie } })).status, 200);
  assert.equal((await post('/api/admin/logout', {}, { cookie })).status, 204);
  assert.equal((await fetch(base + '/api/admin/products', { headers: { cookie } })).status, 401);

  const home = await fetch(base);
  assert.match(home.headers.get('content-security-policy'), /object-src 'none'/);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await fetch(base + '/uploads/admin-sessions.json')).status, 404);
  const invalidInquiry = await post('/api/contact', { name: {}, email: 'member@example.com', message: 'test' });
  assert.equal(invalidInquiry.status, 400);
});
