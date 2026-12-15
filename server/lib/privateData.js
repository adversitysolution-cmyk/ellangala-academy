import fs from 'node:fs';
import path from 'node:path';

export const privateDataDir = path.resolve(
  process.env.ACADEMY_PRIVATE_DATA_DIR || path.join(import.meta.dirname, '..', 'db', 'private')
);

export function writePrivateJson(filename, value) {
  fs.mkdirSync(privateDataDir, { recursive: true, mode: 0o700 });
  const target = path.join(privateDataDir, filename);
  const temporary = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(value, null, 2), { mode: 0o600 });
  fs.renameSync(temporary, target);
}
