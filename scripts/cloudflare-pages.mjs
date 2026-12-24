import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shortLinks } from '../src/lib/short-links.mjs';

export const limits = { files: 1000, fileBytes: 25 * 1024 * 1024 };
export const navigationCacheRules = ['/', '/:page', '/:page/', '/projects/:project', '/projects/:project/', '/fr/:page', '/fr/:page/', '/fr/projects/:project', '/fr/projects/:project/', '/*/index.html'];
// Astro content-hashes every file name under /_astro/, so those files never change at the same address.
// Fonts, decoration and brand files keep their name: the site writes their address with ?v=<date of the file>.
export const immutableCacheRules = ['/_astro/*', '/fonts/*', '/decor/*', '/brand/*'];
export const versionedFolders = ['fonts', 'decor', 'brand'];
// Pages of the previous theme also answered with an .html ending. Store listings still point at /privacypolicy.html.
export const aliasedPages = ['aboutme', 'privacypolicy', 'tags'];
export const contentTypeRules = { '/*.woff2': 'font/woff2', '/*.ico': 'image/x-icon', '/*.webmanifest': 'application/manifest+json', '/feed.xml': 'application/xml; charset=utf-8', '/fr/feed.xml': 'application/xml; charset=utf-8', '/CNAME': 'text/plain; charset=utf-8', '/.nojekyll': 'text/plain; charset=utf-8' };
const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const digest = data => createHash('sha256').update(data).digest('hex');

export { shortLinks };

// prefix '' gives the English journal aliases, '/fr' the French ones.
export function createPostRedirects(postFilenames, prefix = '') {
  assert(prefix === '' || prefix === '/fr', `Unknown language prefix: ${prefix}`);
  const rules = [];
  for (const filename of [...postFilenames].filter(name => name.endsWith('.md')).sort()) {
    const canonical = filename.slice(0, -3);
    assert(/^\d{4}-\d{2}-\d{2}-[A-Za-z0-9-]+$/.test(canonical), `Unsafe dated post URL: ${filename}`);
    const lowercase = canonical.toLowerCase();
    if (lowercase === canonical) continue;
    rules.push(`${prefix}/${lowercase} ${prefix}/${canonical}/ 301`, `${prefix}/${lowercase}/ ${prefix}/${canonical}/ 301`);
  }
  const heading = prefix ? '# The same lowercase aliases for the French journal.' : '# Dated journal aliases: preserve case-only URLs in Windows-built uploads.';
  return heading + '\n' + rules.join('\n') + '\n';
}

// A short link answers with and without a trailing slash, in both languages. It is a 302
// (temporary) because its target is an outside page that may move.
export function createShortLinkRedirects() {
  const rules = [];
  for (const [name, target] of Object.entries(shortLinks)) {
    assert(/^[a-z0-9-]+$/.test(name) && /^https:\/\/[^\s]+$/.test(target), `Unsafe short link: ${name}`);
    for (const prefix of ['', '/fr']) for (const suffix of ['', '/']) rules.push(`${prefix}/${name}${suffix} ${target} 302`);
  }
  return '# Short links to outside pages. Temporary, so the target can change.\n' + rules.join('\n') + '\n';
}

// One real address per page: the old .html address answers with a permanent redirect instead of a second copy.
// (Without the copy, Cloudflare itself sends the address without a final slash to the one with it.)
export function createPageAliasRedirects() {
  return '# Addresses of the previous theme that ended in .html.\n' + aliasedPages.map(page => `/${page}.html /${page}/ 301`).join('\n') + '\n';
}

export function mergePagesRedirects(existingSource, postFilenames) {
  const combined = existingSource + (existingSource.endsWith('\n') ? '\n' : '\n\n') + createPostRedirects(postFilenames) + '\n' + createPostRedirects(postFilenames, '/fr') + '\n' + createShortLinkRedirects() + '\n' + createPageAliasRedirects();
  const records = combined.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#')).map(line => line.split(/\s+/));
  const shortTargets = new Set(Object.values(shortLinks));
  assert(records.every(parts => parts.length === 3 && (shortTargets.has(parts[1]) ? parts[2] === '302' : parts[2] === '301')), 'Every migration or case-alias redirect must be an explicit 301, and every short link a 302');
  assert.equal(new Set(records.map(([source]) => source)).size, records.length, 'A game case-alias or short link conflicts with an existing migration redirect');
  return combined;
}

export function assertPublishablePath(path) {
  assert(path && !isAbsolute(path) && !/^[a-z]:/i.test(path) && !path.includes('\\'), `Unsafe upload path: ${path}`);
  const parts = path.split('/');
  assert(parts.every(part => part && part !== '.' && part !== '..'), `Unsafe upload path: ${path}`);
  assert(!parts.some(part => part.startsWith('.') && part !== '.nojekyll'), `Hidden/private file in upload: ${path}`);
  assert(!parts.some(part => /^(src|scripts|node_modules|docs|validation|functions|_posts|_layouts|_includes)$/i.test(part)), `Source directory in upload: ${path}`);
  assert(!/\.(?:astro|[cm]?tsx?|jsx|map|pem|key|zip)$/i.test(path), `Source, secret or archive in upload: ${path}`);
  assert(!/(?:^|\/)(?:_worker\.js|wrangler(?:\.[^/]*)?|package(?:-lock)?\.json|pnpm-lock\.yaml|AGENTS\.md)$/i.test(path), `Unexpected runtime/source file in static upload: ${path}`);
}

