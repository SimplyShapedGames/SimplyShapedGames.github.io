import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { readQrText, qrModules } from './qr-reader.mjs';
import { shortLinks, shortLinkUrl } from '../src/lib/short-links.mjs';
import { createShortLinkRedirects, versionedFolders } from './cloudflare-pages.mjs';
import { gameDesignProjectIds, gameProjectIds } from './site-contract.mjs';

const source = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const walk = async directory => (await Promise.all((await readdir(new URL('../' + directory, import.meta.url), { withFileTypes: true })).map(entry => entry.isDirectory() ? walk(`${directory}/${entry.name}`) : `${directory}/${entry.name}`))).flat();
const run = (code, context = {}) => { const exports = {}; runInNewContext(ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText, { exports, ...context }); return exports; };

test('every text a French page asks for has its French version, and no French text is left unused', async () => {
  const { fr } = run(await source('src/lib/fr.ts'));
  const files = (await walk('src')).filter(file => /\.(?:astro|ts)$/.test(file) && file !== 'src/lib/fr.ts');
  const asked = new Map();
  for (const file of files) {
    const text = await source(file);
    // t('…') and makeT(lang)('…') with the text written in place.
    for (const [, quote, body] of text.matchAll(/(?<![\w.])(?:t|makeT\([^()]*\))\(\s*(['"])((?:\\.|(?!\1)[^\\\n])*)\1\s*\)/g)) asked.set(runInNewContext(quote + body + quote), file);
  }
  assert(asked.size > 150, `Expected to find the texts of the site, found ${asked.size}`);
  // Texts chosen while the page is built: the status of a published creation, its kind, its category.
  const statuses = new Set();
  for (const id of [...gameProjectIds, ...gameDesignProjectIds]) statuses.add((await source(`src/content/projects/${id}.md`)).match(/^status: (.+)$/m)[1].trim());
  const catalogue = await source('src/lib/catalogue.ts');
  const kinds = [...catalogue.slice(catalogue.indexOf('export const gameKind'), catalogue.indexOf('// Explicit public catalogue')).matchAll(/'([A-Z][^']+ game)'/g)].map(match => match[1]);
  assert.deepEqual(kinds.sort(), ['Android and browser game', 'Android game', 'Browser game']);
  for (const text of [...statuses, ...kinds, 'Game', 'Mod', 'Game Design Document']) asked.set(text, 'chosen at build time');
  const missing = [...asked].filter(([text]) => !(text in fr)).map(([text, file]) => `${file}: ${text}`);
  assert.deepEqual(missing, [], 'Add the French text to src/lib/fr.ts');
  assert.deepEqual(Object.keys(fr).filter(text => !asked.has(text)), [], 'Remove French texts no page asks for');
  // A missing text never falls back to English: the page stops the build and names the text.
  const i18n = await source('src/lib/i18n.ts');
  const { translate } = run(i18n.replace(/^import .*$/gm, ''), { fr: { Hello: "Bonjour l'ami" }, frenchText: text => text.replace("'", '\u2019') });
  assert.equal(translate('en', 'Anything'), 'Anything');
  assert.equal(translate('fr', 'Hello'), 'Bonjour l\u2019ami');
  assert.throws(() => translate('fr', 'Not translated yet'), /No French text in src\/lib\/fr\.ts for: Not translated yet/);
  assert(!/missingTranslations|otherPath/.test(i18n), 'The unused helpers are gone');
});

test('the support page QR code holds the short link the page prints', async () => {
  const svg = await source('public/support/patreon-qr.svg');
  const address = shortLinkUrl('patreon');
  assert.equal(address, 'https://simplyshapedgames.fr/patreon/');
  assert.equal(readQrText(svg), address, 'The QR code must lead to the short link, so repointing the link moves the code with it');
  // The short link itself exists as a redirect rule to the Patreon page.
  assert(createShortLinkRedirects().includes(`\n/patreon/ ${shortLinks.patreon} 302\n`));
  // Same look as before: black on white, a two-module white border, 8 pixels a module.
  const { modules, border, size } = qrModules(svg);
  assert.deepEqual([modules.length, border, size], [29, 2, 33]);
  assert(svg.includes('width="264" height="264" viewBox="0 0 264 264"') && svg.includes('fill="#fff"') && svg.includes('stroke="#000"') && svg.includes('transform="scale(8)"'));
  const page = await source('src/pages/support.astro');
  assert(page.includes("const printedAddress = shortLinkUrl('patreon').replace(/^https:\\/\\//, '').replace(/\\/$/, '');"));
  assert(page.includes('<a class="qr-fallback" href={patreon}>{printedAddress}</a>') && page.includes("const patreon = '/patreon/';"));
  assert(!/patreon\.com/.test(page), 'The page names the short link only; its target lives in src/lib/short-links.mjs');
  // The reader refuses what it cannot read instead of guessing.
  assert.throws(() => readQrText('<svg></svg>'), /Not a QR code file/);
});

test('share pictures: a large card only for wide pictures, documents and posts share their own picture', async () => {
  const sharing = await source('src/lib/sharing.ts');
  const rules = run(sharing.match(/export const sharesWide[^\n]+\r?\nexport const sharingCard[^\n]+/)[0]);
  for (const [width, height] of [[1200, 630], [1200, 675], [1200, 586], [1024, 500], [900, 637]]) assert.equal(rules.sharingCard({ width, height }), 'summary_large_image', `${width}x${height}`);
  for (const [width, height] of [[512, 512], [900, 1273], [900, 696], [1254, 1254]]) assert.equal(rules.sharingCard({ width, height }), 'summary', `${width}x${height}`);
  assert.equal(rules.sharingCard({}), 'summary');
  assert.equal(rules.sharingCard(undefined), 'summary');
  const layout = await source('src/layouts/SiteLayout.astro');
  assert(layout.includes('content={sharingCard({ width: shareImageWidth, height: shareImageHeight })}'), 'The layout picks the card from the real size of the picture');
  assert(layout.includes("if (Astro.props.image && !imageAlt) throw new Error("), 'A page that passes a share picture must describe it');
  assert(layout.includes("const shareImageAlt = image === brandIcons.png512 ? t('SimplyShapedGames logo') : imageAlt;"), 'The logo is described as the logo, never as artwork');
  const project = await source('src/pages/projects/[id].astro');
  assert(project.includes('image={doc ? documentSharingPath(doc.preview) : socialImage?.src} imageAlt={doc ? documentCoverAlt(lang, data.title) : coverAlt}'), 'A document is shared with its cover and described as a cover');
  const post = await source('src/pages/[...legacy].astro');
  assert(post.includes('const shared = await sharingImage(image, journalArtwork(post.data, 1));'), 'A post is shared with its own artwork, not the logo or a heavy original');
  assert(post.includes('image={shared?.src} imageAlt={shared ? postArtworkAlt(lang, post.data.title) : undefined}'));
  assert(!post.includes("post.data['share-img']"), 'The old 1.2 MB PNG addresses are no longer used as share pictures');
});

test('files cached for a year are always addressed with a version', async () => {
  const pattern = new RegExp(`["'(\\s,](/(?:${versionedFolders.join('|')})/[^"'\\s)<>]+)`, 'g');
  let found = 0;
  for (const file of (await walk('src')).filter(file => /\.(?:astro|ts|mjs|css)$/.test(file))) {
    for (const [, address] of (await source(file)).matchAll(pattern)) {
      if (address.startsWith('/brand/icons/')) continue; // content-addressed: the hash is in the name
      found++;
      assert.match(address, /\?v=\d{8}$|\?v=\d+$/, `${file}: ${address} needs ?v=<date of the file>, or a changed file would stay cached for a year`);
    }
  }
  assert(found >= 20, `Expected the font, decoration and brand addresses, found ${found}`);
  // The heading font is fetched early at exactly the address the stylesheet uses, so it is downloaded once.
  const chewy = (await source('src/styles/playroom.css')).match(/url\('(\/fonts\/chewy\/Chewy-Regular\.woff2\?v=\d+)'\)/)[1];
  assert((await source('src/layouts/SiteLayout.astro')).includes(`<link rel="preload" href="${chewy}" as="font" type="font/woff2" crossorigin />`));
  // The hero picture: every copy carries a version, and a phone never asks for the 3200 pixel original.
  const world = await source('src/components/PlayroomWorld.astro');
  assert.equal((world.match(/sizes="\(max-width: 760px\) max\(100vw, 500px\), 100vw"/g) || []).length, 2);
});

test('fonts: headings use Chewy alone, and the brush font keeps French letters', async () => {
  for (const file of (await walk('src')).filter(file => /\.(?:astro|ts|css)$/.test(file))) assert(!/fredoka/i.test(await source(file)), `${file}: Fredoka was removed (it was never loaded: Chewy has every letter the headings use)`);
  for (const file of ['package.json', 'pnpm-lock.yaml']) assert(!/fredoka/i.test(await source(file)), `${file}: the Fredoka package is gone`);
  assert((await source('src/styles/playroom.css')).includes("--display: 'Chewy', sans-serif;"));
  const note = await source('public/fonts/brush/SOURCE.txt');
  for (const letter of 'àâäæçéèêëîïôöùûüÿœ«»’…€') assert(note.includes(letter), `The brush font note lists ${letter}`);
  const brush = await readFile(new URL('../public/fonts/brush/CaveatBrush-Regular.woff2', import.meta.url));
  assert.equal(brush.toString('latin1', 0, 4), 'wOF2');
  assert(brush.length < 50_000, `The brush font serves one line of the home page and must stay small (${brush.length} bytes)`);
});

test('small screens: tags wrap as whole words, service labels fit, the decorative shape leaves room for the text', async () => {
  const pages = await source('src/styles/pages.css');
  assert(pages.includes('.post-tags{display:flex;flex-wrap:wrap;gap:.35rem 1rem;font-size:.875rem;margin-top:2rem}.post-tags a{display:inline-flex;align-items:center;min-height:24px;white-space:nowrap}'));
  assert(pages.includes('@media(max-width:420px){.project-row .geometric-ribbon{display:none}}'));
  const playroom = await source('src/styles/playroom.css');
  assert(playroom.includes('@media(max-width:760px){body.playroom-shell .site-header{padding-inline:clamp(14px,calc(50% - 178px),22px)}}'), 'The header stays on one line in a narrow window with a scrollbar');
  assert(playroom.includes('@media(max-width:340px){body.playroom-shell .site-header{padding-inline:clamp(4px,calc(50% - 150px),10px);gap:4px}}'));
  const home = await source('src/styles/playroom-home.css');
  assert(home.includes('@media(max-width:365px){.playroom-service{gap:14px}.playroom-service>span{font-size:1.3rem}}'), 'The longest French label stays in one piece on a 320 pixel phone');
  assert.equal((home.match(/\.playroom-service>span\{font:/g) || []).length, 1, 'The service label is set once');
  assert(!home.includes('.playroom-service>svg:first-child'), 'The icon is a span now: no rule for an svg that is not there');
  const post = await source('src/pages/[...legacy].astro');
  assert(post.includes('<div class="post-tags" role="group" aria-label={t(\'Post tags\')}>'), 'A label on a plain div is ignored: the group role makes it heard');
  assert((await source('src/styles/catalogue-content.css')).includes('.gallery-item.gallery-native img{aspect-ratio:1280/674}'));
});

test('wording and links: search button, privacy title, PDF language, sister site by language', async () => {
  assert((await source('src/pages/search.astro')).includes("{lang === 'fr' ? 'Rechercher' : 'Search'}"));
  const privacy = await source('src/pages/privacypolicy.astro');
  assert(privacy.includes("title={t('Privacy policy')}") && !privacy.includes("'Privacy Policy'"), 'Title and heading use the same case');
  for (const file of ['src/content/projects-fr/slide.md', '_posts-fr/2020-06-16-SSG-Published-Slide.md']) assert((await source(file)).includes('niveaux qui pivotent'), `${file}: one wording for the rotating levels`);
  const project = await source('src/pages/projects/[id].astro');
  assert(project.includes("const pdfLanguage = chosen?.language === 'French' ? 'fr' : 'en';"));
  assert.equal((project.match(/hreflang=\{pdfLanguage\}/g) || []).length, 3, 'The cover link, Read PDF and Download PDF all name the language of the PDF');
  assert(project.includes("download hreflang={pdfLanguage}>{t('Download PDF')}</a>"), 'A download does not carry the arrow of a link that opens elsewhere');
  const { sitesUrl } = run((await source('src/lib/i18n.ts')).match(/export const sitesUrl[^\n]+/)[0]);
  assert.equal(sitesUrl('en'), 'https://simplyshapedsites.fr/en');
  assert.equal(sitesUrl('fr'), 'https://simplyshapedsites.fr/');
  for (const file of ['src/layouts/SiteLayout.astro', 'src/pages/aboutme.astro', 'src/pages/contact.astro']) {
    const text = await source(file);
    assert(text.includes('href={sitesUrl(lang)}') && !text.includes('https://simplyshapedsites.fr'), `${file}: the sister site link follows the language of the page`);
  }
});
