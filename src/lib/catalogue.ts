import { getCollection, type CollectionEntry } from 'astro:content';
import { frenchHtml, frenchText } from './french-typography.mjs';
import { formatDateLang, localePath, makeT, type Lang } from './i18n';
export const categories = [
  { id: 'all', title: 'All', href: '/#games-mods' }, { id: 'games', title: 'Games', href: '/games/' },
  { id: 'mods', title: 'Mods', href: '/mods/' },
  { id: 'game-design', title: 'Game Design Documents', href: '/game-design/' },
] as const;
export type Category = typeof categories[number]['id'];
export const categoryLabels = { games: 'Game', mods: 'Mod', 'game-design': 'Game Design Document', websites: 'Website', design: 'Design' };
export const categoryLabel = (category: keyof typeof categoryLabels, lang: Lang = 'en') => makeT(lang)(categoryLabels[category]);
// The platform line shown on cards: Android, browser, or both.
export const gameKind = (platforms: string[]) => {
  const browser = platforms.some(platform => /browser|web|navigateur/i.test(platform));
  if (!browser) return 'Android game';
  return platforms.includes('Android') ? 'Android and browser game' : 'Browser game';
};
// Explicit public catalogue: the parent portfolio owns website and design work.
export const gameProjectIds = ['shapedash', 'pieceperfect', 'slide', 'hallow-in-your-walls', 'copycat-expansion', 'the-witch-who-laughs', 'one-hit-survivors'] as const;
export const gameDesignProjectIds = ['void-voyagers', 'aliens-against-peasants', 'too-cheesy-for-me', 'space-snail-apocalypse', 'dragons-the-three-kingdoms'] as const;
const publicProjectIds: readonly string[] = [...gameProjectIds, ...gameDesignProjectIds];
export const gamePostIds = ['2020-06-16-SSG-Published-Slide', '2025-08-31-SSG-The-Witch-Who-Laughs', '2026-03-18-SSG-Published-PiecePerfect', '2026-08-17-SSG-Published-ShapeDash', '2026-09-01-SSG-Copycat-Expansion', '2026-09-02-SSG-Witch-Audio-Update'] as const;
// French entries get French typography in their prose fields and in their rendered text.
// Keys, addresses, tags and file names are left as written.
type ProjectEntry = CollectionEntry<'projects'> | CollectionEntry<'projectsFr'>;
type PostEntry = CollectionEntry<'posts'> | CollectionEntry<'postsFr'>;
const frenchBody = <T extends object>(entry: T): T => {
  const rendered = (entry as { rendered?: { html: string } }).rendered;
  return rendered ? { ...entry, rendered: { ...rendered, html: frenchHtml(rendered.html) } } : entry;
};
const frenchProject = <T extends ProjectEntry>(entry: T): T => {
  const { data } = entry;
  const document = data.document && { ...data.document, size: frenchText(data.document.size), period: data.document.period && frenchText(data.document.period), versions: data.document.versions.map(version => ({ ...version, size: frenchText(version.size) })) };
  return frenchBody({ ...entry, data: {
    ...data, title: frenchText(data.title), summary: frenchText(data.summary), role: frenchText(data.role),
    kind: data.kind && frenchText(data.kind), imageNote: data.imageNote && frenchText(data.imageNote),
    platforms: data.platforms.map(frenchText), technologies: data.technologies.map(frenchText), document,
    gallery: data.gallery.map(item => ({ ...item, caption: frenchText(item.caption), alt: frenchText(item.alt) })),
    links: data.links.map(link => ({ ...link, label: frenchText(link.label) })),
  } } as T);
};
const frenchPost = <T extends PostEntry>(entry: T): T => frenchBody({ ...entry, data: { ...entry.data, title: frenchText(entry.data.title), subtitle: entry.data.subtitle && frenchText(entry.data.subtitle) } } as T);
export const allProjects = async (lang: Lang = 'en') => (await getCollection(lang === 'fr' ? 'projectsFr' : 'projects', ({ id, data }) => publicProjectIds.includes(id) && data.published && data.status !== 'In development')).sort((a,b) => a.data.order - b.data.order).map(project => lang === 'fr' ? frenchProject(project) : project);
export const allPosts = async (lang: Lang = 'en') => (await getCollection(lang === 'fr' ? 'postsFr' : 'posts', ({ id }) => gamePostIds.some(publicId => publicId === id))).sort((a,b) => b.id.localeCompare(a.id)).map(post => lang === 'fr' ? frenchPost(post) : post);
export const postUrl = (id: string, lang: Lang = 'en') => localePath(`/${id}/`, lang);
export const postDate = (id: string) => new Date(`${id.slice(0,10)}T12:00:00Z`);
export const formatDate = (date: Date, lang: Lang = 'en') => formatDateLang(date, lang);
