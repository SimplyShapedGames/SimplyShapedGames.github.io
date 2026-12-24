import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
const source = async path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const css = await source('src/styles/services-interactions.css');

test('approved Playroom home uses native plain copy and preserves original project artwork', async () => {
  const home = await source('src/pages/index.astro');
  assert.match(home, /<h1 id="hero-title"><b class="playroom-word-games">\{t\('Games'\)\}<\/b> \{t\('and'\)\} <em class="playroom-hero-word">\{t\('mods'\)\}<\/em><span>\{t\('by Storm Eckhart\.'\)\}<\/span><\/h1>/);
  assert(home.includes("t('I make games, mods')"), 'Only one of the three mods is for Minecraft');
  assert(home.includes("t('and game design documents.')"));
  assert(home.includes("{t('Browse projects')} <Arrow />"));
  assert.doesNotMatch(home, /Small shapes|Big possibilities|extraordinary worlds|napkin sketch|ideas brought to life/i);
  assert.match(home, /<PlayroomWorld \/>/, 'The hero shows the shared world of creations');
  const world = await readFile(new URL('../src/components/PlayroomWorld.astro', import.meta.url), 'utf8');
  assert.match(world, /<img[^>]+class="playroom-world-poster[^"]*"[^>]+src="\/decor\/playroom\/world-hero\.webp\?v=20261223"[^>]+alt=""[^>]+fetchpriority="high"/);
  for (const scene of ['world-hero', 'world-hero-night']) assert(world.includes(`srcset="/decor/playroom/${scene}-800.webp 800w, /decor/playroom/${scene}-1600.webp 1600w, /decor/playroom/${scene}.webp?v=20261223 3200w"`), `${scene} offers smaller copies to small screens`);
  assert.match(home, /<Image src=\{art\}/, 'Project artwork remains separate from the decorative workshop illustration');
  assert(home.includes('const featuredIds = [\'pieceperfect\', \'copycat-expansion\']'));
  assert(home.includes('const art = projectArtwork(project.data, 1)'));
  assert(home.includes('href={lp(`/projects/${project.id}/`)}'));
  assert.doesNotMatch(home, /ssg-concepts|plain-copy\.png|01-the-playroom\.png/, 'Do not ship the flattened concept board as the website');
  const artSource = await source('src/lib/art.ts');
  assert(artSource.includes("pieceperfectIcon from '../../assets/img/Sprite_GameLogo2.png'"));
  assert(artSource.includes("copycat from '../assets/projects/copycat-expansion.png'"));
  assert.match(await source('src/content/projects/pieceperfect.md'), /^icon: pieceperfectIcon$/m);
  assert.match(await source('src/content/projects/copycat-expansion.md'), /^icon: copycat$/m);
  for (const [path, hash] of [
    ['assets/img/Sprite_GameLogo2.png', '06604e134780b2548af02d0ad6d11f9fd9e968157430938470c27dcd96ad4fc7'],
    ['src/assets/projects/copycat-expansion.png', 'ce38026323e46f5630b287750d7c2ddc5fc3b5cbbcae6e5d86462961f93a3984'],
  ]) assert.equal(createHash('sha256').update(await readFile(new URL('../' + path, import.meta.url))).digest('hex'), hash, `${path} retains original project art`);
  const banner = await readFile(new URL('../assets/img/Sprite_GameFeature2.png', import.meta.url));
  assert.equal(createHash('sha256').update(banner).digest('hex'), '5451941bf5515f0ca08ca47508e972918358967078726b19aea87659510b8242');
  const metadata = await sharp(banner).metadata();
  assert.deepEqual([metadata.width, metadata.height], [1750, 899]);
  const original = await readFile(new URL('../assets/img/SSGLogo.png', import.meta.url));
  assert.equal(createHash('sha256').update(original).digest('hex'), 'd7b733999e08df5c38ea34862d9bcbf317364cc63ad684d1f9ad4bec5b3e682b', 'Historical logo source remains intact (same pixels; only the embedded provenance metadata was removed)');
});

