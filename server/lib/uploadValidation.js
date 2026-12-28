import fs from 'node:fs/promises';

const mimeChecks = {
  'image/jpeg': (header) => header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff,
  'image/png': (header) => header.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')),
  'image/gif': (header) => /^GIF8[79]a$/.test(header.toString('ascii', 0, 6)),
  'image/webp': (header) => header.toString('ascii', 0, 4) === 'RIFF' && header.toString('ascii', 8, 12) === 'WEBP',
  'application/pdf': (header) => header.toString('ascii', 0, 5) === '%PDF-',
  'audio/mpeg': (header) => header.toString('ascii', 0, 3) === 'ID3' || (header[0] === 0xff && (header[1] & 0xe0) === 0xe0),
  'audio/wav': (header) => header.toString('ascii', 0, 4) === 'RIFF' && header.toString('ascii', 8, 12) === 'WAVE',
  'video/mp4': (header) => header.toString('ascii', 4, 8) === 'ftyp',
  'video/webm': (header) => header.subarray(0, 4).equals(Buffer.from('1a45dfa3', 'hex'))
};

export async function validateUpload(file, { imageOnly = false } = {}) {
  const mime = file.mimetype === 'audio/mp3' ? 'audio/mpeg' : file.mimetype;
  const handle = await fs.open(file.path, 'r');
  try {
    const header = Buffer.alloc(16);
    await handle.read(header, 0, header.length, 0);
    return (!imageOnly || mime.startsWith('image/')) && Boolean(mimeChecks[mime]?.(header));
  } finally {
    await handle.close();
  }
}

export async function removeInvalidUploads(files) {
  await Promise.all(files.map((file) => fs.unlink(file.path).catch(() => {})));
}
