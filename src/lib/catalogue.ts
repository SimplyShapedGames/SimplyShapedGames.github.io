import { getCollection } from 'astro:content';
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
export const allProjects = async (lang: Lang = 'en') => (await getCollection(lang === 'fr' ? 'projectsFr' : 'projects', ({ id, data }) => publicProjectIds.includes(id) && data.published && data.status !== 'In development')).sort((a,b) => a.data.order - b.data.order);
export const allPosts = async (lang: Lang = 'en') => (await getCollection(lang === 'fr' ? 'postsFr' : 'posts', ({ id }) => gamePostIds.some(publicId => publicId === id))).sort((a,b) => b.id.localeCompare(a.id));
export const postUrl = (id: string, lang: Lang = 'en') => localePath(`/${id}/`, lang);
export const postDate = (id: string) => new Date(`${id.slice(0,10)}T12:00:00Z`);
export const formatDate = (date: Date, lang: Lang = 'en') => formatDateLang(date, lang);