test('About reuses the exact approved Sites portrait with responsive native proportions', async () => {
  const portrait = await source('src/components/StormPortrait.astro');
  const about = await source('src/pages/aboutme.astro');
  assert(about.includes('<StormPortrait accent="var(--primary)" />'));
  assert(about.includes("<h2>{t('It started')}<br /> {t('with games.')}</h2>"), 'Keep a word separator when the mobile layout hides the line break');
  assert(about.includes('.story-layout > * { min-width: 0; }'), 'Portrait and prose must shrink below their intrinsic width');
  assert.match(about, /@media \(max-width: 900px\)\s*\{\s*\.story-layout \{ grid-template-columns: minmax\(0, 1fr\); \}/, 'The phone story grid must not use its contents as an automatic minimum width');
  assert(portrait.includes("alt={t('Storm Eckhart smiling outdoors, March 2026')}"));
  assert(portrait.includes('width="640"') && portrait.includes('height="640"'));
  assert(portrait.includes('width: 100%; height: auto; aspect-ratio: 1'));
  for (const [size, expected] of [[320, '4fe4609f3033ecae83c06be4abbf850633b7deb9391efe990b1e12600ef26f3d'], [640, '9e64fdfded927bcd7d6b33d124358350fab27e91bdf44b21e60f953aa82d785f']]) {
    const file = `public/portraits/storm-eckhart-smiling-2026-${size}.webp`;
    const bytes = await readFile(file);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, 'Reuse the approved real portrait without retouching');
    const metadata = await sharp(bytes).metadata();
    assert.equal(metadata.width, size);
    assert.equal(metadata.height, size);
    assert(!metadata.exif && !metadata.xmp && !metadata.iptc, 'Do not publish private portrait metadata');
    assert(portrait.includes(`/portraits/storm-eckhart-smiling-2026-${size}.webp ${size}w`));
  }
});
test('legacy Games interaction foundation retains its original blue pair', () => {
  assert.match(css, /--primary: #3c82f6;/);
  assert.match(css, /--companion: #3068c5;/);
  assert.match(css, /--underlay: var\(--companion\)/);
  assert.doesNotMatch(css, /#ff615b|#ff7772|#cc4e4a/i);
});

test('small action text and link states retain AA contrast without changing the brand blue', () => {
  const luminance = hex => hex.replace('#', '').match(/../g).map(channel => parseInt(channel, 16) / 255).map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
  const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
  assert.match(css, /--on-action: #111;/);
  assert.match(css, /:root\[data-theme=dark\]\s*\{[\s\S]*?--action: var\(--companion\);\s*--on-action: #fff;\s*--underlay: #244e94;/, 'All night filled actions use white on the accessible secondary blue');
  assert.match(css, /--link-ink: var\(--companion\);/);
  assert.match(css, /--link-ink: #80b0ff;/);
  for (const [foreground, background] of [['#111111', '#3c82f6'], ['#ffffff', '#3068c5'], ['#3068c5', '#ffffff'], ['#80b0ff', '#202020'], ['#80b0ff', '#292929']]) assert(contrast(foreground, background) >= 4.5, `${foreground} on ${background}`);
  assert.match(css, /:is\(\.service-button, \.button-link:not\(\.secondary\), \.main-nav \.nav-contact\):is\(:hover, :focus-visible\)\s*\{\s*background: var\(--action\);\s*color: var\(--on-action\);/, 'Hover and keyboard focus retain the theme-specific fill and white night ink');
  assert.match(css, /width: 44px; height: 44px/);
});

test('active Playroom paper, links and filled actions retain AA text contrast in both themes', async () => {
  const playroom = await source('src/styles/playroom.css');
  const layout = await source('src/layouts/SiteLayout.astro');
  assert(layout.indexOf("import '../styles/playroom.css'") > layout.indexOf("import '../styles/services-interactions.css'"), 'The approved design must override the legacy theme');
  assert(layout.includes("'playroom-shell'"));
  const luminance = hex => hex.replace('#', '').match(/../g).map(channel => parseInt(channel, 16) / 255).map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4).reduce((sum, channel, index) => sum + channel * [.2126, .7152, .0722][index], 0);
  const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05);
  const light = playroom.slice(playroom.indexOf(':root {'), playroom.indexOf(':root[data-theme=dark]'));
  const dark = playroom.slice(playroom.indexOf(':root[data-theme=dark]'), playroom.indexOf('html {'));
  const color = (block, name) => {
    const match = block.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`, 'i'));
    assert(match, `The active theme declares ${name}`);
    return match[1];
  };
  for (const [theme, block] of [['light', light], ['dark', dark]]) {
    for (const foreground of ['ink', 'muted', 'link-ink']) {
      for (const background of ['paper', 'surface']) assert(contrast(color(block, foreground), color(block, background)) >= 4.5, `${theme} ${foreground} on ${background}`);
    }
    assert(contrast(color(block, 'on-action'), color(block, 'action')) >= 4.5, `${theme} action text`);
    for (const background of ['paper', 'surface']) assert(contrast(color(block, 'field-line'), color(block, background)) >= 3, `${theme} form field border on ${background}`);
  }
});

test('service evidence and catalogue descriptions come from real released projects', async () => {
  const home = await source('src/pages/index.astro');
  const catalogue = await source('src/components/Catalogue.astro');
  assert.match(home, /featuredIds = \['pieceperfect', 'copycat-expansion'\]/);
  assert.match(home, /href: lp\('\/games\/'\)/);
  assert.match(home, /href: lp\('\/mods\/'\)/);
  assert.match(home, /href: lp\('\/game-design\/'\)/);
  assert.match(home, /remaining.filter\(project => project.data.category === 'games'\).length/, 'Filter counts describe the rows of the list, not the whole catalogue');
  assert.match(home, /remaining.filter\(project => project.data.category === 'mods'\).length/);
  assert.match(home, /remaining.filter\(project => project.data.category === 'game-design'\).length/);
  assert(home.includes('`Browse the ${remaining.length} other projects`') && home.includes('`Voir les ${remaining.length} autres projets`'), 'The heading of the list gives the number of rows it opens');
  assert(home.includes("querySelectorAll<HTMLElement>('.playroom-project-list [data-work-item]')"), 'Filters act on the rows they count');
  assert(home.includes('Game design documents are original concepts, not released games.'));
  assert(home.includes("lp('/projects/shapedash/')") && home.includes("lp('/projects/slide/')"));
  assert(home.includes('data-work-filter={filter.id}') && home.includes('data-work-item={project.data.category}'));
  assert(catalogue.includes('{project.data.summary}'));
  assert(catalogue.includes('class="filter-count"'));
});
test('shared control contract preserves SSS pill, lift, press and stable fill', () => {
  for (const rule of ['border-radius: 999px', '0 3px 0 var(--underlay)', 'translateY(-4px)', '0 7px 0 var(--underlay)', 'translateY(1px)', '0 2px 0 var(--underlay)', 'transform .2s ease, box-shadow .2s ease', ':is(:hover, :focus-visible)', 'translate(2px, -2px)']) assert(css.includes(rule), rule);
});
test('theme switch remains still and reduced-motion removes positional effects', () => {
  assert.match(css, /\.theme-toggle:is\(:hover, :focus-visible\)[\s\S]*?transform: none/);
  const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert(reduced.includes('transform: none'));
  assert(reduced.includes('padding-left: 0'));
  assert(reduced.includes('scroll-behavior: auto !important'));
});
test('shared interactions load after legacy styling and all pages expose the same CTA', async () => {
  const layout = await source('src/layouts/SiteLayout.astro');
  assert(layout.indexOf("import '../styles/services-interactions.css'") > layout.indexOf("import '../styles/brand-lockup.css'"));
  assert.match(layout, /class="nav-contact" href=\{lp\('\/contact\/'\)\}/);
  const arrow = await source('src/components/Arrow.astro');
  assert(arrow.includes('M7 17 17 7M7 7h10v10'));
});
