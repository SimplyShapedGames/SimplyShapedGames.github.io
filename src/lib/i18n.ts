import { fr, frTags } from './fr';
import { frenchText } from './french-typography.mjs';
export type Lang = 'en' | 'fr';
export const langOf = (source: URL | string): Lang => {
  const path = typeof source === 'string' ? source : source.pathname;
  return path === '/fr' || path.startsWith('/fr/') ? 'fr' : 'en';
};
// Page routes that exist in both languages. Everything else (assets, feed, the Patreon short link) is shared.
const sharedPath = /^\/(?:patreon\/|feed\.xml|documents\/|assets\/|brand\/|fonts\/|icons\/|decor\/|portraits\/|support\/[^/]|_astro\/|sitemap|robots|favicon|apple-touch|web-app|site\.webmanifest|app-ads|CNAME)/;
export const localePath = (href: string, lang: Lang): string => {
  if (lang === 'en' || !href.startsWith('/') || href.startsWith('//') || sharedPath.test(href) || href === '/fr' || href.startsWith('/fr/')) return href;
  return href === '/' ? '/fr/' : `/fr${href}`;
};
// The same page in the other language, keeping the hash and the query.
export const otherPath = (pathname: string, lang: Lang): string => lang === 'fr' ? (pathname.replace(/^\/fr(?=\/|$)/, '') || '/') : localePath(pathname, 'fr');
const missing = new Set<string>();
export const translate = (lang: Lang, english: string): string => {
  if (lang === 'en') return english;
  const value = fr[english];
  if (value === undefined) { missing.add(english); return english; }
  // Apostrophes and no-break spaces follow French typography whatever was typed in fr.ts.
  return frenchText(value);
};
export const missingTranslations = () => [...missing];
export const makeT = (lang: Lang) => (english: string) => translate(lang, english);
// Image descriptions. English keeps "ShapeDash icon"; French names the picture first ("Icône du jeu ShapeDash").
const frenchOwner: Record<string, string> = { games: 'du jeu', mods: 'du mod', 'game-design': 'du document' };
export const iconAlt = (lang: Lang, title: string, category: string) => lang === 'fr' ? `Icône ${frenchOwner[category] ?? 'du projet'} ${title}` : `${title} icon`;
export const artworkAlt = (lang: Lang, title: string, original = false) => lang === 'fr' ? `Illustration du projet ${title}` : `${title} ${original ? 'original artwork' : 'artwork'}`;
export const documentCoverAlt = (lang: Lang, title: string) => lang === 'fr' ? `Couverture du document ${title}` : `${title}, original document cover`;
export const postArtworkAlt = (lang: Lang, title: string) => lang === 'fr' ? `Illustration de l’article ${title}` : `${title} artwork`;
// Journal tags keep their English identifier in addresses; French pages show a French label.
export const tagLabel = (lang: Lang, tag: string) => lang === 'fr' ? frTags[tag] ?? tag : tag;
export const documentLanguage = (lang: Lang, language: string) => lang === 'fr' ? (language === 'French' ? 'Français' : 'Anglais') : language;
const monthsFr = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const formatDateLang = (date: Date, lang: Lang): string => lang === 'fr'
  ? `${date.getUTCDate() === 1 ? '1er' : date.getUTCDate()} ${monthsFr[date.getUTCMonth()]} ${date.getUTCFullYear()}`
  : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
