// Short links to pages outside the site, used on the site itself and in outside profiles.
// To repoint one, change its address here: the build writes the redirect rules (scripts/cloudflare-pages.mjs)
// and the home page lists the same address as an official profile.
export const shortLinks = { patreon: 'https://www.patreon.com/cw/SimplyShapedGames' };
// The public address of a short link, as printed on the site and held by its QR code.
export const shortLinkUrl = name => `https://simplyshapedgames.fr/${name}/`;
