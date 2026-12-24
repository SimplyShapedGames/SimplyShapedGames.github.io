import assert from 'node:assert/strict';

export const googlePlayLinks = Object.freeze({
  shapedash: 'https://play.google.com/store/apps/details?id=com.SimplyShapedGames.ShapeDash',
  pieceperfect: 'https://play.google.com/store/apps/details?id=com.SimplyShapedGames.PiecePerfect',
  slide: 'https://play.google.com/store/apps/details?id=com.SimplyShapedGames.Slide_',
});

// Web versions published on game portals (checked live on 22 December 2026; the Y8 addresses are the www ones Y8 redirects to, checked on 24 December 2026).
export const browserGameLinks = Object.freeze({
  shapedash: ['https://www.y8.com/games/shape_dash', 'https://playgama.com/game/shapedash'],
  pieceperfect: ['https://www.y8.com/games/pieceperfect', 'https://playgama.com/game/pieceperfect'],
  slide: ['https://www.y8.com/games/slide_by_simplyshapedgames', 'https://simplyshapedgames.itch.io/slide'],
});
export const gameActionLinks = id => [googlePlayLinks[id], ...browserGameLinks[id]];

export const retainedModLinks = Object.freeze({
  'copycat-expansion': 'https://www.curseforge.com/minecraft/mc-mods/create-copycat-expansion',
  'the-witch-who-laughs': 'https://steamcommunity.com/sharedfiles/filedetails/?id=3559560048',
  'one-hit-survivors': 'https://steamcommunity.com/sharedfiles/filedetails/?id=3849388254',
});

// User-requested video-promotion removal applies only to the Games website.
// A company YouTube channel link is not a game showcase and remains allowed.
export function assertNoShowcaseMedia(content, context) {
  assert.doesNotMatch(content, /\bshowcase\b/i, `${context}: remove showcase calls to action and associated copy`);
  assert.doesNotMatch(content, /<video\b|<iframe\b[^>]*(?:youtube|youtu\.be|vimeo)/i, `${context}: no video showcase embeds`);
  assert.doesNotMatch(content, /(?:https?:)?\/\/(?:(?:www|m)\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch[/?#]|shorts\/|embed\/)|youtu\.be\/|(?:player\.)?vimeo\.com\/(?:video\/)?\d)/i, `${context}: no promotional video links`);
}

// The wording of the store buttons, in both languages. The link lists in src/content carry the same words.
export const storeLabels = Object.freeze({
  googlePlay: Object.freeze({ en: 'Get it on Google Play', fr: 'Disponible sur Google Play' }),
  steamWorkshop: Object.freeze({ en: 'Subscribe on Steam Workshop', fr: 'S\u2019abonner sur le Steam Workshop' }),
});
const literal = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const labelled = (href, label) => new RegExp(`<a\\b[^>]*\\bhref="${literal(href)}"[^>]*>\\s*${literal(label)}\\s*<`);

export function assertGameStoreActions(html, id, lang = 'en') {
  const workshop = retainedModLinks[id]?.includes('steamcommunity.com') ? retainedModLinks[id] : undefined;
  if (workshop) assert.match(html, labelled(workshop, storeLabels.steamWorkshop[lang]), `${id}: the Steam Workshop button must read "${storeLabels.steamWorkshop[lang]}"`);
  if (!googlePlayLinks[id]) return;
  const expected = gameActionLinks(id);
  const actions = html.match(/<div\b[^>]*\bclass="project-actions"[^>]*>([\s\S]*?)<\/div>/)?.[1];
  assert(actions, `${id}: the game detail page needs its Google Play action`);
  const hrefs = [...actions.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(match => match[1].replaceAll('&amp;', '&'));
  assert.deepEqual(hrefs, expected, `${id}: game detail actions are Google Play, then the published web versions`);
  assert.match(actions, labelled(googlePlayLinks[id], storeLabels.googlePlay[lang]), `${id}: the Google Play button must read "${storeLabels.googlePlay[lang]}"`);
}
