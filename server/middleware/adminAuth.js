import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { privateDataDir, writePrivateJson } from '../lib/privateData.js';
import { isSupportedPassword, verifyPassword } from '../lib/passwords.js';

const profileFile = path.join(import.meta.dirname, '..', 'uploads', 'admin-profile.json');
const sessionsFile = 'admin-sessions-v2.json';
const day = 24 * 60 * 60 * 1000;
export const ADMIN_SESSION_MAX_AGE = 7 * day;
export const ADMIN_SESSION_COOKIE = 'academy_admin';
const sessionTokenPattern = /^[a-f0-9]{64}$/;

function digest(value) {
  return crypto.createHash('sha256').update(value).digest();
}

function loadSessions() {
  try {
    const list = JSON.parse(fs.readFileSync(path.join(privateDataDir, sessionsFile), 'utf8'));
    return new Map(list.filter((item) => item.expiresAt > Date.now()).map(({ id, ...session }) => [id, session]));
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('Unable to read admin sessions.');
    return new Map();
  }
}

function saveSessions(sessions) {
  writePrivateJson(sessionsFile, Array.from(sessions, ([id, session]) => ({ id, ...session })));
}

export async function verifyCredentials(email, password) {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!configuredEmail || typeof email !== 'string' || !isSupportedPassword(password)) return false;

  let profileEmail;
  try {
    const profile = JSON.parse(fs.readFileSync(profileFile, 'utf8'));
    if (typeof profile.email === 'string') profileEmail = profile.email.trim().toLowerCase();
  } catch {}

  const suppliedEmail = email.trim().toLowerCase();
  if (suppliedEmail !== configuredEmail && suppliedEmail !== profileEmail) return false;
  if (process.env.ADMIN_PASSWORD_HASH) return verifyPassword(password, process.env.ADMIN_PASSWORD_HASH);

  const configuredPassword = process.env.ADMIN_PASSWORD;
  // The retired credentials remain invalid even if an old environment file contains them.
  const retired = new Set([
    'c7c402c5184c9b7f9180b236de15c7158ad0feadc7bb2627714e8f721f78cf3c',
    '9b0cb48f41e0921f1388b57182bd8ab72a0e520cc08bab1d84c2673d7f2ec402'
  ]);
  if (!configuredPassword || retired.has(digest(configuredPassword).toString('hex'))) return false;
  return crypto.timingSafeEqual(digest(password), digest(configuredPassword));
}

export function createSession(email, remember = false) {
  const token = crypto.randomBytes(32).toString('hex');
  const sessions = loadSessions();
  sessions.set(digest(token).toString('hex'), {
    email: email.trim().toLowerCase(),
    expiresAt: Date.now() + (remember ? ADMIN_SESSION_MAX_AGE : day)
  });
  saveSessions(sessions);
  return token;
}

export function getAdminToken(req) {
  const bearer = req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (bearer) return bearer;
  const cookie = (req.headers.cookie || '').split(';').map((item) => item.trim())
    .find((item) => item.startsWith(`${ADMIN_SESSION_COOKIE}=`));
  const value = cookie?.slice(ADMIN_SESSION_COOKIE.length + 1);
  return sessionTokenPattern.test(value || '') ? value : null;
}

export function revokeAdminSession(req) {
  const token = getAdminToken(req);
  if (!token) return;
  const sessions = loadSessions();
  if (sessions.delete(digest(token).toString('hex'))) saveSessions(sessions);
}

export function requireAdminAuth(req, res, next) {
  const token = getAdminToken(req);
  const session = token && loadSessions().get(digest(token).toString('hex'));
  if (!session) return res.status(401).json({ error: 'Please sign in to continue.' });
  req.adminEmail = session.email;
  next();
}
