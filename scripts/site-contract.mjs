import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

export const gameProjectIds = ['shapedash', 'pieceperfect', 'slide', 'hallow-in-your-walls', 'copycat-expansion', 'the-witch-who-laughs', 'one-hit-survivors'];
export const gameDesignProjectIds = ['void-voyagers', 'aliens-against-peasants', 'too-cheesy-for-me', 'space-snail-apocalypse', 'dragons-the-three-kingdoms'];
export const publicProjectIds = [...gameProjectIds, ...gameDesignProjectIds];
export const documentHashes = new Map([
  ['void-voyagers', '51ce065c9336a6d39ee33effa5d7e0fd30901c18580af14c6af2e838fffa6162'],
  ['aliens-against-peasants', '906eaa6a3189feef6ae04acd7cfee9263bb43a68f1df0d052aa335ff76beee75'],
  ['too-cheesy-for-me', '32e4c456479da5769423399443c5777e650fe73edbcb45436ec1141e38d5f82f'],
  ['space-snail-apocalypse', 'dbda0575cf655440dfc7779632dd705f2e23b34c8a61b3a30585e06e205d6063'],
  ['dragons-the-three-kingdoms', '400b2be66776fa7c49c764767119d8d9dff5604f81774805a7b4af3ce69ced2d'],
]);
export async function publicDesignProjects() {
  return Promise.all(gameDesignProjectIds.map(async id => {
    const file = `${id}.md`, source = await readFile(`src/content/projects/${file}`, 'utf8');
    assert.match(source, /^category: game-design$/m);
    assert.match(source, /^status: Completed$/m);
    assert.doesNotMatch(source, /^published: false$/m);
    return { id, file, source, category: 'game-design', status: 'Completed', gallery: 0 };
  }));
}
export const movedProjectIds = ['gymboree-geneva', 'simplyshapedgames-website', 'geneva-window-sticker', 'gymboree-reopening-flyer'];
export const movedPostIds = ['2026-06-09-SSG-Gymboree-Reopening-Flyer', '2026-08-25-SSG-Gymboree-Geneva-Website', '2026-08-31-SSG-Geneva-Window-Sticker', '2026-09-05-SSG-A-Home-For-The-Collection'];
export const keptPostIds = ['2020-06-16-SSG-Published-Slide', '2026-03-18-SSG-Published-PiecePerfect', '2026-08-17-SSG-Published-ShapeDash', '2025-08-31-SSG-The-Witch-Who-Laughs', '2026-09-01-SSG-Copycat-Expansion', '2026-09-02-SSG-Witch-Audio-Update'];

export async function publicGameProjects() {
  const result = [];
  for (const file of (await readdir('src/content/projects')).filter(file => file.endsWith('.md'))) {
    const source = await readFile(`src/content/projects/${file}`, 'utf8');
    if (/^published: false$|^status: In development$/m.test(source)) continue;
    const category = source.match(/^category: (.+)$/m)?.[1].trim();
    if (!['games', 'mods'].includes(category)) continue;
    result.push({ file, source, id: file.replace(/\.md$/, ''), category, status: source.match(/^status: (.+)$/m)?.[1].trim(), gallery: (source.match(/^  - image: /gm) || []).length });
  }
  assert.deepEqual(result.map(item => item.id).sort(), [...gameProjectIds].sort(), 'Published Games catalogue must contain exactly the seven approved games/mods');
  return result;
}

export async function publicGamePosts() {
  const available = await readdir('_posts');
  for (const id of keptPostIds) assert(available.includes(`${id}.md`), `Retained game story is missing: ${id}`);
  return keptPostIds.map(id => `${id}.md`).sort().reverse();
}

export function homeCatalogueCounts(home) {
  const kinds = [...home.matchAll(/\bdata-work-item="(games|mods|game-design)"/g)].map(match => match[1]);
  return [kinds.length, ...['games', 'mods', 'game-design'].map(category => kinds.filter(kind => kind === category).length)];
}

export const expectedRedirects = new Map();
for (const id of movedProjectIds) for (const suffix of ['', '/']) expectedRedirects.set(`/projects/${id}${suffix}`, `https://simplyshaped.fr/projects/${id}/`);
for (const [from, to] of [['websites', 'websites'], ['design', 'design'], ['graphic-design', 'design']]) for (const suffix of ['', '/']) expectedRedirects.set(`/${from}${suffix}`, `https://simplyshaped.fr/${to}/`);
for (const id of movedPostIds) for (const slug of [id, id.toLowerCase()]) for (const suffix of ['', '/']) expectedRedirects.set(`/${slug}${suffix}`, `https://simplyshaped.fr/${id}/`);

export async function verifyRedirects(file = 'public/_redirects') {
  const source = await readFile(file, 'utf8');
  const records = source.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#')).map(line => line.split(/\s+/));
  assert(records.every(parts => parts.length === 3 && parts[2] === '301'), 'All migration redirects must be explicit permanent 301 redirects');
  const actual = new Map(records.map(([from, to]) => [from, to]));
  assert.equal(actual.size, records.length, 'Duplicate redirect sources');
  assert.deepEqual(actual, expectedRedirects, 'Moved non-game URLs need exact, scoped redirects to the parent portfolio');
  for (const from of actual.keys()) assert(!from.includes('*') && !from.startsWith('/privacypolicy') && !from.startsWith('/app-ads'), 'No wildcard or game-policy/advertising redirects');
  return actual;
}

export function preservedGameSourceDigest(path, bytes) {
  // Git checks this text file out as CRLF on Windows and LF on Linux. Only
  // normalize those paired line endings; preserve all content and whitespace.
  const canonical = path === 'app-ads.txt' ? bytes.toString('utf8').replaceAll('\r\n', '\n') : bytes;
  return createHash('sha256').update(canonical).digest('hex');
}

export async function verifyPreservedGameSources() {
  for (const [path, hash] of [
    // One seller ID was corrected on 24 December 2026 (sharethrough.com, a 17-character ID where the network's published list has 16).
    ['app-ads.txt', '2b7a6e481379ccf43e1ee55b371f6c6f1f462433d207623220d7fe14e1417e0a'],
    // Three spelling corrections on 24 December 2026, no change to the terms: the name written "SimplyShapedGames",
    // the date written "5 September 2026" and "analysing".
    ['privacypolicy.md', 'f869ba011afde23f666c905211c80d34cf9d38fc5256cf1999760d8ededea38b'],
  ]) assert.equal(preservedGameSourceDigest(path, await readFile(path)), hash, `${path}: original game service contents must remain unchanged (app-ads.txt permits Git LF/CRLF only)`);
}
