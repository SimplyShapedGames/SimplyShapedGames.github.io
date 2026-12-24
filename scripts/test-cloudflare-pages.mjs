import test from 'node:test';
import assert from 'node:assert/strict';
import { lstat, mkdir, mkdtemp, readFile, readdir, rm, symlink, truncate, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
import { aliasedPages, assertPublishablePath, collectPagesFiles, createPageAliasRedirects, createPostRedirects, createShortLinkRedirects, immutableCacheRules, limits, mergePagesRedirects, navigationCacheRules, packagePages, shortLinks, verifyPagesHosting } from './cloudflare-pages.mjs';
import { missingAssets, pruneUnusedAssets, shareCoverPath, unreferencedAssets, writeShareCovers } from './build-output.mjs';
import { keptPostIds, publicGamePosts, verifyPreservedGameSources, verifyRedirects } from './site-contract.mjs';

const sourceHeaders = (await readFile('public/_headers', 'utf8')).replaceAll('\r\n', '\n');
const baseFiles = {
  'index.html': '<title>SimplyShapedGames</title><link rel="canonical" href="https://simplyshapedgames.fr/">',
  '404.html': '<h1>A missing piece</h1><p>Page not found</p>',
  'fr/404.html': '<html lang="fr"><h1>Une pièce manquante</h1><p>Page introuvable</p></html>',
  '_headers': sourceHeaders,
  '_redirects': createPostRedirects([]),
  'robots.txt': 'User-agent: *\nAllow: /\nSitemap: https://simplyshapedgames.fr/sitemap-index.xml\n',
  'sitemap-index.xml': '<?xml version="1.0"?><sitemapindex/>',
  'feed.xml': '<?xml version="1.0"?><rss/>',
  'CNAME': 'simplyshapedgames.fr\n',
  'app-ads.txt': 'public-advertising-verification\n',
  '.nojekyll': '',
};
const records = (replacements = {}) => Object.entries({ ...baseFiles, ...replacements }).map(([path, content]) => {
  const data = Buffer.from(content);
  return { path, data, bytes: data.length };
});
async function fixture(t) {
  const tempParent = resolve(tmpdir());
  const root = await mkdtemp(resolve(tempParent, 'simplyshapedgames-pages-test-'));
  t.after(async () => {
    // This test owns only this freshly-created temporary directory.
    assert.equal(dirname(root), tempParent);
    assert(basename(root).startsWith('simplyshapedgames-pages-test-'));
    await rm(root, { recursive: true, force: true });
  });
  const distRoot = resolve(root, 'dist');
  await mkdir(distRoot);
  await mkdir(resolve(distRoot, 'fr'));
  await Promise.all(Object.entries(baseFiles).map(([path, data]) => writeFile(resolve(distRoot, path), data)));
  return { root, distRoot, outputRoot: resolve(root, 'releases') };
}

test('upload paths exclude private/source/runtime material and traversal', () => {
  for (const path of ['index.html', '.nojekyll', '_headers', '_astro/logo.a123.webp', 'assets/img/original.png']) assertPublishablePath(path);
  for (const path of ['../secret', '/absolute', 'C:/secret', 'a\\b', 'a//b', '.private/art.png', 'node_modules/a.js', 'src/page.astro', 'assets/.env', 'file.map', 'key.pem', 'archive.zip', '_worker.js', 'functions/index.js', 'wrangler.jsonc', 'package.json', '_posts/draft.md']) {
    assert.throws(() => assertPublishablePath(path), undefined, path);
  }
});

test('Pages headers cover production previews and branch previews without noindex on custom domain', () => {
  const result = verifyPagesHosting(records());
  assert.equal(result.fileCount, Object.keys(baseFiles).length);
  verifyPagesHosting(records({ '_headers': sourceHeaders.replaceAll('\n', '\r\n') }));
});

test('navigation revalidates in both languages, fingerprinted and versioned files are cached for a year and nested artwork keeps default caching', () => {
  const rules = ['/', '/:page', '/:page/', '/projects/:project', '/projects/:project/', '/fr/:page', '/fr/:page/', '/fr/projects/:project', '/fr/projects/:project/', '/*/index.html'];
  assert.deepEqual(navigationCacheRules, rules);
  assert.deepEqual(immutableCacheRules, ['/_astro/*', '/fonts/*', '/decor/*', '/brand/*']);
  const matches = (rule, path) => new RegExp('^' + rule
    .replace(/[.+?^$()|[\]{}\\]/g, '\\$&')
    .replace(/:[A-Za-z]\w*/g, '[^/]+')
    .replace(/\*/g, '.*') + '$').test(path);
  const count = path => rules.filter(rule => matches(rule, path)).length;
  for (const path of ['/', '/index.html', '/aboutme', '/aboutme/', '/aboutme.html',
    '/aboutme/index.html', '/games/', '/journal/', '/2026-09-01-SSG-Copycat-Expansion/',
    '/projects/pieceperfect', '/projects/pieceperfect/', '/projects/pieceperfect/index.html',
    '/fr', '/fr/', '/fr/games', '/fr/games/', '/fr/games/index.html', '/fr/2026-09-01-SSG-Copycat-Expansion/',
    '/fr/projects/pieceperfect', '/fr/projects/pieceperfect/', '/fr/projects/pieceperfect/index.html']) {
    assert.equal(count(path), 1, 'Exactly one navigation cache rule for ' + path);
  }
  // Two rules match /fr/index.html, with the same value. Cloudflare sends that address on to /fr/, so it is never served.
  assert.equal(count('/fr/index.html'), 2);
  for (const path of ['/_astro/site.ab123.css', '/_astro/logo.xy123.webp', '/assets/img/art.png', '/brand/mark.svg', '/fonts/chewy/Chewy-Regular.woff2', '/decor/playroom/world-hero.webp', '/documents/game-design/void-voyagers.pdf', '/portraits/storm.webp']) {
    assert.equal(count(path), 0, 'A navigation rule must not match a nested file: ' + path);
  }
  // The year-long cache covers the hashed files and the three folders whose addresses carry a version, nothing else.
  const immutable = path => immutableCacheRules.filter(rule => matches(rule, path)).length;
  for (const path of ['/_astro/site.ab123.css', '/fonts/chewy/Chewy-Regular.woff2', '/decor/playroom/world-hero-800.webp', '/decor/workshop-cube.svg', '/brand/simplyshaped-wordmark.png', '/brand/icons/ssg-navy-abc/favicon.svg']) assert.equal(immutable(path), 1, 'Cached for a year: ' + path);
  for (const path of ['/', '/fr/', '/games/', '/assets/img/art.png', '/documents/game-design/void-voyagers.pdf', '/support/patreon-qr.svg', '/icons/uicons/pencil.svg', '/portraits/storm.webp', '/feed.xml']) assert.equal(immutable(path), 0, 'Not cached for a year: ' + path);
  for (const folder of ['fonts', 'decor', 'brand']) {
    assert.throws(() => verifyPagesHosting(records({ '_headers': sourceHeaders.replace(`/${folder}/*\n  Cache-Control: public, max-age=31536000, immutable`, `/${folder}/*\n  Cache-Control: public, max-age=3600`) })), /Missing long-lived cache rule/);
  }
  for (const rule of rules) {
    const changed = sourceHeaders.replace(rule + '\n  Cache-Control: no-cache, must-revalidate', rule + '\n  Cache-Control: public, max-age=3600');
    assert.throws(() => verifyPagesHosting(records({ '_headers': changed })), /Missing browser revalidation/);
  }
  assert.throws(() => verifyPagesHosting(records({ '_headers': sourceHeaders.replace('/*\n', '/*\n  Cache-Control: no-cache\n') })), /hashed asset caching globally/);
  assert.throws(() => verifyPagesHosting(records({ '_headers': sourceHeaders + '\n/assets/*\n  Cache-Control: no-cache\n' })), /cache overrides limited/);
  assert.throws(() => verifyPagesHosting(records({ '_headers': sourceHeaders + '\n/_astro/*\n  Cache-Control: no-cache\n' })), /cache overrides limited/);
  assert.throws(() => verifyPagesHosting(records({ '_headers': sourceHeaders.replace('Cache-Control: public, max-age=31536000, immutable', 'Cache-Control: public, max-age=3600') })), /Missing long-lived cache rule/);
  assert.throws(() => verifyPagesHosting(records({ '_headers': sourceHeaders + '\n/documents/*\n  Cache-Control: public, max-age=31536000, immutable\n' })), /cache overrides limited/, 'A folder whose addresses carry no version must not be cached for a year');
  assert.throws(() => verifyPagesHosting(records({ '_headers': sourceHeaders.replace('  Content-Type: font/woff2\n', '  Content-Type: application/octet-stream\n') })), /Missing explicit Content-Type rule for \/\*\.woff2/);
});

test('transport security and the content security policy are sent on every response', () => {
  assert.throws(() => verifyPagesHosting(records({ '_headers': sourceHeaders.replace('  Strict-Transport-Security: max-age=31536000\n', '') })), /Strict-Transport-Security/);
  assert.throws(() => verifyPagesHosting(records({ '_headers': sourceHeaders.replace("form-action 'self'", "form-action *") })), /Content-Security-Policy/);
});

test('case-only journal URLs redirect to the canonical route on every build platform', () => {
  const redirects = createPostRedirects(['2026-09-05-SSG-A-Home-For-The-Collection.md', '2026-09-01-already-lowercase.md', 'README.txt']);
  assert(redirects.includes('/2026-09-05-ssg-a-home-for-the-collection /2026-09-05-SSG-A-Home-For-The-Collection/ 301\n'));
  assert(redirects.includes('/2026-09-05-ssg-a-home-for-the-collection/ /2026-09-05-SSG-A-Home-For-The-Collection/ 301\n'));
  assert(!redirects.includes('already-lowercase'));
  assert.throws(() => createPostRedirects(['2026-09-05-A\n/malicious.md']), /Unsafe dated post/);
  const files = records({ '_redirects': redirects, '2026-09-05-SSG-A-Home-For-The-Collection/index.html': '<h1>Journal</h1>' });
  verifyPagesHosting(files);
  assert.throws(() => verifyPagesHosting(records({ '2026-09-05-SSG-A-Home-For-The-Collection/index.html': '<h1>Journal</h1>' })), /journal redirect/);
  const french = createPostRedirects(['2026-09-05-SSG-A-Home-For-The-Collection.md'], '/fr');
  assert(french.includes('/fr/2026-09-05-ssg-a-home-for-the-collection /fr/2026-09-05-SSG-A-Home-For-The-Collection/ 301\n'));
  assert(french.includes('/fr/2026-09-05-ssg-a-home-for-the-collection/ /fr/2026-09-05-SSG-A-Home-For-The-Collection/ 301\n'));
  verifyPagesHosting(records({ '_redirects': french, 'fr/2026-09-05-SSG-A-Home-For-The-Collection/index.html': '<h1>Journal</h1>' }));
  assert.throws(() => verifyPagesHosting(records({ '_redirects': redirects, 'fr/2026-09-05-SSG-A-Home-For-The-Collection/index.html': '<h1>Journal</h1>' })), /journal redirect: \/fr\//, 'English aliases do not cover the French journal');
  assert.throws(() => createPostRedirects([], '/de'), /Unknown language prefix/);
});

test('short links are temporary redirects in both languages and never a page', () => {
  const rules = createShortLinkRedirects().split('\n').filter(line => line && !line.startsWith('#'));
  assert.deepEqual(rules, ['/patreon', '/patreon/', '/fr/patreon', '/fr/patreon/'].map(source => `${source} ${shortLinks.patreon} 302`));
  assert.match(shortLinks.patreon, /^https:\/\/www\.patreon\.com\//);
  assert.throws(() => verifyPagesHosting(records({ 'patreon/index.html': '<h1>Patreon</h1>' })), /redirect only/);
});

test('the .html addresses of the previous theme are redirects, and the old privacy policy address keeps working', () => {
  assert.deepEqual(aliasedPages, ['aboutme', 'privacypolicy', 'tags']);
  const rules = createPageAliasRedirects().split('\n').filter(line => line && !line.startsWith('#'));
  assert.deepEqual(rules, ['/aboutme.html /aboutme/ 301', '/privacypolicy.html /privacypolicy/ 301', '/tags.html /tags/ 301']);
  // Store listings point at /privacypolicy.html: the built redirect list must always carry it.
  assert(mergePagesRedirects('', []).includes('\n/privacypolicy.html /privacypolicy/ 301\n'));
  const pages = Object.fromEntries(aliasedPages.map(page => [`${page}/index.html`, `<h1>${page}</h1>`]));
  verifyPagesHosting(records({ ...pages, '_redirects': mergePagesRedirects('', []) }));
  assert.throws(() => verifyPagesHosting(records({ ...pages })), /Missing redirect from \/aboutme\.html to \/aboutme\//, 'A page without its old address fails the check');
  assert.throws(() => verifyPagesHosting(records({ ...pages, '_redirects': mergePagesRedirects('', []).replace('/privacypolicy.html /privacypolicy/ 301\n', '') })), /Missing redirect from \/privacypolicy\.html/);
  assert.throws(() => verifyPagesHosting(records({ ...pages, '_redirects': mergePagesRedirects('', []), 'privacypolicy.html': '<h1>copy</h1>' })), /must be a redirect, not a second copy/);
  // The redirect target is the page itself, never the address it came from.
  for (const rule of rules) { const [from, to] = rule.split(' '); assert(from !== to && to.endsWith('/') && !rules.some(other => other.startsWith(to + ' '))); }
});

test('each game design document gets a JPEG copy of its cover for sharing', async t => {
  const { distRoot } = await fixture(t);
  const directory = resolve(distRoot, 'documents/game-design');
  await mkdir(directory, { recursive: true });
  await sharp({ create: { width: 90, height: 127, channels: 4, background: { r: 200, g: 30, b: 30, alpha: 0.5 } } }).webp().toFile(resolve(directory, 'sample.webp'));
  await writeFile(resolve(directory, 'sample.pdf'), '%PDF-1.4');
  assert.equal(shareCoverPath('/documents/game-design/sample.webp'), '/documents/game-design/sample-share.jpg');
  assert.deepEqual(await writeShareCovers(distRoot), ['sample-share.jpg']);
  const share = await sharp(await readFile(resolve(directory, 'sample-share.jpg'))).metadata();
  assert.deepEqual([share.format, share.width, share.height, share.hasAlpha], ['jpeg', 90, 127, false], 'Same size as the cover, as a JPEG');
  assert.deepEqual((await readdir(directory)).sort(), ['sample-share.jpg', 'sample.pdf', 'sample.webp'], 'The cover and the PDF are left as they are');
});

test('global noindex, wrong canonical, missing preview rules and missing custom 404 fail', () => {
  assert.throws(() => verifyPagesHosting(records({ '_headers': sourceHeaders.replace('/*\n', '/*\n  X-Robots-Tag: noindex\n') })), /global noindex/);
  assert.throws(() => verifyPagesHosting(records({ 'index.html': baseFiles['index.html'].replace('simplyshapedgames.fr', 'simplyshaped.fr') })), /canonical/);
  assert.throws(() => verifyPagesHosting(records({ '_headers': sourceHeaders.replace('https://:version.:project.pages.dev/*', 'https://unrelated.example/*') })), /Missing noindex/);
  assert.throws(() => verifyPagesHosting(records().filter(file => file.path !== '404.html')), /missing 404.html/);
  assert.throws(() => verifyPagesHosting(records().filter(file => file.path !== 'fr/404.html')), /missing fr\/404.html/);
  assert.throws(() => verifyPagesHosting(records({ 'fr/404.html': baseFiles['404.html'] })), /must be in French/, 'An English page must not answer missing French addresses');
  assert.throws(() => verifyPagesHosting(records({ 'fr/404/index.html': baseFiles['fr/404.html'] })), /not a page at \/fr\/404\//);
  assert.throws(() => verifyPagesHosting(records({ '_headers': sourceHeaders.replace('/fr/404\n  X-Robots-Tag: noindex, follow', '/fr/404\n  X-Robots-Tag: all') })), /Missing noindex rule for \/fr\/404/);
});

test('packaging preserves bytes, hidden compatibility file and prior snapshots', async t => {
  const paths = await fixture(t);
  const first = await packagePages(paths);
  const second = await packagePages(paths);
  assert.notEqual(first.directory, second.directory);
  const original = await collectPagesFiles(paths.distRoot);
  const manifest = JSON.parse(await readFile(first.manifest, 'utf8'));
  assert.deepEqual(manifest.files, original.map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 })));
  for (const file of original) assert.deepEqual(await readFile(resolve(first.directory, file.path)), file.data);
  assert((await readdir(first.directory)).includes('.nojekyll'));
  assert(!(await readdir(first.directory)).includes('release-manifest.json'));
  assert(await lstat(second.directory));
});

test('packaging refuses a release destination inside dist', async t => {
  const paths = await fixture(t);
  await assert.rejects(packagePages({ ...paths, outputRoot: resolve(paths.distRoot, 'release') }), /must not be inside/);
});

test('packaging refuses symlinks rather than importing outside files', async t => {
  const paths = await fixture(t);
  const outside = resolve(paths.root, 'outside');
  await mkdir(outside);
  await writeFile(resolve(outside, 'private.txt'), 'must never be uploaded');
  await symlink(outside, resolve(paths.distRoot, 'linked-assets'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(collectPagesFiles(paths.distRoot), /Symbolic link/);
});

test('packaging refuses oversized files instead of silently omitting them', async t => {
  const paths = await fixture(t);
  const file = resolve(paths.distRoot, 'oversized.png');
  await writeFile(file, '');
  await truncate(file, limits.fileBytes + 1);
  await assert.rejects(collectPagesFiles(paths.distRoot), /exceeds 25 MiB/);
});

test('packaging refuses too many dashboard files instead of truncating upload', async t => {
  const paths = await fixture(t);
  const extraCount = limits.files - Object.keys(baseFiles).length + 1;
  await Promise.all(Array.from({ length: extraCount }, (_, i) => writeFile(resolve(paths.distRoot, `extra-${i}.txt`), '')));
  await assert.rejects(collectPagesFiles(paths.distRoot), /exceeds 1,000 files/);
});

test('CI checks and packages only; no GitHub Pages or Cloudflare deployment authority', async () => {
  const workflow = await readFile('.github/workflows/ci.yml', 'utf8');
  assert(workflow.includes('contents: read'));
  for (const command of ['pnpm check', 'pnpm test', 'pnpm build']) assert(workflow.includes(command));
  assert(workflow.includes('actions/upload-artifact@'));
  assert(workflow.includes('include-hidden-files: true'));
  assert(!/deploy-pages|upload-pages-artifact|pages: write|id-token: write|wrangler|CLOUDFLARE_API_TOKEN|inputs\.publish/.test(workflow));
});

test('website hosting disclosure is separate and the original game files remain hash-identical', async () => {
  await verifyPreservedGameSources();
  const page = await readFile('src/pages/privacypolicy.astro', 'utf8');
  assert(page.includes('id="website-privacy-heading"'));
  assert(page.includes('hosted and delivered by Cloudflare'));
  assert(page.includes('does not submit the form to a server'));
  assert(page.includes('id="mobile-game-policy-heading"'));
  assert(page.includes('<Content />'));
  assert(!page.includes('GitHub Pages'));
});

test('the 30 non-game redirects remain exact and merge with only the 24 retained-game case aliases, 4 short links and 3 .html addresses', async () => {
  assert.equal((await verifyRedirects()).size, 30);
  const migrationSource = await readFile('public/_redirects', 'utf8');
  const combined = mergePagesRedirects(migrationSource, await publicGamePosts());
  assert(combined.startsWith(migrationSource), 'Original migration manifest must remain a byte-preserved prefix');
  const rules = combined.split(/\r?\n/).filter(line => line && !line.startsWith('#'));
  assert.equal(rules.length, 61);
  for (const id of keptPostIds) for (const prefix of ['', '/fr']) for (const suffix of ['', '/']) assert(rules.includes(`${prefix}/${id.toLowerCase()}${suffix} ${prefix}/${id}/ 301`));
  assert.equal(rules.filter(line => line.endsWith(' 302')).length, 4);
  assert(rules.filter(line => line.endsWith(' 302')).every(line => line.split(' ')[1] === shortLinks.patreon));
  // The game policy and the advertising file are never sent elsewhere: the only rule that names the policy leads the old .html address to the page itself.
  assert.deepEqual(rules.filter(line => /^\/(?:privacypolicy|app-ads\.txt)/.test(line)), ['/privacypolicy.html /privacypolicy/ 301']);
  assert(!rules.some(line => /^\/(?:fr\/)?(?:privacypolicy|aboutme|tags)\/? /.test(line)), 'No rule may catch a real page address');
  assert.throws(() => mergePagesRedirects('/2020-06-16-ssg-published-slide /unexpected/ 301\n', ['2020-06-16-SSG-Published-Slide.md']), /conflicts/);
});

test('the build removes imported originals no page uses, and never a file still in use', async t => {
  const { distRoot } = await fixture(t);
  await mkdir(resolve(distRoot, '_astro'));
  const assets = {
    'cover.Ab12.webp': 'used as src', 'cover.Cd34.webp': 'used in srcset', 'share.Ef56.jpg': 'used as sharing picture', 'font.Gh78.woff2': 'used by inline style',
    'page.Ij90.css': 'body{background:url(/_astro/pattern.Kl12.png)}', 'pattern.Kl12.png': 'used by the stylesheet', 'page.Mn34.js': 'import"./chunk.Op56.js";', 'chunk.Op56.js': 'export{}',
    'original.Qr78.png': 'imported original that no page uses', 'unused.St90.woff': 'font file no style names',
  };
  await Promise.all(Object.entries(assets).map(([name, content]) => writeFile(resolve(distRoot, '_astro', name), content)));
  await writeFile(resolve(distRoot, 'index.html'), baseFiles['index.html']
    + '<meta property="og:image" content="https://simplyshapedgames.fr/_astro/share.Ef56.jpg"><style>@font-face{src:url(/_astro/font.Gh78.woff2)}</style>'
    + '<link rel="stylesheet" href="/_astro/page.Mn34.css"><link rel="stylesheet" href="/_astro/page.Ij90.css"><script type="module" src="/_astro/page.Mn34.js"></script>'
    + '<img src="/_astro/cover.Ab12.webp" srcset="/_astro/cover.Cd34.webp 640w, /_astro/cover.Ab12.webp 1000w">');
  assert.deepEqual(await missingAssets(distRoot), ['index.html: /_astro/page.Mn34.css'], 'An address with no file behind it is reported');
  await writeFile(resolve(distRoot, '_astro', 'page.Mn34.css'), 'main{display:block}');
  assert.deepEqual(await missingAssets(distRoot), []);
  assert.deepEqual(await unreferencedAssets(distRoot), ['_astro/original.Qr78.png', '_astro/unused.St90.woff']);
  assert.deepEqual(await pruneUnusedAssets(distRoot), ['_astro/original.Qr78.png', '_astro/unused.St90.woff']);
  assert.deepEqual((await readdir(resolve(distRoot, '_astro'))).sort(), [...Object.keys(assets).filter(name => !/^(?:original|unused)\./.test(name)), 'page.Mn34.css'].sort(), 'Everything a page, style or script names is kept');
  assert.deepEqual(await unreferencedAssets(distRoot), []);
  assert.deepEqual(await missingAssets(distRoot), []);
  await rm(resolve(distRoot, '_astro', 'chunk.Op56.js'));
  await rm(resolve(distRoot, '_astro', 'cover.Cd34.webp'));
  assert.deepEqual(await missingAssets(distRoot), ['index.html: /_astro/cover.Cd34.webp'], 'A removed file that a page still names fails the build check');
});
