import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// Pictures published under public/ that are reduced copies of existing artwork. Nothing is redrawn:
// each one is the original scaled down or cut. To rebuild them: node scripts/build-brand-files.mjs
//
// The header and footer draw the name as two CSS masks, at most 27.52 CSS pixels high (1.72rem).
// The published masks are the original lettering scaled to three times that height, for 3x phone screens.
export const wordmarkHeight = 84;
export const wordmarks = [
  { source: 'src/assets/brand/simplyshaped-wordmark.png', published: 'public/brand/simplyshaped-wordmark.png', width: 408 },
  { source: 'src/assets/brand/games-wordmark-suffix.png', published: 'public/brand/games-wordmark-suffix.png', width: 174 },
];
export const renderWordmark = ({ source, width }) => sharp(source).resize({ width, height: wordmarkHeight, fit: 'fill', kernel: 'lanczos3' });

// The home page is shared with the right-hand part of its own hero picture, where the islands are,
// cut to the 1200 by 630 format of a large sharing card.
export const homeShare = { source: 'public/decor/playroom/world-hero.webp', published: 'public/decor/playroom/world-hero-share.jpg', crop: { left: 701, top: 0, width: 2499, height: 1312 }, width: 1200, height: 630 };
export const renderHomeShare = async () => sharp(await readFile(homeShare.source)).extract(homeShare.crop).resize({ width: homeShare.width, height: homeShare.height, fit: 'fill', kernel: 'lanczos3' });

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const wordmark of wordmarks) {
    await renderWordmark(wordmark).png({ compressionLevel: 9, adaptiveFiltering: false }).toFile(wordmark.published);
    console.log(`Wrote ${wordmark.published} at ${wordmark.width}x${wordmarkHeight}.`);
  }
  await (await renderHomeShare()).jpeg({ quality: 85, mozjpeg: true }).toFile(homeShare.published);
  console.log(`Wrote ${homeShare.published} at ${homeShare.width}x${homeShare.height}.`);
}
