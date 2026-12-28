import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);
const pbkdf2 = promisify(crypto.pbkdf2);
const options = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const validSalt = /^[0-9a-f]{32}$/;
const validKey = /^[0-9a-f]{128}$/;

export function isSupportedPassword(password) {
  return typeof password === 'string' && password.length > 0 && Buffer.byteLength(password) <= 1024;
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, 64, options);
  return `scrypt-v1:${salt}:${key.toString('hex')}`;
}

export async function verifyPassword(password, stored, { allowLegacy = false } = {}) {
  if (!isSupportedPassword(password) || typeof stored !== 'string') return false;

  const [first, second, third, extra] = stored.split(':');
  if (extra !== undefined) return false;
  const modern = first === 'scrypt-v1';
  const salt = modern ? second : first;
  const expected = modern ? third : second;
  if ((!modern && (!allowLegacy || third !== undefined))
    || !validSalt.test(salt || '') || !validKey.test(expected || '')) return false;

  const key = modern
    ? await scrypt(password, salt, 64, options)
    : await pbkdf2(password, salt, 1000, 64, 'sha512');
  return crypto.timingSafeEqual(key, Buffer.from(expected, 'hex'));
}
