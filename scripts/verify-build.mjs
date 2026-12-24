import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, relative, dirname, extname } from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { publicProjectIds, gameDesignProjectIds, documentHashes } from './site-contract.mjs';
import { brandIcons, brandIconCopies } from '../src/lib/brand-icons.mjs';
import { verifyPrivacy } from './verify-privacy.mjs';
import { mergePagesRedirects } from './cloudflare-pages.mjs';
import { imageMetadata } from './image-metadata.mjs';
import { gameProjectIds, movedProjectIds, movedPostIds, publicGameProjects, publicGamePosts, homeCatalogueCounts, verifyRedirects, verifyPreservedGameSources } from './site-contract.mjs';
import { assertNoShowcaseMedia, assertGameStoreActions, retainedModLinks } from './game-link-contract.mjs';
import { frenchTypographyProblems } from './french-text-guard.mjs';
import { missingAssets, unreferencedAssets } from './build-output.mjs';

const root = resolve('dist');
const origin = 'https://simplyshapedgames.fr';
const errors = [];
const htmlCache = new Map();
const walk = async directory => (await Promise.all((await readdir(directory, { withFileTypes: true })).map(entry => entry.isDirectory() ? walk(resolve(directory, entry.name)) : resolve(directory, entry.name)))).flat();
const files = await walk(root);
const htmlFiles = files.filter(file => file.endsWith('.html'));
const decode = text => text.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const readHtml = async file => { if (!htmlCache.has(file)) htmlCache.set(file, await readFile(file, 'utf8')); return htmlCache.get(file); };
let checkedLinks = 0;
// A link may point at an address that Cloudflare redirects (a short link or a moved page) instead of a file.
const redirectSources = new Set((await readFile(resolve(root, '_redirects'), 'utf8')).split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#')).map(line => line.split(/\s+/)[0]));
for (const file of htmlFiles) {
  const html = await readHtml(file);
  const path = '/' + relative(root, file).replaceAll('\\','/').replace(/index\.html$/, '');
  const page = new URL(path, origin);
  assertNoShowcaseMedia(html, path);
  if ((html.match(/<h1(?:\s|>)/g) || []).length !== 1) errors.push(`${path}: expected exactly one main heading`);
  if (!html.includes('class="theme-toggle"')) errors.push(`${path}: missing persistent theme control`);
  if (!html.includes('<title>') || !html.includes('name="description"')) errors.push(`${path}: missing page metadata`);
  if (/C:\\Users\\|C:\\Unity\\|TODO|Lorem ipsum/.test(html)) errors.push(`${path}: private source path or unfinished content in output`);
  if (/(?:€\s*500|500\s*€)/i.test(html)) errors.push(`${path}: Games services must not inherit the Sites fixed-price offer`);
  // Cloudflare's Email Address Obfuscation rewrites addresses in the served page body and leaves
  // them unreadable without JavaScript. It skips <head>, scripts and anything between the
  // email_off comments, so every address in the body must sit inside such a block.
  if ((html.match(/<!--email_off-->/g) || []).length !== (html.match(/<!--\/email_off-->/g) || []).length) errors.push(`${path}: unbalanced email_off comments`);
  const obfuscatable = html.replace(/<!--email_off-->[\s\S]*?<!--\/email_off-->/g, '').replace(/<head\b[\s\S]*?<\/head>/i, '').replace(/<(script|noscript|textarea)\b[\s\S]*?<\/\1>/gi, '');
  if (/mailto:/i.test(obfuscatable)) errors.push(`${path}: mailto link outside an email_off block`);
  if (/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.test(obfuscatable.replace(/<[^>]*>/g, ' '))) errors.push(`${path}: e-mail address outside an email_off block`);
  const urls = [...html.matchAll(/\b(?:href|src|action)="([^"]*)"/g)].map(m => m[1]);
  for (const [, srcset] of html.matchAll(/\bsrcset="([^"]*)"/g)) urls.push(...srcset.split(',').map(part => part.trim().split(/\s+/)[0]));
  for (const raw of urls) {
    if (!raw || raw === '#') { errors.push(`${path}: empty link`); continue; }
    const url = new URL(decode(raw), page);
    if (url.origin !== origin) continue;
    const pathname = decodeURIComponent(url.pathname);
    let target = resolve(root, '.' + pathname);
    if (!target.startsWith(root)) { errors.push(`${path}: path outside output`); continue; }
    if (redirectSources.has(pathname)) { checkedLinks++; continue; }
    try {
      if ((await stat(target)).isDirectory()) target = resolve(target, 'index.html');
      await stat(target);
      checkedLinks++;
      if (url.hash && target.endsWith('.html')) {
        const id = decodeURIComponent(url.hash.slice(1));
        if (!(await readHtml(target)).includes(`id="${id}"`)) errors.push(`${path}: missing anchor ${raw}`);
      }
    } catch { errors.push(`${path}: missing local target ${raw}`); }
  }
}

// Every published Markdown record must have a page and be reachable from its category.
const projectSources = (await publicGameProjects()).map(project => project.file);
const home = await readHtml(resolve(root, 'index.html'));
assert.deepEqual(homeCatalogueCounts(home), [12, 4, 3, 5], 'Home must preserve the seven games/mods and list all five GDDs');
assert(home.includes('id="games-mods"') && home.includes('id="services"'), 'Home needs real showcase and services anchors');
assert(home.includes('href="/contact/"'), 'Project enquiry CTA must lead to the real contact page');
assert(home.includes('href="https://simplyshaped.fr/"') && home.includes('href="https://simplyshapedsites.fr/"'), 'Games site must link to its parent and sister activity');
const redirects = await verifyRedirects();
assert.equal(await readFile(resolve(root, '_redirects'), 'utf8'), mergePagesRedirects(await readFile('public/_redirects', 'utf8'), await publicGamePosts()), 'Cloudflare output must preserve all original migrations plus the exact retained-game case aliases and short links');
await verifyPreservedGameSources();
const actualProjectIds = (await readdir(resolve(root, 'projects'), { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
assert.deepEqual(actualProjectIds, [...publicProjectIds].sort(), 'Only the approved games/mods and five design documents belong on this domain');
const indexNowKey = '895587a45b4a41d2a0b4f8e2c126ffcc';
assert.equal((await readFile(resolve(root, `${indexNowKey}.txt`), 'utf8')).trim(), indexNowKey, 'IndexNow ownership key is missing or invalid');
for (const favicon of [brandIcons.svg, brandIcons.png96, brandIcons.ico, brandIcons.apple, brandIcons.manifest]) {
  for (const file of htmlFiles) assert((await readHtml(file)).includes(`href="${favicon}"`), `${file} is missing the content-addressed Games icon ${favicon}`);
}
assert(home.includes('"@type":"Organization"'), 'Home page is missing Organization structured data');
assert(home.includes('"name":"SimplyShapedGames"'), 'Organization structured data is missing the company name');
assert((await readHtml(resolve(root, 'fr/index.html'))).includes('"@type":"Organization"'), 'French home page is missing Organization structured data');
// The sitemap pairs each English page with its French version and lists no redirect-only address.
const sitemap = await readFile(resolve(root, 'sitemap-0.xml'), 'utf8');
assert(/hreflang="fr"[^>]*href="https:\/\/simplyshapedgames\.fr\/fr\/"|href="https:\/\/simplyshapedgames\.fr\/fr\/"[^>]*hreflang="fr"/.test(sitemap), 'Sitemap must list the French home page as an alternate of the English one');
assert(!sitemap.includes('/patreon'), 'The Patreon short link is a redirect and must not be in the sitemap');
assert(!/\/404(?:\.html|\/)/.test(sitemap), 'The 404 pages are error pages and must not be in the sitemap');
assert(home.includes(new URL(brandIcons.png512, origin).href), 'Organization structured data is missing the content-addressed blue company logo');
const brandIconDimensions = new Map([
  ['favicon-96x96.png', [96, 96]],
  ['apple-touch-icon.png', [180, 180]],
  ['web-app-manifest-192x192.png', [192, 192]],
  ['web-app-manifest-512x512.png', [512, 512]],
]);
for (const [name, dimensions] of brandIconDimensions) {
  const data = await readFile(resolve(root, name));
  assert(data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), `${name} is not a PNG`);
  assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], dimensions, `${name} has the wrong dimensions`);
}
assert((await stat(resolve(root, 'favicon.ico'))).size > 0, 'favicon.ico is empty');
const manifest = JSON.parse(await readFile(resolve(root, 'site.webmanifest'), 'utf8'));
assert.equal(manifest.name, 'SimplyShapedGames', 'Web app manifest has the wrong company name');
assert.deepEqual(manifest.icons.map(icon => icon.src), [brandIcons.png192, brandIcons.png512], 'Web app manifest icons must use the content-addressed Games paths');
for (const [source, target] of brandIconCopies) {
  const original = await readFile(resolve(root, source));
  const copy = await readFile(resolve(root, '.' + target));
  if (source.endsWith('.svg') || source.endsWith('.webmanifest')) assert.equal(copy.toString('utf8').replaceAll('\r\n', '\n'), original.toString('utf8').replaceAll('\r\n', '\n'), `${target} differs from its compatible original`);
  else assert(copy.equals(original), `${target} differs from its compatible original`);
}
let projectCount = 0;
let galleryCount = 0;
for (const source of projectSources) {
  const content = await readFile(resolve('src/content/projects', source), 'utf8');
  if (/^published: false$|^status: In development$/m.test(content)) continue;
  const id = source.replace(/\.md$/, '');
  const category = content.match(/^category: (.+)$/m)?.[1].trim();
  const status = content.match(/^status: (.+)$/m)?.[1].trim();
  const target = `/projects/${id}/`;
  const projectHtml = await readHtml(resolve(root, `projects/${id}/index.html`));
  assertGameStoreActions(projectHtml, id);
  assertGameStoreActions(await readHtml(resolve(root, `fr/projects/${id}/index.html`)), id, 'fr');
  if (retainedModLinks[id]) assert(projectHtml.includes(`href="${retainedModLinks[id]}"`), `${id}: missing retained mod-download link`);
  assert(home.includes(`href="${target}"`), `${id} not reachable from all creations`);
  assert((await readHtml(resolve(root, `${category}/index.html`))).includes(`href="${target}"`), `${id} missing from category`);
  assert(projectHtml.includes(status), `${id} missing status`);
  const hero = projectHtml.match(/<img\b[^>]*\bclass="project-banner"[^>]*>/)?.[0];
  assert(hero, `${id} missing landscape project banner`);
  const heroWidth = Number(hero.match(/\bwidth="(\d+)"/)?.[1]);
  const heroHeight = Number(hero.match(/\bheight="(\d+)"/)?.[1]);
  assert(heroWidth > heroHeight && heroHeight > 0, `${id} is using a square or portrait image in its banner slot`);
  assert(heroWidth >= 1000, `${id} is using a low-resolution preview in its banner slot`);
  const socialSrc = projectHtml.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  const socialWidth = Number(projectHtml.match(/<meta property="og:image:width" content="(\d+)"/)?.[1]);
  const socialHeight = Number(projectHtml.match(/<meta property="og:image:height" content="(\d+)"/)?.[1]);
  assert(socialSrc && new URL(socialSrc).origin === origin && socialSrc.endsWith('.jpg'), `${id} needs optimized local share artwork`);
  assert(socialWidth > socialHeight && socialWidth <= 1200, `${id} share artwork must remain landscape without upscaling`);
  assert(Math.abs(socialWidth / socialHeight - heroWidth / heroHeight) < 0.01, `${id} share artwork must preserve the cover proportions`);
  assert(projectHtml.includes('property="og:image:alt"') && projectHtml.includes('name="twitter:image:alt"'), `${id} share artwork needs an accessible description`);
  assert(projectHtml.includes('name="twitter:card" content="summary_large_image"'), `${id} needs a landscape sharing card`);
  const socialFile = resolve(root, '.' + new URL(socialSrc).pathname);
  assert((await stat(socialFile)).size < 1024 * 1024, `${id} optimized share image should stay below 1 MiB`);
  const expectedGallery = (content.match(/^  - image: /gm) || []).length;
  const renderedGallery = (projectHtml.match(/class="gallery-item(?:\s|\")/g) || []).length;
  assert.equal(renderedGallery, expectedGallery, `${id} gallery does not match its source`);
  galleryCount += renderedGallery;
  projectCount++;
}
const journalHtml = await readHtml(resolve(root, 'journal/index.html'));
const searchHtml = await readHtml(resolve(root, 'search/index.html'));
const designHtml = await readHtml(resolve(root, 'game-design/index.html'));
for (const id of gameDesignProjectIds) {
  const href = `href="/projects/${id}/"`;
  for (const html of [home, designHtml, searchHtml]) assert(html.includes(href), `${id}: document must be discoverable`);
  const html = await readHtml(resolve(root, `projects/${id}/index.html`));
  const pdf = `/documents/game-design/${id}.pdf`;
  assert(html.includes(`href="${pdf}" download`), `${id}: missing original PDF download`);
  assert(html.includes(`href="${pdf}" target="_blank"`), `${id}: missing PDF reader link`);
  assert(html.includes('not a released game'), `${id}: concept status must be explicit`);
  // The same document in French: French wording, and the file size written the French way ("5,5 Mo").
  const frenchDocument = await readHtml(resolve(root, `fr/projects/${id}/index.html`));
  const frenchSize = (await readFile(`src/content/projects-fr/${id}.md`, 'utf8')).match(/^  size: (\d+(?:,\d+)?) Mo$/m)?.[1];
  assert(frenchSize, `${id}: the French file must give the size in Mo with a decimal comma`);
  assert.equal(frenchSize.replace(',', '.'), (await readFile(`src/content/projects/${id}.md`, 'utf8')).match(/^  size: (\d+(?:\.\d+)?) MB$/m)?.[1], `${id}: the French and English sizes differ`);
  assert(frenchDocument.includes(`${frenchSize}\u00a0Mo`) && !/\d\s*MB\b/.test(frenchDocument.replace(/<script\b[\s\S]*?<\/script>/g, '')), `${id}: the French page must show ${frenchSize} Mo, not megabytes in English`);
  assert(frenchDocument.includes('pas un jeu publié'), `${id}: the French page must say it is a document, not a released game`);
  const bytes = await readFile(resolve(root, '.' + pdf));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), documentHashes.get(id), `${id}: PDF differs from the supplied original`);
  assert(bytes.length < 25 * 1024 * 1024, `${id}: PDF exceeds hosting file limit`);
  assert((await stat(resolve(root, `documents/game-design/${id}.webp`))).size < 500000, `${id}: preview should stay lightweight`);
}
for (const id of movedProjectIds) {
  for (const html of [home, searchHtml]) assert(!html.includes(`href="/projects/${id}/"`), `Non-game project ${id} still appears as local Games content`);
  assert(redirects.has(`/projects/${id}/`), `Moved project ${id} needs an explicit redirect`);
}
for (const id of movedPostIds) {
  for (const html of [journalHtml, searchHtml]) assert(!html.includes(`href="/${id}/"`), `Non-game journal entry ${id} still appears locally`);
  for (const slug of [id, id.toLowerCase()]) {
    await assert.rejects(stat(resolve(root, slug, 'index.html')), { code: 'ENOENT' }, `Moved journal entry ${slug} must not retain competing local content`);
    assert(redirects.has(`/${slug}/`), `Moved journal entry ${slug} needs a redirect`);
  }
}
for (const category of ['websites', 'design', 'graphic-design']) await assert.rejects(stat(resolve(root, category, 'index.html')), { code: 'ENOENT' }, `${category} belongs on the parent portfolio`);
const contactHtml = await readHtml(resolve(root, 'contact/index.html'));
const aboutHtml = await readHtml(resolve(root, 'aboutme/index.html'));
assert(aboutHtml.includes('/portraits/storm-eckhart-smiling-2026-640.webp'), 'About must display the approved real portrait');
assert(aboutHtml.includes('/portraits/storm-eckhart-smiling-2026-320.webp 320w'), 'About must offer the responsive portrait');
assert(aboutHtml.includes('alt="Storm Eckhart smiling outdoors, March 2026"'), 'The portrait needs descriptive alternative text');
assert((await readHtml(resolve(root, 'fr/aboutme/index.html'))).includes('alt="Storm Eckhart souriant en extérieur, mars 2026"'), 'The French About page needs its portrait described in French');
assert(/<div lang="en">/.test(await readHtml(resolve(root, 'fr/privacypolicy/index.html'))), 'The English game policy on the French privacy page must be marked lang="en"');
assert(contactHtml.includes('data-project-brief'), 'Contact must include the project brief workflow');
assert(/href="mailto:[^"\s]+@[^"\s]+"/.test(contactHtml), 'Contact needs a working direct email alternative');
for (const field of ['project-type', 'project-scope', 'project-platforms', 'project-timing', 'project-budget']) assert(contactHtml.includes(`id="${field}"`), `Project brief is missing ${field}`);
// French law (LCEN, article 6 III) requires the publisher and the host to be named.
for (const [page, link, linkedFrom] of [['legal/index.html', 'href="/legal/"', 'index.html'], ['fr/legal/index.html', 'href="/fr/legal/"', 'fr/index.html']]) {
  const legalHtml = await readHtml(resolve(root, page));
  for (const detail of ['ECKHART Storm', '890 991 789 00037', 'Challex 01630', 'Cloudflare, Inc.', 'mailto:stormeckhart@simplyshapedgames.fr']) assert(legalHtml.includes(detail), `${page}: legal notice is missing ${detail}`);
  assert((await readHtml(resolve(root, linkedFrom))).includes(link), `${linkedFrom}: the footer must link to the legal notice`);
}
for (const name of ['app-ads.txt', 'CNAME']) assert.deepEqual(await readFile(resolve(root, name)), await readFile(name), `${name} changed in output`);
for (const page of ['aboutme', 'privacypolicy', 'tags']) assert.deepEqual(await readFile(resolve(root, `${page}.html`)), await readFile(resolve(root, `${page}/index.html`)), `${page}.html compatibility alias differs`);
const posts = await publicGamePosts();
const feed = await readFile(resolve(root, 'feed.xml'), 'utf8');
assertNoShowcaseMedia(feed, 'feed.xml');
assert.equal((feed.match(/<item>/g) || []).length, posts.length, 'RSS should contain every post');
for (const post of posts) {
  const id = post.replace(/\.md$/, '');
  for (const slug of new Set([id, id.toLowerCase()])) await stat(resolve(root, slug, 'index.html'));
  assert(feed.includes(`/${id}/`), `${id} missing from RSS`);
  assert(journalHtml.includes(`href="/${id}/"`), `${id} missing from the game journal`);
  // A square share image must not ask for the wide card, which would crop it.
  const postHtml = await readHtml(resolve(root, id, 'index.html'));
  const [shareWidth, shareHeight] = ['width', 'height'].map(side => Number(postHtml.match(new RegExp(`<meta property="og:image:${side}" content="(\\d+)"`))?.[1]));
  assert(shareWidth > 0 && shareHeight > 0, `${id} share image needs its width and height`);
  assert(postHtml.includes(`name="twitter:card" content="${shareWidth > shareHeight ? 'summary_large_image' : 'summary'}"`), `${id} sharing card does not fit its image`);
}
assert.equal((searchHtml.match(/class="search-result"/g) || []).length, publicProjectIds.length + posts.length, 'Search must contain exactly the full creations catalogue and retained journal');
assert((await readHtml(resolve(root,'privacypolicy/index.html'))).includes('request-user-data-deletion'), 'Data deletion section is missing');
assert((await readFile(resolve(root, 'robots.txt'), 'utf8')).includes('sitemap-index.xml'));
await stat(resolve(root, 'sitemap-index.xml'));
await stat(resolve(root, '.nojekyll'));
// One 404 page per language. Cloudflare Pages serves the nearest 404.html up the folder tree,
// so a missing address under /fr/ gets the French page and every other one the English page.
for (const [file, code, heading, home] of [['404.html', 'en', 'A missing piece', 'href="/"'], ['fr/404.html', 'fr', 'Une pièce manquante', 'href="/fr/"']]) {
  const notFound = await readHtml(resolve(root, file));
  assert(notFound.includes(`<html lang="${code}"`), `${file}: must be written in its own language (${code})`);
  const mainHeading = (notFound.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '').replace(/<[^>]+>/g, '').trim();
  assert.equal(mainHeading, `${heading}.`, `${file}: the 404 message is missing`);
  assert(notFound.includes(`<link rel="canonical" href="${origin}/${file}"`), `${file}: must name itself as its canonical address`);
  assert(notFound.includes(`class="button-link" ${home}`) || notFound.includes(`${home} class="button-link"`), `${file}: the main button must lead to the home page in the same language`);
}
assert(!/Explorer en français|Cette page/.test(await readHtml(resolve(root, '404.html'))), 'The English 404 page must not carry French text any more');
await assert.rejects(stat(resolve(root, 'fr/404/index.html')), { code: 'ENOENT' }, 'The French 404 must be the file fr/404.html, not a page at /fr/404/');
for (const file of files.filter(file => extname(file) === '.css')) {
  for (const [,raw] of (await readFile(file, 'utf8')).matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    if (/^(data:|https?:)/.test(raw)) continue;
    const assetPath = raw.split(/[?#]/)[0];
    if (!assetPath) continue;
    const target = assetPath.startsWith('/') ? resolve(root, '.' + assetPath) : resolve(dirname(file), assetPath);
    try { await stat(target); } catch { errors.push(`Missing stylesheet asset ${raw}`); }
  }
}
// Public images must not carry authoring or provenance metadata (EXIF, XMP, IPTC, C2PA).
for (const file of files.filter(file => /\.(?:png|jpe?g|webp)$/i.test(file))) {
  const found = imageMetadata(await readFile(file));
  if (found.length) errors.push(`${relative(root, file).replaceAll('\\', '/')}: embedded metadata must be stripped (${found.join(', ')})`);
}
// Site text never uses a long dash (en dash, em dash and their relatives), in either language.
// Third-party licence files (.txt) are left out: their wording is not ours to change.
const longDash = /[\u2012-\u2015]|&(?:ndash|mdash|horbar|#821[1-3]|#x201[2-5]);/i;
for (const file of files.filter(file => /\.(?:html|xml|webmanifest)$/i.test(file))) {
  const line = (await readFile(file, 'utf8')).split(/\r?\n/).find(text => longDash.test(text));
  if (line) errors.push(`${relative(root, file).replaceAll('\\', '/')}: long dash in site text near "${line.slice(Math.max(0, line.search(longDash) - 40), line.search(longDash) + 20).trim()}"`);
}
// Every page names its English and French versions, and the two versions point at each other.
const canonicalOf = html => decode(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? '');
const alternateOf = (html, code) => decode(html.match(new RegExp(`<link rel="alternate" hreflang="${code}" href="([^"]+)"`))?.[1] ?? '');
const pageFile = href => resolve(root, '.' + decodeURIComponent(new URL(href).pathname), 'index.html');
let languagePairs = 0;
for (const file of htmlFiles) {
  const path = '/' + relative(root, file).replaceAll('\\', '/').replace(/index\.html$/, '');
  // The two 404 pages are error pages, not a language pair: their language links lead to the two home pages.
  if (path === '/404.html' || path === '/fr/404.html') continue;
  const html = await readHtml(file);
  const canonical = canonicalOf(html);
  const [english, french, fallback] = ['en', 'fr', 'x-default'].map(code => alternateOf(html, code));
  if (!canonical || !english || !french || !fallback) { errors.push(`${path}: missing canonical or hreflang links`); continue; }
  const isFrench = new URL(canonical).pathname.startsWith('/fr/');
  if ((html.match(/<html lang="([^"]+)"/)?.[1]) !== (isFrench ? 'fr' : 'en')) errors.push(`${path}: the lang attribute does not match its address`);
  if ((isFrench ? french : english) !== canonical) errors.push(`${path}: its own hreflang link must equal its canonical address`);
  if (fallback !== english) errors.push(`${path}: x-default must be the English version`);
  const twin = isFrench ? english : french;
  let twinHtml;
  try { twinHtml = await readHtml(pageFile(twin)); } catch { errors.push(`${path}: no ${isFrench ? 'English' : 'French'} version at ${twin}`); continue; }
  if (canonicalOf(twinHtml) !== twin) errors.push(`${path}: ${twin} is not the canonical address of the other language version`);
  if (alternateOf(twinHtml, isFrench ? 'fr' : 'en') !== canonical) errors.push(`${path}: ${twin} does not link back with hreflang`);
  languagePairs++;
}
// French pages follow French typography: a typographic apostrophe, and a no-break space before ; : ! ?
// (text marked lang="en", code samples, scripts and styles are left alone).
for (const file of htmlFiles) {
  const path = relative(root, file).replaceAll('\\', '/');
  if (!path.startsWith('fr/')) continue;
  for (const problem of frenchTypographyProblems(await readHtml(file))) errors.push(`${path}: ${problem}`);
}
errors.push(...(await missingAssets(root)).map(issue => `Missing built file: ${issue}`));
errors.push(...(await unreferencedAssets(root)).map(path => `Unused file left in the output: ${path}`));
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
await verifyPrivacy();
await import('./verify-square-previews.mjs');
console.log(`Verified ${projectCount} game/mod pages, ${gameDesignProjectIds.length} GDD pages and original PDFs, ${galleryCount} gallery images, ${posts.length} original posts, ${htmlFiles.length} HTML files and ${checkedLinks} local links/assets.`);
console.log(`${languagePairs} pages have a matching version in the other language; no long dash in the built text.`);
console.log('Legacy URLs, RSS, privacy section, CNAME and app-ads.txt passed. External service availability and browser rendering are not covered by this static check.');
