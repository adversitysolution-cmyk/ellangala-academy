import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { cardImageExtension, cardImageFileName, cardImageWidths } from '../../src/shared/cardImages.js';

export async function writeCardImages(source, destination, { skipExisting = false } = {}) {
  const name = path.basename(source);
  if (!cardImageExtension.test(name)) return;

  const outputs = cardImageWidths.map((width) => ({
    width,
    file: path.join(destination, cardImageFileName(name, width))
  }));

  if (skipExisting) {
    const exists = await Promise.all(outputs.map(({ file }) => fs.access(file).then(() => true, () => false)));
    if (exists.every(Boolean)) return;
  }

  const image = sharp(source);
  const metadata = await image.metadata();
  if (metadata.pages > 1) return;

  await fs.mkdir(destination, { recursive: true });
  for (const { width, file } of outputs) {
    const data = await image.clone().rotate().resize({ width }).webp({ quality: 76 }).toBuffer();
    // Readers see either a complete variant or the original image fallback.
    const temporaryFile = `${file}.${process.pid}.tmp`;
    await fs.writeFile(temporaryFile, data);
    await fs.rename(temporaryFile, file);
  }
}
