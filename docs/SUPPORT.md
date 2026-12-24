# Optional Patreon support

The `/support/` page is linked quietly from the site footer. It explains that
support is optional, existing public mods remain free, and memberships do not
promise a fixed release schedule or custom development. It links to the short address `/patreon/`, which Cloudflare redirects (302) to
the Patreon page. The target is set once, in `shortLinks` in
`scripts/cloudflare-pages.mjs`; the build writes the four redirect rules
(`/patreon`, `/patreon/`, `/fr/patreon`, `/fr/patreon/`) into `_redirects`.
The redirect only works on Cloudflare, not in the local preview. There are no
Patreon embeds, tracking scripts or third-party image requests.

## Asset provenance

- `public/support/patreon-symbol.png`: official Patreon symbol, unchanged,
  downloaded from the assets offered at `https://www.patreon.com/brand` on
  6 October 2026. Source:
  `https://c14.patreon.com/thumbnail_Patreon_Symbol_6fff9723d3.png`.
- `public/support/patreon-qr.svg`: generated locally with ReportLab
  `QrCodeWidget`, error correction M and four-module border. Encodes the
  same Patreon URL above. The page provides a regular link alongside the QR
  code and keeps a white background in both colour themes.

Keep prices and membership descriptions aligned with the live Patreon tiers.
Do not imply that supporting is required to download or use existing public mods.

## Reference impact

- Updated locally: Games footer, support page and local supporting assets.
- Existing game/mod names, downloads, journal records, metadata, family links,
  public contact addresses and game functionality remain unchanged.
- Parent and Sites repositories: this is Games-only optional support; no
  rebrand, shared creation description or shared asset change is introduced.
- Relevant mod-distribution listings and Patreon publication are handled by
  the coordinating Money task, separately from this website source change.
- Deployment is a separate action; a passing local build does not mean the
  public website has been updated.
