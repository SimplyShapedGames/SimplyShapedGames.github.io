import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import './test-favicons.mjs';
import './test-witch-still.mjs';
import './test-french-typography.mjs';
import './test-site-rules.mjs';
import { publicGameProjects, publicGamePosts, verifyRedirects, verifyPreservedGameSources, preservedGameSourceDigest } from './site-contract.mjs';
import { assertNoShowcaseMedia, assertGameStoreActions, googlePlayLinks, gameActionLinks, retainedModLinks, storeLabels } from './game-link-contract.mjs';
import { homeShare, renderHomeShare, renderWordmark, wordmarkHeight, wordmarks } from './build-brand-files.mjs';
import { imageMetadata } from './image-metadata.mjs';

test('published Games projects and retained journal remove video promotions but preserve their store links', async () => {
  for (const { id, source } of await publicGameProjects()) {
    assertNoShowcaseMedia(source, id);
    if (googlePlayLinks[id]) {
      const actions = [...source.matchAll(/^\s+url: (.+)$/gm)].map(match => match[1].trim());
      assert.deepEqual(actions, gameActionLinks(id), `${id}: retain Google Play and the published web versions only`);
      assert(source.includes(`- label: ${storeLabels.googlePlay.en}\n`) || source.includes(`- label: ${storeLabels.googlePlay.en}\r\n`), `${id}: the Google Play button needs its full label`);
      assert.match(await readFile(`src/content/projects-fr/${id}.md`, 'utf8'), new RegExp(`- label: ${storeLabels.googlePlay.fr}\\r?\\n`), `${id}: the French Google Play button needs its full label`);
    }
    if (retainedModLinks[id]) assert(source.includes(retainedModLinks[id]), `${id}: retain its mod-download link`);
    if (retainedModLinks[id]?.includes('steamcommunity.com')) {
      assert.match(source, new RegExp(`- label: ${storeLabels.steamWorkshop.en}\\r?\\n`), `${id}: the Steam Workshop button needs its full label`);
      // The French file may be typed with either apostrophe: the site prints the typographic one.
      assert.match((await readFile(`src/content/projects-fr/${id}.md`, 'utf8')).replaceAll("'", '\u2019'), new RegExp(`- label: "?${storeLabels.steamWorkshop.fr}"?\\r?\\n`), `${id}: the French Steam Workshop button needs its full label`);
    }
  }
  for (const file of await publicGamePosts()) assertNoShowcaseMedia(await readFile(`_posts/${file}`, 'utf8'), file);
  const piecePerfectStory = await readFile('_posts/2026-03-18-SSG-Published-PiecePerfect.md', 'utf8');
  assert(piecePerfectStory.includes(googlePlayLinks.pieceperfect), 'Preserve the dated story’s Google Play link');
  assert(piecePerfectStory.includes('](/projects/pieceperfect/)'), 'Preserve the dated story’s project link');
});

test('showcase regression catches links, copy and embeds without blocking social channel or mod-store links', () => {
  for (const bad of [
    '<a href="https://youtu.be/WPpr2qAn16I">Watch</a>',
    '<a href="https://www.youtube.com/shorts/WPpr2qAn16I">Watch</a>',
    '<a href="https://www.youtube.com/watch?v=WPpr2qAn16I">Watch</a>',
    '<iframe src="https://www.youtube-nocookie.com/embed/WPpr2qAn16I"></iframe>',
    '<iframe src="https://player.vimeo.com/video/123"></iframe>',
    '<video src="/game-trailer.mp4"></video>',
    '<p>Watch the showcase.</p>',
  ]) assert.throws(() => assertNoShowcaseMedia(bad, 'fixture'), assert.AssertionError);
  assert.doesNotThrow(() => assertNoShowcaseMedia([
    '<a href="https://www.youtube.com/channel/UCxrhpSKWBs58F1VbKxD07hg">YouTube</a>',
    ...Object.values(googlePlayLinks), ...Object.values(retainedModLinks),
    'Thanks for listening, and watch where you step.',
  ].join('\n'), 'allowed links'));
});

