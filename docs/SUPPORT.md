# Support page and Patreon

The `/support/` page is linked quietly from the site footer. It says that the games and mods are free, that the source files are on Patreon, and that membership does not promise a release schedule or custom work. There are no Patreon embeds, tracking scripts or third-party image requests.

## The short link

Every Patreon link on the site goes to the short address `/patreon/`, which Cloudflare redirects (302) to the Patreon page. The target is set once, in `shortLinks` in `src/lib/short-links.mjs`. The build writes the four redirect rules (`/patreon`, `/patreon/`, `/fr/patreon`, `/fr/patreon/`) into `_redirects` (`scripts/cloudflare-pages.mjs`). The redirect only works on Cloudflare, not in the local preview.

The support page prints the short address (`simplyshapedgames.fr/patreon`) and its QR code holds the same address, so repointing the short link moves both. A test reads the QR code file and fails if it holds anything else.

## Files

- `public/support/patreon-symbol.png`: official Patreon symbol, unchanged, downloaded from the assets offered at `https://www.patreon.com/brand` on 6 October 2026. Source: `https://c14.patreon.com/thumbnail_Patreon_Symbol_6fff9723d3.png`.
- `public/support/patreon-qr.svg`: made with the Python library segno (error correction M, a two-module white border, 8 pixels a module, black on white). It holds `https://simplyshapedgames.fr/patreon/`. To make it again: `segno.make(address, error='m', micro=False, boost_error=False)`, saved with `scale=8, border=2, light='#fff', dark='#000', svgclass='segno', lineclass='qrline'`, then add `viewBox="0 0 264 264"` next to the width and height. The page keeps a white background behind it in both colour themes and gives a normal link next to it.

Keep the prices and membership descriptions on the page in step with the Patreon tiers. Do not imply that paying is needed to download or use the public mods.
