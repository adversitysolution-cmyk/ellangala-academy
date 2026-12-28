export const cardImageWidths = [320, 640, 960];
export const cardImageDirectories = ['books', 'programs', 'events', 'community'];
export const cardImageExtension = /\.(?:jpe?g|png|webp)$/i;

export function cardImageFileName(name, width) {
  return `${name}.${width}.webp`;
}

export function getCardImageSrcSet(src, includeStatic) {
  if (!src || !cardImageExtension.test(src)) return undefined;

  const lastSlash = src.lastIndexOf('/');
  const directory = src.slice(0, lastSlash);
  const name = src.slice(lastSlash + 1);
  let base;
  if (directory === '/uploads') {
    base = '/uploads/card-images';
  } else if (includeStatic && cardImageDirectories.some((item) => directory === `/assets/images/${item}`)) {
    base = directory.replace('/assets/images/', '/assets/card-images/');
  } else {
    return undefined;
  }

  // Preserve URLs already encoded by the API and escape srcset separators.
  let encodedName;
  try {
    encodedName = encodeURIComponent(decodeURIComponent(name));
  } catch {
    encodedName = encodeURIComponent(name);
  }
  return cardImageWidths.map((width) => `${base}/${cardImageFileName(encodedName, width)} ${width}w`).join(', ');
}
