import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import { artwork } from './art';

type Size = { width: number; height: number };
// A large sharing card is about twice as wide as it is tall. Pictures from 4:3 to 21:9 suit it;
// square icons and portrait pages get the small card instead, so nothing is cropped oddly.
export const sharesWide = ({ width, height }: Size) => width / height >= 1.3 && width / height <= 2.4;
export const sharingCard = (size?: Partial<Size>) => size?.width && size.height && sharesWide({ width: size.width, height: size.height }) ? 'summary_large_image' : 'summary';

// Artwork with see-through pixels stays a PNG: a JPEG would paint those pixels black.
// (The Slide panel has its own black background, so it is shared as a JPEG like the others.)
const transparentArtwork = new Set<ImageMetadata | undefined>([artwork.copycat]);

// The picture a page is shared with: its wide artwork at 1200 pixels when that suits a large card,
// otherwise a square cut from the centre. Several services do not read WebP, so it is a JPEG.
export async function sharingImage(wide?: ImageMetadata, square?: ImageMetadata) {
  const source = wide && sharesWide(wide) ? wide : square ?? wide;
  if (!source) return undefined;
  const format = transparentArtwork.has(source) ? 'png' : 'jpg';
  if (sharesWide(source)) return getImage({ src: source, width: Math.min(1200, source.width), format, quality: 85 });
  const size = Math.min(1200, source.width, source.height);
  return getImage({ src: source, width: size, height: size, fit: 'cover', position: 'center', format, quality: 85 });
}

// A game design document is shared with a JPEG copy of its cover, written next to the original by the build
// (scripts/build-output.mjs).
export const documentSharingPath = (preview: string) => preview.replace(/\.webp$/, '-share.jpg');

// The home page is shared with a cut of its own hero picture (scripts/build-brand-files.mjs).
export const homeSharing = { src: '/decor/playroom/world-hero-share.jpg?v=20261224', width: 1200, height: 630 };
