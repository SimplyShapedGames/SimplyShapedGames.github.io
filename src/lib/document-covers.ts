import type { ImageMetadata } from 'astro';

// The document covers are published as they are under /documents/game-design/, where the document pages show them whole.
// Importing the same files here lets the image pipeline make the small copies the home page list needs.
const covers = import.meta.glob<ImageMetadata>('../../public/documents/game-design/*.webp', { eager: true, import: 'default' });
export function documentCover(preview: string) {
  const cover = covers[`../../public${preview}`];
  if (!cover) throw new Error(`No cover file for ${preview}`);
  return cover;
}
