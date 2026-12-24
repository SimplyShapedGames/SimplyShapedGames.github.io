// A finishing step of the build, run once the pages and their images are written (see astro.config.mjs).
import { readdir, readFile, rm } from 'node:fs/promises';
import { basename, relative, resolve } from 'node:path';

const walk = async directory => (await Promise.all((await readdir(directory, { withFileTypes: true })).map(entry => entry.isDirectory() ? walk(resolve(directory, entry.name)) : resolve(directory, entry.name)))).flat();
const within = (root, file) => relative(root, file).replaceAll('\\', '/');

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