// Read a validated snapshot into memory before packaging. Never follow links or
// copy the project root: only the actual public dist files may be distributed.
export async function collectPagesFiles(distRoot) {
  const root = resolve(distRoot);
  const rootStat = await lstat(root);
  assert(rootStat.isDirectory() && !rootStat.isSymbolicLink(), 'Static output must be a real directory, not a link');
  const files = [];
  async function visit(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      const absolute = resolve(directory, entry.name);
      const path = relative(root, absolute).split(sep).join('/');
      assertPublishablePath(path);
      const info = await lstat(absolute);
      assert(!info.isSymbolicLink(), `Symbolic link in upload: ${path}`);
      if (info.isDirectory()) { await visit(absolute); continue; }
      assert(info.isFile(), `Non-regular file in upload: ${path}`);
      assert(info.size <= limits.fileBytes, `Cloudflare drag-and-drop file exceeds 25 MiB: ${path}`);
      const data = await readFile(absolute);
      assert(data.length <= limits.fileBytes, `Cloudflare drag-and-drop file exceeds 25 MiB: ${path}`);
      files.push({ path, data, bytes: data.length, sha256: digest(data) });
      assert(files.length <= limits.files, 'Cloudflare dashboard upload exceeds 1,000 files; do not silently omit files');
    }
  }
  await visit(root);
  return files;
}

export function verifyPagesHosting(files) {
  const byPath = new Map(files.map(file => [file.path, file]));
  for (const path of ['index.html', '404.html', 'fr/404.html', '_headers', '_redirects', 'robots.txt', 'sitemap-index.xml', 'feed.xml', 'CNAME', 'app-ads.txt', '.nojekyll']) {
    assert(byPath.has(path), `Static Pages output is missing ${path}`);
  }
  const text = path => byPath.get(path).data.toString('utf8');
  const headers = text('_headers').replaceAll('\r\n', '\n');
  const globalBlock = headers.match(/^\/\*\r?\n((?:[ \t]+[^\n]*\r?\n)+)/m)?.[1];
  assert(globalBlock, 'Missing global Cloudflare security headers');
  for (const header of [
    'X-Content-Type-Options: nosniff',
    'Referrer-Policy: strict-origin-when-cross-origin',
    'X-Frame-Options: DENY',
    'Permissions-Policy: camera=(), microphone=(), geolocation=()',
    'Strict-Transport-Security: max-age=31536000',
    "Content-Security-Policy: base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
  ]) assert(globalBlock.includes(header), `Missing Cloudflare security header: ${header}`);
  assert(!/X-Robots-Tag/i.test(globalBlock), 'Custom-domain pages must not inherit global noindex');
  assert(!/Cache-Control/i.test(globalBlock), 'Do not override hashed asset caching globally');
  const headerLines = headers.split('\n');
  const headerBlock = rule => {
    const start = headerLines.indexOf(rule);
    const lines = [];
    for (let index = start + 1; start >= 0 && index < headerLines.length && /^[ \t]+/.test(headerLines[index]); index++) lines.push(headerLines[index].trim());
    return lines;
  };
  for (const rule of navigationCacheRules) {
    assert(headerBlock(rule).includes('Cache-Control: no-cache, must-revalidate'), `Missing browser revalidation rule for ${rule}`);
  }
  for (const rule of immutableCacheRules) {
    assert(headerBlock(rule).includes('Cache-Control: public, max-age=31536000, immutable'), `Missing long-lived cache rule for ${rule}`);
  }
  for (const [rule, type] of Object.entries(contentTypeRules)) {
    assert(headerBlock(rule).includes(`Content-Type: ${type}`), `Missing explicit Content-Type rule for ${rule}`);
  }
  // The navigation patterns do not overlap and follow Cloudflare's documented
  // placeholder/splat syntax. The only other cache rules cover the hashed files
  // and the three folders whose addresses carry a version.
  const cacheRuleOwners = headerLines.flatMap((line, index) => {
    if (!/^[ \t]+Cache-Control:/i.test(line)) return [];
    let owner = index - 1;
    while (owner >= 0 && /^[ \t]+/.test(headerLines[owner])) owner--;
    return [headerLines[owner]];
  });
  assert.deepEqual(cacheRuleOwners, [...navigationCacheRules, ...immutableCacheRules], 'Keep cache overrides limited to the intended navigation/root routes, the hashed /_astro/ files and the versioned font, decoration and brand folders');
  for (const rule of ['https://:project.pages.dev/*', 'https://:version.:project.pages.dev/*', '/404.html', '/404', '/fr/404.html', '/fr/404']) {
    const start = headers.indexOf(`${rule}\n`);
    const block = start >= 0 ? headers.slice(start + rule.length + 1).split(/\n\s*\n/)[0] : '';
    assert(block.includes('X-Robots-Tag: noindex, follow'), `Missing noindex rule for ${rule}`);
  }
  assert.match(text('index.html'), /rel="canonical"[^>]*href="https:\/\/simplyshapedgames\.fr\/"/, 'Games homepage canonical must remain simplyshapedgames.fr');
  assert.match(text('robots.txt'), /^Allow: \/\s*$/m, 'Public domain must remain crawlable');
  assert(text('robots.txt').includes('https://simplyshapedgames.fr/sitemap-index.xml'), 'Robots sitemap must use the Games domain');
  assert.equal(text('CNAME').trim(), 'simplyshapedgames.fr', 'Compatibility CNAME has the wrong domain');
  assert.match(text('404.html'), /Page not found|A missing piece/, 'Preserve the real custom 404, not an SPA fallback');
  // Cloudflare Pages serves the nearest 404.html up the folder tree, so missing French addresses get this one.
  assert.match(text('fr/404.html'), /<html lang="fr"/, 'The 404 page for French addresses must be in French');
  assert.match(text('fr/404.html'), /Page introuvable|Une pièce manquante/, 'Preserve the real French 404 page');
  assert(!byPath.has('fr/404/index.html'), 'The French 404 must be the file fr/404.html, not a page at /fr/404/');
  const redirects = text('_redirects').replaceAll('\r\n', '\n');
  assert(!/^\/\*\s/m.test(redirects), 'Do not replace missing pages with a catch-all redirect');
  for (const file of files) {
    const [, french = '', canonical] = file.path.match(/^(fr\/)?(\d{4}-\d{2}-\d{2}-[^/]+)\/index\.html$/) ?? [];
    if (!canonical || canonical === canonical.toLowerCase()) continue;
    const prefix = french ? '/fr' : '';
    for (const suffix of ['', '/']) {
      assert(redirects.includes(`\n${prefix}/${canonical.toLowerCase()}${suffix} ${prefix}/${canonical}/ 301\n`), `Missing case-compatible journal redirect: ${prefix}/${canonical}${suffix}`);
    }
  }
  for (const page of aliasedPages) {
    assert(!byPath.has(`${page}.html`), `${page}.html must be a redirect, not a second copy of the page`);
    if (byPath.has(`${page}/index.html`)) assert(redirects.includes(`\n/${page}.html /${page}/ 301\n`), `Missing redirect from /${page}.html to /${page}/`);
  }
  // A short link must not also exist as a page: the redirect would hide it.
  for (const name of Object.keys(shortLinks)) for (const prefix of ['', 'fr/']) assert(!byPath.has(`${prefix}${name}/index.html`), `Short link ${name} must be a redirect only, not a page`);
  return { fileCount: files.length, totalBytes: files.reduce((sum, file) => sum + file.bytes, 0), largestFileBytes: Math.max(...files.map(file => file.bytes)) };
}

