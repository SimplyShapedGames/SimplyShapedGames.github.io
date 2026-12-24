# What belongs on the Games site

simplyshapedgames.fr is the games and mods site of the SimplyShaped family. The full creative portfolio is at simplyshaped.fr and website services are at simplyshapedsites.fr. The split was made in September 2026.

## On this site

- Twelve project pages: four released games, three mods and five game design documents. The lists are in [CATALOGUE.md](CATALOGUE.md).
- Six journal posts about those games and mods, at their original dated addresses.
- The home page, the three category pages, About, Contact, the journal, tags, search, the support page, the privacy policy and the legal notice. Every page exists in English and in French under `/fr/`.
- The Contact page has a brief builder that runs in the browser only. It prepares an e-mail draft; it never sends anything to a server.

No fixed price, invented figure, guarantee, client name or unreleased project is shown.

## Moved to simplyshaped.fr

Four projects (two websites and two design adaptations), four journal posts and the `websites`, `design` and `graphic-design` categories. Their old addresses answer with thirty exact permanent redirects, kept unchanged in `public/_redirects`. There is no catch-all redirect.

## The lists that decide what is public

A project or post is public only when its name is in these lists, so adding a Markdown file is not enough:

- `src/lib/catalogue.ts`: `gameProjectIds`, `gameDesignProjectIds` and `gamePostIds`, read when the pages are built.
- `scripts/site-contract.mjs`: the same names again, with the hashes of the original PDFs, the privacy policy source and `app-ads.txt`. The tests and the build check compare the built site with them.

## Files that must not change

- `privacypolicy.md`, the game-service policy, is kept letter for letter (hash check).
- `app-ads.txt` is kept as it is. One seller ID was corrected on 24 December 2026 (see [CLOUDFLARE-PAGES.md](CLOUDFLARE-PAGES.md)).
- The store links, Android package names, artwork and dated post addresses of the games.

## Checks

    pnpm check
    pnpm test
    pnpm build

`pnpm build` also runs `scripts/verify-build.mjs` and `scripts/cloudflare-pages.mjs verify` on the output. The local preview does not apply `_redirects` or `_headers`: those need a Cloudflare preview deployment. The GitHub workflow checks and packages only; it cannot deploy.
