import fs from 'node:fs/promises';
import path from 'node:path';
import { cardImageDirectories, cardImageExtension } from '../src/shared/cardImages.js';
import { writeCardImages } from '../server/lib/cardImageFiles.js';

async function prepareDirectory(source, destination, { skipExisting = false } = {}) {
  const entries = await fs.readdir(source, { withFileTypes: true });
  const images = entries.filter((entry) => entry.isFile() && cardImageExtension.test(entry.name));

  // Bound simultaneous Sharp pipelines on low-memory build hosts.
  for (let start = 0; start < images.length; start += 4) {
    await Promise.all(images.slice(start, start + 4).map(async ({ name }) => {
      try {
        await writeCardImages(path.join(source, name), destination, { skipExisting });
      } catch (error) {
        if (!skipExisting) throw error;
        console.warn(`Could not prepare upload thumbnail for ${name}: ${error.message}`);
      }
    }));
  }
}

export async function prepareStaticCardImages(publicDir, outDir) {
  for (const directory of cardImageDirectories) {
    await prepareDirectory(
      path.join(publicDir, 'assets', 'images', directory),
      path.join(outDir, 'assets', 'card-images', directory)
    );
  }
}

export async function prepareUploadedCardImages(uploadsDir) {
  await fs.mkdir(uploadsDir, { recursive: true });
  await prepareDirectory(uploadsDir, path.join(uploadsDir, 'card-images'), { skipExisting: true });
}