export async function packagePages({ distRoot, outputRoot }) {
  const input = resolve(distRoot);
  const output = resolve(outputRoot);
  const fromInput = relative(input, output);
  assert(fromInput && (fromInput === '..' || fromInput.startsWith(`..${sep}`) || isAbsolute(fromInput)), 'Release directory must not be inside the upload directory');
  const files = await collectPagesFiles(input);
  const summary = verifyPagesHosting(files);
  await mkdir(output, { recursive: true });
  const release = await mkdtemp(resolve(output, 'release-'));
  const directory = resolve(release, 'site');
  await mkdir(directory);
  for (const file of files) {
    const target = resolve(directory, ...file.path.split('/'));
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, file.data, { flag: 'wx' });
    assert.equal(digest(await readFile(target)), file.sha256, `Packaged file changed: ${file.path}`);
  }
  const manifest = {
    format: 'simplyshapedgames-cloudflare-pages-v1',
    createdAt: new Date().toISOString(),
    canonicalOrigin: 'https://simplyshapedgames.fr',
    ...summary,
    files: files.map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 })),
  };
  await writeFile(resolve(release, 'release-manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
  return { directory, manifest: resolve(release, 'release-manifest.json'), ...summary };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2] || 'verify';
  assert(['verify', 'package'].includes(mode), 'Use verify or package; this script never deploys');
  const distRoot = resolve(projectRoot, 'dist');
  if (mode === 'package') {
    const result = await packagePages({ distRoot, outputRoot: resolve(projectRoot, 'validation/cloudflare-pages') });
    console.log(JSON.stringify({ ...result, publication: 'Not uploaded. Upload only the site folder after confirming the correct Cloudflare Pages project.' }, null, 2));
  } else {
    const summary = verifyPagesHosting(await collectPagesFiles(distRoot));
    console.log(`Cloudflare Pages package verified: ${summary.fileCount} static files, ${summary.totalBytes} bytes; security/preview headers, canonical, robots, sitemap and both custom 404 pages present. No deployment performed.`);
  }
}
