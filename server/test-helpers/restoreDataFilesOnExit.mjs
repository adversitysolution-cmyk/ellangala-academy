import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The app persists data to tracked JSON files in server/db. Importing this module
// snapshots them, and they are restored when the process exits (pass or fail), so
// a test run leaves the working tree clean. Import it before the app is loaded.
//
// `node --test` runs test files as concurrent processes that write the same files,
// so a per-process snapshot could capture another process's writes. Instead,
// concurrent processes share one snapshot (taken by the first to start) and the
// last one to exit restores it. A lock directory serialises join and exit.
const DB_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'db');
const DATA_FILES = [
  'community-posts.json',
  'notifications.json',
  'community-users.json',
  'community-hero-banner.json',
  'community-quote-card.json'
];

const key = crypto.createHash('sha1').update(DB_DIR).digest('hex').slice(0, 12);
const STATE_DIR = path.join(os.tmpdir(), `ellangala-test-data-${key}`);
const LOCK_DIR = `${STATE_DIR}.lock`;
const PIDS_DIR = path.join(STATE_DIR, 'pids');
const SNAPSHOT_DIR = path.join(STATE_DIR, 'snapshot');

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function withLock(fn) {
  const deadline = Date.now() + 10_000;
  for (;;) {
    try {
      fs.mkdirSync(LOCK_DIR);
      break;
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
      if (Date.now() > deadline) {
        // A holder was killed mid-critical-section; take the lock over.
        fs.rmSync(LOCK_DIR, { recursive: true, force: true });
        continue;
      }
      sleepSync(10);
    }
  }
  try {
    return fn();
  } finally {
    fs.rmSync(LOCK_DIR, { recursive: true, force: true });
  }
}

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === 'EPERM';
  }
}

function livePids() {
  if (!fs.existsSync(PIDS_DIR)) return [];
  return fs.readdirSync(PIDS_DIR).map(Number).filter(pid => pid !== process.pid && isAlive(pid));
}

withLock(() => {
  // Join a snapshot only while another live test process holds it; otherwise
  // (none yet, or left over by a killed run) take a fresh one.
  if (livePids().length === 0) {
    fs.rmSync(STATE_DIR, { recursive: true, force: true });
    fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    fs.mkdirSync(PIDS_DIR, { recursive: true });
    for (const f of DATA_FILES) {
      const src = path.join(DB_DIR, f);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(SNAPSHOT_DIR, f));
    }
  }
  fs.writeFileSync(path.join(PIDS_DIR, String(process.pid)), '');
});

process.on('exit', () => {
  withLock(() => {
    fs.rmSync(path.join(PIDS_DIR, String(process.pid)), { force: true });
    if (livePids().length > 0) return;
    for (const f of fs.existsSync(SNAPSHOT_DIR) ? fs.readdirSync(SNAPSHOT_DIR) : []) {
      fs.copyFileSync(path.join(SNAPSHOT_DIR, f), path.join(DB_DIR, f));
    }
    fs.rmSync(STATE_DIR, { recursive: true, force: true });
  });
});

// 'exit' does not fire on signals by default (e.g. a test-runner timeout).
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => process.exit(1));
}
