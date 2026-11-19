// LF-normalized native SVG digest keeps browser cache keys stable across platforms.
export const brandIconSourceSHA256 = '17b76935ac7561d5c83f6992a2cec19284f8b28d6650c68c3bd890b99085920c';
const prefix = `/brand/icons/ssg-navy-${brandIconSourceSHA256.slice(0, 12)}`;
export const brandIcons = Object.freeze({
  svg: `${prefix}.svg`, ico: `${prefix}.ico`, png96: `${prefix}-96.png`, apple: `${prefix}-apple.png`, png192: `${prefix}-192.png`, png512: `${prefix}-512.png`, manifest: `${prefix}.webmanifest`,
});
export const brandIconCopies = Object.freeze([
  ['favicon.svg', brandIcons.svg], ['favicon.ico', brandIcons.ico], ['favicon-96x96.png', brandIcons.png96], ['apple-touch-icon.png', brandIcons.apple], ['web-app-manifest-192x192.png', brandIcons.png192], ['web-app-manifest-512x512.png', brandIcons.png512], ['site.webmanifest', brandIcons.manifest],
]);