test('built game action regression rejects lost stores and extra showcase actions', () => {
  for (const [id, url] of Object.entries(googlePlayLinks)) {
    const action = gameActionLinks(id).map(href => `<a class="button-link" href="${href}">${href === url ? storeLabels.googlePlay.en : 'Play'} <svg></svg></a>`).join('');
    assert.doesNotThrow(() => assertGameStoreActions(`<div class="project-actions">${action}</div>`, id));
    assert.throws(() => assertGameStoreActions(`<div class="project-actions">${action.replace(storeLabels.googlePlay.en, 'Google Play')}</div>`, id), /must read "Get it on Google Play"/, 'A bare store name is not a button label');
    assert.throws(() => assertGameStoreActions(`<div class="project-actions">${action}</div>`, id, 'fr'), /must read "Disponible sur Google Play"/, 'A French page needs the French label');
    assert.doesNotThrow(() => assertGameStoreActions(`<div class="project-actions">${action.replace(storeLabels.googlePlay.en, storeLabels.googlePlay.fr)}</div>`, id, 'fr'));
    assert.throws(() => assertGameStoreActions('<div class="project-actions"></div>', id), assert.AssertionError);
    assert.throws(() => assertGameStoreActions(`<div class="project-actions">${action}<a href="https://example.com/video">Watch</a></div>`, id), assert.AssertionError);
  }
  for (const [id, url] of Object.entries(retainedModLinks).filter(([, link]) => link.includes('steamcommunity.com'))) {
    const page = label => `<div class="project-actions"><a class="button-link" href="${url}">${label}<svg></svg></a></div>`;
    assert.doesNotThrow(() => assertGameStoreActions(page(storeLabels.steamWorkshop.en), id));
    assert.doesNotThrow(() => assertGameStoreActions(page(storeLabels.steamWorkshop.fr), id, 'fr'));
    assert.throws(() => assertGameStoreActions(page('Steam Workshop'), id), /must read "Subscribe on Steam Workshop"/, 'A bare store name is not a button label');
    assert.throws(() => assertGameStoreActions(page(storeLabels.steamWorkshop.en), id, 'fr'), /must read/, 'A French page needs the French label');
  }
});

test('a missing web version is rejected and French pages name the browser in French', async () => {
  for (const id of Object.keys(googlePlayLinks)) {
    const onlyStore = `<div class="project-actions"><a href="${googlePlayLinks[id]}">${storeLabels.googlePlay.en}</a></div>`;
    assert.throws(() => assertGameStoreActions(onlyStore, id), assert.AssertionError);
    assert.match(await readFile(`src/content/projects/${id}.md`, 'utf8'), /^platforms: \[Android, Browser\]/m);
    assert.match(await readFile(`src/content/projects-fr/${id}.md`, 'utf8'), /^platforms: \[Android, Navigateur\]/m);
  }
});

test('Slide keeps its Android link without the unavailable showcase', async () => {
  for (const path of ['src/content/projects/slide.md', '_posts/2020-06-16-SSG-Published-Slide.md']) {
    const slide = await readFile(path, 'utf8');
    assert(slide.includes('https://play.google.com/store/apps/details?id=com.SimplyShapedGames.Slide_'));
    assert.doesNotMatch(slide, /watch the showcase|82uG_a-lIes/i);
  }
});

test('advertising preservation accepts only Git line-ending differences', async () => {
  const original = await readFile('app-ads.txt');
  const lf = original.toString('utf8').replaceAll('\r\n', '\n');
  const crlf = lf.replaceAll('\n', '\r\n');
  const expected = '2b7a6e481379ccf43e1ee55b371f6c6f1f462433d207623220d7fe14e1417e0a';
  for (const text of [lf, crlf]) assert.equal(preservedGameSourceDigest('app-ads.txt', Buffer.from(text)), expected);
  for (const changed of [lf + ' ', lf.replace('google.com', 'example.com'), lf.replace('\n', ''), lf.replace('\n', '\r')]) {
    assert.notEqual(preservedGameSourceDigest('app-ads.txt', Buffer.from(changed)), expected, 'Substantive changes and lone CRs must fail');
  }
  const policy = await readFile('privacypolicy.md');
  assert.notEqual(preservedGameSourceDigest('privacypolicy.md', Buffer.from(policy.toString().replaceAll('\n', '\r\n'))), preservedGameSourceDigest('privacypolicy.md', policy), 'Do not normalize the policy or other files');
});

