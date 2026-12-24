// Two finishing steps of the build, run once the pages and their images are written (see astro.config.mjs).
import { readdir, readFile, rm } from 'node:fs/promises';
import { basename, relative, resolve } from 'node:path';
import sharp from 'sharp';

const walk = async directory => (await Promise.all((await readdir(directory, { withFileTypes: true })).map(entry => entry.isDirectory() ? walk(resolve(directory, entry.name)) : resolve(directory, entry.name)))).flat();
const within = (root, file) => relative(root, file).replaceAll('\\', '/');

// A game design document is shared with a JPEG copy of its cover: several services do not read WebP.
// The copy keeps the size of the original cover and sits next to it.
export const shareCoverPath = preview => preview.replace(/\.webp$/, '-share.jpg');
export async function writeShareCovers(root) {
  const directory = resolve(root, 'documents/game-design');
  const covers = (await readdir(directory)).filter(file => file.endsWith('.webp'));
  for (const cover of covers) {
    // Read into memory first: on Windows an image opened by path can stay locked.
    await sharp(await readFile(resolve(directory, cover))).flatten({ background: '#ffffff' }).jpeg({ quality: 85, mozjpeg: true }).toFile(resolve(directory, shareCoverPath(cover)));
  }
  return covers.map(shareCoverPath);
}

// The build copies every imported original into _astro/, used or not. A file there is in use when its
// (fingerprinted) name appears in another text file of the output: a page, a stylesheet, a script,
// the feed, the manifest or a sitemap.
const textFile = /\.(?:html|css|js|mjs|json|xml|txt|webmanifest|svg)$/i;
export async function unreferencedAssets(root) {
  const files = await walk(root);
  const texts = await Promise.all(files.filter(file => textFile.test(file)).map(async file => ({ file, text: await readFile(file, 'utf8') })));
  return files.filter(file => within(root, file).startsWith('_astro/')).filter(file => {
    const names = new Set([basename(file), encodeURI(basename(file)), encodeURIComponent(basename(file))]);
    return !texts.some(other => other.file !== file && [...names].some(name => other.text.includes(name)));
  }).map(file => within(root, file)).sort();
}
export async function pruneUnusedAssets(root) {
  const removed = [];
  // Removing a file can leave the files only it named without a reader, so look again until nothing is left.
  for (let unused = await unreferencedAssets(root); unused.length; unused = await unreferencedAssets(root)) {
    for (const path of unused) await rm(resolve(root, path));
    removed.push(...unused);
  }
  return removed;
}

// Every _astro/ address written in the output must exist: the check that pruning never removed a file in use.
export async function missingAssets(root) {
  const files = await walk(root);
  const present = new Set(files.map(file => within(root, file)));
  const missing = new Set();
  for (const file of files.filter(file => textFile.test(file))) {
    for (const [, path] of (await readFile(file, 'utf8')).matchAll(/\/(_astro\/[^"'\s)<>,?#&\\]+)/g)) {
      if (!present.has(decodeURIComponent(path))) missing.add(`${within(root, file)}: /${path}`);
    }
  }
  return [...missing].sort();
}
