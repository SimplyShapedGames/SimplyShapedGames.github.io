import { fr } from './fr';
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
  return value;
};
export const missingTranslations = () => [...missing];
export const makeT = (lang: Lang) => (english: string) => translate(lang, english);
export const documentLanguage = (lang: Lang, language: string) => lang === 'fr' ? (language === 'French' ? 'Français' : 'Anglais') : language;
const monthsFr = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const formatDateLang = (date: Date, lang: Lang): string => lang === 'fr'
  ? `${date.getUTCDate() === 1 ? '1er' : date.getUTCDate()} ${monthsFr[date.getUTCMonth()]} ${date.getUTCFullYear()}`
  : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