// Exercise the actual inline/client scripts with small, deterministic interface
// doubles. These tests do not launch a browser or make visual claims.
const layout = await readFile('src/layouts/SiteLayout.astro', 'utf8');
const headScript = layout.match(/<script is:inline>([\s\S]*?)<\/script>/)[1];
const themeScript = ts.transpileModule(layout.match(/<script>([\s\S]*?)<\/script>/)[1], { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
const searchSource = await readFile('src/pages/search.astro','utf8');
const searchScript = ts.transpileModule(searchSource.match(/<script>([\s\S]*?)<\/script>/)[1], { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
test('Games uses the exact family prefix and badge with a clean matching suffix mask', async () => {
  assert(layout.includes('class="brand brand-lockup"'));
  for(const name of ['brand-mark','brand-wordmark-prefix','brand-wordmark-suffix']) assert(layout.includes(`class="${name}"`));
  // The original lettering is kept in src/assets/brand/; the site publishes reduced copies of it (next test).
  const prefixFile=await readFile('src/assets/brand/simplyshaped-wordmark.png');
  assert.equal(createHash('sha256').update(prefixFile).digest('hex'),'63abae33c0b7310114cf201c1a5dac0c04a594aa8166d05a5f01d51c80ad33e3');
  const prefix=await sharp(prefixFile).ensureAlpha().raw().toBuffer();
  const combined=await sharp('src/assets/brand/simplyshapedgames-wordmark.png').extract({left:0,top:0,width:1278,height:263}).ensureAlpha().raw().toBuffer();
  assert(prefix.equals(combined),'No generated or replacement font may change the common SimplyShaped letters');
  const suffix=await sharp('src/assets/brand/games-wordmark-suffix.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(suffix.info.width,545);assert.equal(suffix.info.height,263);
  let antialias=0;
  for(let y=0;y<263;y++) for(let x=0;x<545;x++) {
    const i=(y*545+x)*4,alpha=suffix.data[i+3];
    if(alpha>0 && alpha<255)antialias++;
    assert.equal(suffix.data[i]+suffix.data[i+1]+suffix.data[i+2],0,'Mask RGB must contain no checker/grey residue');
    if(y<9 || y>=192 || x<4 || x>=539)assert.equal(alpha,0,'No checkerboard may survive around the Games lettering');
  }
  assert(antialias>100,'Preserve antialiased edges');
  const mark=await readFile('public/brand/brand-lockup-mark.svg','utf8');
  assert(mark.includes('viewBox="0 0 80 80"') && mark.includes('x="4" y="4" width="72" height="72" rx="19"'));
  assert(mark.includes('<circle cx="27" cy="27" r="10" fill="#000000"/>'));
  assert(mark.includes('<rect x="43" y="17" width="20" height="20" rx="4" fill="#000000"/>'));
  const brandCss=await readFile('src/styles/brand-lockup.css','utf8');
  assert(brandCss.includes('color:var(--coral)') && brandCss.includes('gap:6px'));
  assert(brandCss.includes('width:54px;height:54px') && brandCss.includes('font-size:2.19rem'));
  for(const [viewport,size,font]of[[1150,46,1.86],[850,42,1.7],[620,32,1.3],[370,26,1.06]])assert(brandCss.includes(`@media(max-width:${viewport}px){.brand-lockup .brand-mark{width:${size}px;height:${size}px}.brand-lockup .brand-wordmark{font-size:${font}rem}}`));
});
test('Games brand masks and standalone logo preserve the approved family geometry', async () => {
  const mark=await readFile('public/brand/brand-lockup-mark.svg');
  assert(mark.equals(await readFile('src/assets/brand/simplyshapedgames-mark.svg')));
  assert(mark.toString().includes('fill="#3C82F6" mask="url(#shape-cutouts)"'));
  const combined=await sharp('src/assets/brand/simplyshapedgames-wordmark.png').extractChannel(3).raw().toBuffer();
  const full=await sharp('src/assets/brand/simplyshapedgames-logo.png').extract({left:450,top:72,width:1823,height:263}).extractChannel(3).raw().toBuffer();
  assert(combined.equals(full),'Standalone logo must preserve the approved wordmark alpha');
});
test('the published name is the original lettering scaled down, and only files a page uses are published', async () => {
  // Largest display: 27.52 CSS pixels high (1.72rem). Three times that, for 3x phone screens, is 84 pixels.
  assert.equal(wordmarkHeight, 84);
  assert.deepEqual(wordmarks.map(wordmark => wordmark.width), [408, 174]);
  let total = 0;
  for (const wordmark of wordmarks) {
    const original = await sharp(wordmark.source).metadata();
    assert(wordmark.width <= original.width && wordmarkHeight <= original.height, 'Never larger than the original');
    assert(Math.abs(wordmark.width / wordmarkHeight - original.width / original.height) < 0.01, 'Same proportions as the original');
    const published = await sharp(wordmark.published).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([published.info.width, published.info.height], [wordmark.width, wordmarkHeight]);
    const expected = await renderWordmark(wordmark).ensureAlpha().raw().toBuffer();
    let difference = 0;
    for (let index = 3; index < expected.length; index += 4) difference = Math.max(difference, Math.abs(expected[index] - published.data[index]));
    assert(difference <= 2, `${wordmark.published} must be the original artwork scaled down, not a redrawn one (largest alpha difference ${difference})`);
    const bytes = await readFile(wordmark.published);
    assert.deepEqual(imageMetadata(bytes), []);
    total += bytes.length;
  }
  assert(total < 25_000, `Keep the two published name files small (${total} bytes)`);
  // The mask proportions in the stylesheet are those of the originals.
  const brandCss = await readFile('src/styles/brand-lockup.css', 'utf8');
  assert(brandCss.includes('.brand-wordmark-prefix{width:4.8578947368em;') && brandCss.includes('.brand-wordmark-suffix{width:2.0716374269em;'));
  for (const name of ['simplyshaped-wordmark.png', 'games-wordmark-suffix.png']) assert(brandCss.includes(`mask:url('/brand/${name}?v=20261224')`), `${name}: a changed file needs a new address`);
  // Originals and the standalone logo stay in the source folder: nothing unused is published.
  assert.deepEqual((await readdir('public/brand')).sort(), ['brand-lockup-mark.svg', 'games-wordmark-suffix.png', 'icons', 'simplyshaped-wordmark.png']);
});
test('the home page is shared with a cut of its own hero picture', async () => {
  const hero = await sharp(await readFile(homeShare.source)).metadata();
  const { left, top, width, height } = homeShare.crop;
  assert(left >= 0 && top >= 0 && left + width <= hero.width && top + height <= hero.height, 'The cut lies inside the hero picture');
  assert(Math.abs(width / height - 1200 / 630) < 0.002 && width >= 1200, 'A 1200 by 630 card, cut and scaled down without distortion');
  const published = await sharp(await readFile(homeShare.published));
  assert.deepEqual([(await published.metadata()).format, (await published.metadata()).width, (await published.metadata()).height], ['jpeg', 1200, 630]);
  const expected = await (await renderHomeShare()).removeAlpha().raw().toBuffer();
  const actual = await published.removeAlpha().raw().toBuffer();
  let difference = 0;
  for (let index = 0; index < expected.length; index++) difference += Math.abs(expected[index] - actual[index]);
  assert(difference / expected.length < 4, `The published picture must be that cut of the hero, only compressed (mean difference ${(difference / expected.length).toFixed(2)})`);
  assert((await readFile(homeShare.published)).length < 150_000);
  assert.deepEqual(imageMetadata(await readFile(homeShare.published)), []);
  const sharing = await readFile('src/lib/sharing.ts', 'utf8');
  assert(sharing.includes("export const homeSharing = { src: '/decor/playroom/world-hero-share.jpg?v=20261224', width: 1200, height: 630 };"));
  const home = await readFile('src/pages/index.astro', 'utf8');
  assert(home.includes("image={homeSharing.src} imageAlt={t('Floating islands in a blue sky, each one showing a game or a mod by SimplyShapedGames')} imageWidth={homeSharing.width} imageHeight={homeSharing.height}"));
});
function element() {
  return { hidden: true, content:'', textContent:'', value:'', dataset:{}, attributes:{}, events:{},
    setAttribute(name,value) { this.attributes[name] = value; },
    addEventListener(name,callback) { this.events[name] = callback; }
  };
}
function themeContext({ saved, dark = false, unavailable = false } = {}) {
  const values = new Map(saved ? [['ssg-theme',saved]] : []);
  const button = element(); const meta = element(); const media = element(); media.matches = dark;
  const html = { dataset:{} };
  const localStorage = {
    getItem(key) { if (unavailable) throw new Error('Storage blocked'); return values.get(key) || null; },
    setItem(key,value) { if (unavailable) throw new Error('Storage blocked'); values.set(key,value); }
  };
  const context = { document: { documentElement:html, querySelector: selector => selector === '.theme-toggle' ? button : meta }, localStorage, matchMedia: () => media };
  runInNewContext(headScript, context); runInNewContext(themeScript, context);
  return { values, button, meta, media, html, context };
}
test('theme starts from the system preference, revealing an accessible switch', () => {
  const t = themeContext({ dark:true });
  assert.equal(t.html.dataset.theme,'dark'); assert.equal(t.button.hidden,false);
  assert.equal(t.button.attributes['aria-label'],'Switch to light mode'); assert.equal(t.meta.content,'#25231f');
});
test('theme toggles both ways and persists across page loads', () => {
  const t = themeContext(); t.button.events.click();
  assert.equal(t.html.dataset.theme,'dark'); assert.equal(t.values.get('ssg-theme'),'dark');
  assert.equal(themeContext({saved:t.values.get('ssg-theme')}).html.dataset.theme,'dark');
  t.button.events.click(); assert.equal(t.html.dataset.theme,'light'); assert.equal(t.meta.content,'#fff5df');
});
test('an explicit preference wins over system changes', () => {
  const t = themeContext({ saved:'light',dark:true }); t.media.events.change();
  assert.equal(t.html.dataset.theme,'light'); assert.equal(t.button.attributes['aria-label'],'Switch to dark mode');
});
test('an unsaved preference follows system changes', () => {
  const t = themeContext(); t.media.matches=true; t.media.events.change(); assert.equal(t.html.dataset.theme,'dark');
});
test('theme remains usable when storage is blocked', () => {
  const t = themeContext({unavailable:true}); t.button.events.click(); assert.equal(t.html.dataset.theme,'dark');
});
test('Games About identifies the founder, history and connected activities', async () => {
  const about = await readFile('src/pages/aboutme.astro', 'utf8');
  assert(about.includes('Storm') && about.includes('2017'));
  assert(about.includes('https://simplyshaped.fr/') && about.includes('<a href={sitesUrl(lang)}>SimplyShapedSites</a>'));
  assert(!about.includes('https://simplyshapedsites.fr'), 'The address of the sister site is chosen by language in one place');
  assert(about.includes('SimplyShapedGames') && about.includes('SimplyShapedSites'));
  assert.doesNotMatch(about, /collage-artwork/, 'The wider parent-portfolio collage must not be passed off as a Games-only showcase');
});

test('the split preserves the six public games/mods, six game posts, game policy and advertising file', async () => {
  assert.equal((await publicGameProjects()).length, 7);
  assert.equal((await publicGamePosts()).length, 6);
  await verifyPreservedGameSources();
  assert.equal((await verifyRedirects()).size, 30);
});

test('original game stories retain their dates, artwork and Android links without the repeated announcement template', async () => {
  const originals = [
    ['2020-06-16-SSG-Published-Slide', 'slide', 'Slide_'],
    ['2026-03-18-SSG-Published-PiecePerfect', 'pieceperfect', 'PiecePerfect'],
    ['2026-08-17-SSG-Published-ShapeDash', 'shapedash', 'ShapeDash'],
  ];
  const titles = new Set(), subtitles = new Set();
  for (const [id, project, app] of originals) {
    const source = await readFile(`_posts/${id}.md`, 'utf8');
    titles.add(source.match(/^title: (.+)$/m)?.[1]);
    subtitles.add(source.match(/^subtitle: (.+)$/m)?.[1]);
    assert(source.includes(`related_projects: [${project}]`));
    assert(source.includes(`/projects/${project}/`));
    assert(source.includes(`https://play.google.com/store/apps/details?id=com.SimplyShapedGames.${app}`));
    assert.match(source, /^thumbnail-img: \/assets\/img\/.+\.png$/m);
    assert.doesNotMatch(source, /Another game published|New game published|don't hesitate to check|Have a great day|\biOS\b|App\s*Store/i);
  }
  assert.equal(titles.size, 3); assert.equal(subtitles.size, 3);
  assert(!titles.has(undefined) && !subtitles.has(undefined));
});
test('Witch previews use the square Workshop image and retain wide article artwork', async () => {
  const artSource = await readFile('src/lib/art.ts', 'utf8');
  const artwork = {};
  for (const key of ['witchIcon', 'witch', 'witchPlayback']) {
    const asset = artSource.match(new RegExp(`import ${key} from ['"]([^'"]+)['"]`))?.[1];
    assert(asset, `Missing ${key} artwork import`);
    artwork[key] = await sharp(await readFile(new URL(asset, new URL('../src/lib/art.ts', import.meta.url)))).metadata();
  }
  assert.equal(artwork.witchIcon.width, artwork.witchIcon.height);
  const context = { artwork, legacyArtwork: {} };
  const selectors = artSource.slice(artSource.indexOf('export function closestArtwork')).replaceAll('export function', 'function');
  runInNewContext(ts.transpileModule(selectors, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText, context);
  const frontmatter = source => Object.fromEntries([...source.split('---')[1].matchAll(/^([\w-]+): (.+)$/gm)].map(([, key, value]) => [key, value.trim()]));
  for (const [file, wide] of [['2025-08-31-SSG-The-Witch-Who-Laughs', 'witch'], ['2026-09-02-SSG-Witch-Audio-Update', 'witch']]) {
    const data = frontmatter(await readFile(`_posts/${file}.md`, 'utf8'));
    assert.equal(context.journalArtwork(data, 1), artwork.witchIcon);
    assert.equal(context.journalArtwork(data, 1.875), artwork[wide]);
  }
  const project = frontmatter(await readFile('src/content/projects/the-witch-who-laughs.md', 'utf8'));
  assert.equal(context.projectArtwork(project, 1), artwork.witchIcon);
  assert.equal(context.projectArtwork(project, 16 / 9), artwork.witch);
});

function searchContext(query = '', texts = ['shapedash a colourful runner game android unity released','create copycat expansion mod minecraft neoforge released','gymboree geneva website web wordpress ongoing maintenance']) {
  const form=element(), input=element(), count=element(), empty=element();
  const entries=texts.map(text => ({...element(), dataset:{search:text}}));
  const elements={'.search-form':form,'#site-search':input,'.search-count':count,'.search-empty':empty};
  const location={href:`https://simplyshapedgames.fr/search/${query}`,search:query};
  let replaced;
  runInNewContext(searchScript,{document:{querySelector:s=>elements[s],querySelectorAll:()=>entries},location,history:{replaceState:(_a,_b,url)=>{replaced=url.toString();}},URL,URLSearchParams});
  return {form,input,count,empty,entries,getUrl:()=>replaced};
}
test('search matches multiple words irrespective of case', () => {
  const s=searchContext(); s.input.value='MINECRAFT mod'; s.input.events.input();
  assert.equal(s.count.textContent,'1 result'); assert.equal(s.entries[1].hidden,false); assert.equal(s.entries[0].hidden,true);
});
test('search ignores accents in the query and in the indexed text', () => {
  const s=searchContext(); s.input.value='Géneva'; s.input.events.input();
  assert.equal(s.count.textContent,'1 result'); assert.equal(s.entries[2].hidden,false);
  const accented=searchContext('?q=CREE%20colore',['shapedash un jeu de course coloré créé avec unity','cœur de pierre']);
  assert.equal(accented.count.textContent,'1 result'); assert.equal(accented.entries[0].hidden,false);
  accented.input.value='coeur'; accented.input.events.input(); assert.equal(accented.entries[1].hidden,false); assert.equal(accented.count.textContent,'1 result');
});
test('search handles no results and clearing the query', () => {
  const s=searchContext('?q=missing'); assert.equal(s.count.textContent,'0 results'); assert.equal(s.empty.hidden,false);
  s.input.value=''; s.input.events.input(); assert.equal(s.count.textContent,'3 results'); assert.equal(s.empty.hidden,true);
});
test('search supports bookmarked queries and explicit URL updates', () => {
  const s=searchContext('?q=Android'); assert.equal(s.count.textContent,'1 result');
  s.input.value='Geneva'; let prevented=false; s.form.events.submit({preventDefault(){prevented=true;}});
  assert(prevented); assert.equal(s.getUrl(),'https://simplyshapedgames.fr/search/?q=Geneva');
  s.input.value=''; s.form.events.submit({preventDefault(){}}); assert.equal(s.getUrl(),'https://simplyshapedgames.fr/search/');
});

const transpileClient = body => ts.transpileModule(body, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;

test('work filters show all eleven creations or the exact category subset with accessible state', async () => {
  const source = await readFile('src/components/Catalogue.astro', 'utf8');
  const script = transpileClient(source.match(/<script>([\s\S]*?)<\/script>/)[1]);
  const controls = element(), status = element();
  const buttons = ['all', 'games', 'mods', 'game-design'].map(workFilter => ({ ...element(), dataset: { workFilter } }));
  controls.querySelectorAll = () => buttons;
  const entries = ['games', 'games', 'games', 'games', 'mods', 'mods', ...Array(5).fill('game-design')].map(workItem => ({ ...element(), hidden: false, dataset: { workItem } }));
  const groups = ['games', 'mods', 'game-design'].map(workGroup => ({ ...element(), hidden: false, dataset: { workGroup } }));
  const catalogue = {
    dataset: { activeFilter: 'all' },
    querySelector: selector => selector === '.work-filters[hidden]' ? controls : status,
    querySelectorAll: selector => selector === '[data-work-item]' ? entries : groups,
  };
  runInNewContext(script, { document: { querySelectorAll: () => [catalogue] } });
  assert.equal(controls.hidden, false);
  for (const [filter, expected] of [['mods', 2], ['games', 4], ['game-design', 5], ['all', 11]]) {
    const clicked = buttons.find(button => button.dataset.workFilter === filter);
    clicked.events.click();
    assert.equal(catalogue.dataset.activeFilter, filter);
    assert.equal(entries.filter(entry => !entry.hidden).length, expected);
    assert(entries.every(entry => entry.hidden === (filter !== 'all' && entry.dataset.workItem !== filter)));
    assert(groups.every(group => group.hidden === (filter !== 'all' && group.dataset.workGroup !== filter)));
    assert.equal(status.textContent, `${expected} projects shown`);
    assert(buttons.every(button => button.attributes['aria-pressed'] === String(button === clicked)));
  }
  assert(source.includes('<noscript>') && source.includes("lp('/games/')") && source.includes("lp('/mods/')"), 'No-JavaScript category navigation must remain available');
});

async function briefContext(values = {}, valid = true, clipboard) {
  const source = await readFile('src/pages/contact.astro', 'utf8');
  const script = transpileClient(source.match(/<script>([\s\S]*?)<\/script>/)[1]);
  const form = element(), mail = { href: 'mailto:stormeckhart@simplyshapedgames.fr' }, status = element(), result = element();
  const copy = element(), text = { ...element(), focus() { this.focused = true; }, select() { this.selected = true; } };
  const inputs = Object.fromEntries(['project-name', 'project-type', 'project-scope', 'project-platforms', 'project-timing', 'project-budget'].map(id => [id, { value: values[id] || '' }]));
  form.reportValidity = () => valid;
  const controls = { '[data-brief-email]': mail, '[data-brief-status]': status, '.draft-result': result, '[data-brief-copy]': copy, '[data-brief-text]': text };
  form.querySelector = selector => controls[selector] || inputs[selector.slice(1)];
  runInNewContext(script, { document: { querySelector: () => form }, navigator: { clipboard }, encodeURIComponent });
  return { form, mail, status, result, inputs, copy, text };
}

test('project brief prepares an encoded email draft without sending or navigating', async () => {
  const brief = await briefContext({ 'project-name': 'A&B — prototype?', 'project-type': 'Mods & extensions', 'project-scope': 'Add a mechanic\nKeep existing saves.', 'project-platforms': 'Minecraft', 'project-timing': 'Flexible', 'project-budget': 'Discuss scope' });
  assert.equal(brief.form.hidden, false);
  let prevented = false;
  brief.form.events.submit({ preventDefault() { prevented = true; } });
  assert(prevented);
  const draft = new URL(brief.mail.href);
  assert.equal(draft.protocol, 'mailto:');
  assert.equal(draft.pathname, 'stormeckhart@simplyshapedgames.fr');
  assert.equal(draft.searchParams.get('subject'), 'Project enquiry: A&B — prototype?');
  const body = draft.searchParams.get('body');
  for (const value of ['Mods & extensions', 'Add a mechanic\nKeep existing saves.', 'Minecraft', 'Flexible', 'Discuss scope']) assert(body.includes(value));
  assert.equal(brief.result.hidden, false);
  assert.match(brief.status.textContent, /No message has been sent/);
});

test('brief validation blocks empty scope and optional fields have honest defaults', async () => {
  const invalid = await briefContext({}, false);
  invalid.form.events.submit({ preventDefault() {} });
  assert.equal(invalid.mail.href, 'mailto:stormeckhart@simplyshapedgames.fr');
  assert.equal(invalid.result.hidden, true);
  const minimal = await briefContext({ 'project-type': 'Game development', 'project-scope': 'A small prototype' });
  minimal.form.events.submit({ preventDefault() {} });
  const draft = new URL(minimal.mail.href);
  assert.equal(draft.searchParams.get('subject'), 'Game or mod project enquiry');
  assert(draft.searchParams.get('body').includes('To be discussed'));
  assert(!draft.searchParams.get('body').includes('500'));
});

test('a full long brief remains copyable without an email app or URL truncation', async () => {
  let copied;
  const scope = 'Un prototype — avec sauvegardes. '.repeat(100);
  const brief = await briefContext({ 'project-type': 'Game development', 'project-scope': scope }, true, { async writeText(text) { copied = text; } });
  brief.form.events.submit({ preventDefault() {} });
  assert(brief.text.value.includes(scope.trim()));
  assert(brief.text.value.startsWith('To: stormeckhart@simplyshapedgames.fr\nSubject: Game or mod project enquiry'));
  await brief.copy.events.click();
  assert.equal(copied, brief.text.value);
  assert.match(brief.status.textContent, /Draft copied/);
  assert.match(brief.status.textContent, /No message has been sent/);
});

test('brief copy denial falls back to selectable text and editing invalidates stale drafts', async () => {
  for (const clipboard of [undefined, { async writeText() { throw new Error('Permission denied'); } }]) {
    const brief = await briefContext({ 'project-scope': 'First brief' }, true, clipboard);
    brief.form.events.submit({ preventDefault() {} });
    await brief.copy.events.click();
    assert(brief.text.focused && brief.text.selected);
    assert.match(brief.status.textContent, /copy it manually/);
    brief.inputs['project-scope'].value = 'Changed brief';
    brief.form.events.input();
    assert.equal(brief.result.hidden, true);
    assert.equal(brief.status.textContent, '');
    brief.form.events.submit({ preventDefault() {} });
    assert(brief.text.value.includes('Changed brief') && !brief.text.value.includes('First brief'));
  }
});

function navigationContext({ builtYear = '2026', now = new Date('2026-12-24T12:00:00Z') } = {}) {
  const script = transpileClient([...layout.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1]);
  const classList = () => { const values = new Set(); return { add: value => values.add(value), remove: value => values.delete(value), toggle: (value, active) => active ? values.add(value) : values.delete(value), contains: value => values.has(value) }; };
  const outside = {}, inside = {};
  const menu = { ...element(), getAttribute(name) { return this.attributes[name]; }, focus() { this.focused = true; }, contains(target) { return target === this; } };
  menu.attributes['aria-expanded'] = 'false';
  const links = [element(), element()];
  const nav = { classList: classList(), querySelectorAll: () => links, contains: target => target === inside || links.includes(target) };
  const year = { textContent: builtYear };
  const root = { classList: classList() }, events = {}, media = element();
  const elements = { '.menu-toggle': menu, '#main-navigation': nav, '[data-year]': year };
  class FixedDate extends Date { constructor(...values) { super(...(values.length ? values : [now])); } }
  runInNewContext(script, { Date: FixedDate, document: { documentElement: root, querySelector: selector => elements[selector], addEventListener: (name, callback) => { events[name] = callback; } }, matchMedia: () => media });
  return { menu, nav, links, year, root, events, media, outside, inside };
}
test('mobile navigation opens and closes through links, Escape, a click outside and desktop resize', async () => {
  const { menu, nav, links, root, events, media, outside, inside } = navigationContext();
  assert.equal(menu.hidden, false);
  assert(root.classList.contains('navigation-enhanced'));
  menu.events.click();
  assert.equal(menu.attributes['aria-expanded'], 'true');
  assert(nav.classList.contains('is-open'));
  links[0].events.click();
  assert.equal(menu.attributes['aria-expanded'], 'false');
  menu.events.click(); events.keydown({ key: 'Escape' });
  assert.equal(menu.attributes['aria-expanded'], 'false'); assert(menu.focused);
  menu.events.click(); media.events.change({ matches: true });
  assert.equal(menu.attributes['aria-expanded'], 'false'); assert(!nav.classList.contains('is-open'));
  // A click or tap outside the open menu closes it; one inside the menu or on the button itself does not.
  menu.events.click(); events.click({ target: inside });
  assert.equal(menu.attributes['aria-expanded'], 'true', 'A click inside the open menu leaves it open');
  events.click({ target: menu });
  assert.equal(menu.attributes['aria-expanded'], 'true', 'The button toggles the menu by its own handler only');
  events.click({ target: outside });
  assert.equal(menu.attributes['aria-expanded'], 'false'); assert(!nav.classList.contains('is-open'));
  events.click({ target: outside });
  assert.equal(menu.attributes['aria-expanded'], 'false', 'A click outside a closed menu changes nothing');
  // The open button looks different from the closed one.
  assert((await readFile('src/styles/playroom.css', 'utf8')).includes('body.playroom-shell .menu-toggle[aria-expanded=true] { background: var(--ink); border-color: var(--ink); color: var(--paper); }'));
});
test('the footer year is written at build time and follows the reader\u2019s calendar, never behind the build year', () => {
  assert(layout.includes('<span data-year>{new Date().getFullYear()}</span> SimplyShapedGames'), 'The year is in the page without JavaScript');
  assert.equal(navigationContext({ builtYear: '2026', now: new Date('2026-12-24T12:00:00Z') }).year.textContent, '2026');
  assert.equal(navigationContext({ builtYear: '2026', now: new Date('2028-03-01T12:00:00Z') }).year.textContent, '2028');
  assert.equal(navigationContext({ builtYear: '2027', now: new Date('2026-12-31T23:00:00Z') }).year.textContent, '2027', 'A reader whose clock is behind keeps the build year');
});
