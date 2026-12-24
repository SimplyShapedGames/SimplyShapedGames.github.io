# SimplyShapedGames website

The redesigned site is an Astro static game-development services website for Cloudflare Pages. It uses the original Games logo and artwork, self-hosted Fredoka/Nunito fonts, light/dark themes and Markdown content. No backend, database, paid hosting or external font request is needed. The current Games-only catalogue and migration boundaries are specified in [GAMES-SITE-SPLIT.md](GAMES-SITE-SPLIT.md); wider portfolio-editing notes below are historical context, not permission to add non-game content back to this activity site.

## Theme surfaces

The decorative blue remains `#3c82f6`, with `#3068c5` as its companion. Day-mode filled controls keep dark labels on primary blue. Night-mode filled controls use white labels on companion blue (5.37:1 contrast), with a `#244e94` underlay. Keep these semantic action colours through hover, keyboard focus and press states; neutral secondary controls retain their neutral pairing.

The large original homepage logo uses a black canvas with white lettering in day mode and a white canvas with black lettering at night. Inversion is scoped only to the original monochrome logo image, never the featured PiecePerfect artwork. Its caption follows the poster's own colours. These rules are protected by `scripts/test-services-visual-system.mjs`.

## Work locally

Use Node.js 24 and pnpm 11.19.0 (pinned in package.json).

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm check
pnpm test
pnpm build
```

The build creates `dist/`; the build check validates local links, game/mod coverage, retained post URLs, RSS, policy anchors, fonts, CNAME and the unchanged app-ads.txt/game-policy sources. It also verifies the exact merged migration redirects, Cloudflare security/preview headers, canonical, robots, the two custom 404 pages, French typography on the French pages and dashboard upload limits. It is not a browser or external-service availability test.

With the local server running, also run `pnpm verify:preview` (default `http://127.0.0.1:4321/`). This separately checks actual served category counts, every project, gallery counts, journal, search entries, privacy content, RSS and image responses. A successful build or HTTP 200 alone does not prove the live preview has loaded its collections. For a different local port, run `node scripts/verify-preview.mjs http://127.0.0.1:PORT/`.

If collections are first added while Astro 7.3.1 is already running, fully stop and restart the dev process. Its hot restart can leave the content layer uninitialized, showing zero creations despite a complete build. For a background server use `pnpm exec astro dev stop`, then `pnpm dev --background`. The regression test simulates that empty HTTP 200 response to ensure the live check rejects it. No application-content workaround is needed after a full restart.

## Add a creation

Copy an entry in `src/content/projects/` to a new slug-named Markdown file. Its filename becomes `/projects/your-slug/`. Required fields are title, category, status, summary, role and order. Categories shown on this site: `games`, `mods`, `game-design`. The schema also accepts `websites` and `design`, for the entries that now live on the parent portfolio. Statuses: `Released`, `In development`, `Ongoing maintenance`, `Completed`.

Optional fields: platforms, technologies, kind, cover, icon, imageNote, gallery, links, related, featured and published. `kind` is the short label shown under a mod's name on the home and category lists (for example `Left 4 Dead 2 mutation`); write it in the language of the content file. Keep unpublished ideas and their artwork outside the public source folders, in the ignored `.private/` folder. `published: false` and `In development` are excluded from every page and search, but hiding a record alone is not sufficient privacy if its source is committed to a public repository. `featured` is kept so the content files stay identical to the parent portfolio's copies; this site does not read it. The Markdown below the metadata becomes the project description.

Store approved public artwork in `src/assets/projects/` and import it with a short key in `src/lib/art.ts`. Set the entry's `cover` to that key, and `icon` to the original square icon when available. The image selector chooses the closest available proportions. Website covers are real page screenshots without device frames; do not substitute generated screenshots or artwork for the real site. Never import private draft assets into this shared artwork map.

For a gallery, add `gallery` entries with an `image` key from `src/lib/art.ts`, descriptive `alt` text and an accurate `caption`. Screenshots, concept images and 3D renders must be distinguished in the caption. The site generates appropriately sized WebP previews and larger views automatically; no browser script or carousel is required. A 16:9 picture gets a 16:9 frame by itself, and other shapes keep the standard frame, so nothing is cropped. Gallery counts and local image links are checked during the build.

Each published entry automatically appears on the home page, its category, search and its own detail page. Keep related IDs valid. Sort order is numeric and shared across the site.

## Journal and existing URLs

### Shared references across SimplyShaped sites

A shared creation has the same name, current summary, status, platforms, role,
store links, approved source artwork and gallery captions on SimplyShaped and
SimplyShapedGames. Keep their shared journal entries aligned too, preserving
dated history, release-specific links and immutable identifiers. Category scope,
brand colours, local navigation and service calls to action may differ because
the sites have different roles. Translations should convey the same facts;
localized external destinations should follow the selected language.

The three-site family is one in-house website project, not three client
commissions. Its shared role descriptions and current screenshots must stay
aligned in SS and SSS. Gymboree remains a separate existing-site maintenance
reference. Public contact aliases remain distinct for each activity.

After building all three repositories, run from Games:

```sh
pnpm verify:shared --portfolio "PATH_TO_SIMPLYSHAPED" --sites "PATH_TO_SIMPLYSHAPEDSITES"
```

This read-only cross-repository check reports content or artwork drift and
checks the built family references. It never copies content, deploys a site or
renames account identities. It is separate from each site's independent build;
do not introduce imports into another repository or include private source in
a public deployment just to share content. Passing it does not prove live
publication or replace browser checks.

Keep adding posts to `_posts/YYYY-MM-DD-Title.md`. The three original Android game posts keep their dated filenames and URLs; their titles, subtitles and copy were rewritten on 5 September 2026 to match the journal's editorial voice. Slide's unavailable iOS listing is no longer advertised. `related_projects` links posts to project slugs. The journal, tags and RSS are generated from those files.

Retained game posts use original-case canonical URLs. Linux can generate both case variants; Windows may store only one physical directory. Cloudflare `_redirects` therefore appends explicit lowercase-to-canonical rules for the six retained posts, twelve for the English journal and twelve for the French one, keeping Windows-built uploads compatible. It also appends the four short-link rules for `/patreon`. The thirty existing non-game redirects to SimplyShaped remain unchanged. No game privacy or advertising redirect is permitted.

`/aboutme/`, `/privacypolicy/`, `/tags/`, their `.html` aliases, `/feed.xml`, `/app-ads.txt`, the six legacy images under `/assets/img/` (listed in `astro.config.mjs`) and the custom domain are retained. The root privacy policy remains the source; its opening game examples now list released titles only, with the terms otherwise unchanged. The domain and advertising file remain root sources and are copied without modification. Generated copies in `public/` are ignored by Git.

The old Jekyll theme sources (layouts, includes, styles, scripts, demo images and the old RSS template) were removed in December 2026; they remain in the Git history. Astro builds only `src/`, the selected content collections and `public/`. The theme's LICENSE remains in place. Do not put a `feed.xml` file at the repository root: Vite would serve it in development instead of the Astro `/feed.xml` endpoint.

## French pages

Every page exists in English at the root and in French under `/fr/`. Most files in `src/pages/fr/` only load the matching root page, so a page is written once. French text comes from four places:

- `src/lib/fr.ts` maps the English interface text to French. A missing entry shows the English text.
- `src/content/projects-fr/` and `_posts-fr/` hold the French version of each creation and journal post, under the same file name as the English one.
- Longer passages (About, Contact, Support, the privacy and legal pages) are written in both languages inside the page file.
- French image descriptions are built in `src/lib/i18n.ts` in French word order ("Icône du jeu ShapeDash", "Couverture du document Void Voyagers"). Journal tags keep their English name in addresses; `frTags` in `src/lib/fr.ts` gives the label shown on French pages.

French typography is applied by the site, so text in `fr.ts` and in the French Markdown files can be typed with a plain apostrophe and plain spaces. `src/lib/french-typography.mjs` turns `'` inside a word into `’` and puts a narrow no-break space before `; ! ?` and a no-break space before a colon, inside « » and between a number and `€`, `%` or `Mo`. It leaves code, addresses, times such as 10:00 and text marked `lang="en"` alone. French text typed directly in a page file is not converted: type `’` there, `&nbsp;` before a colon and `&#8239;` before `; ! ?`. The build check reads every built page under `/fr/` and fails on a plain space before `; : ! ?` or a straight apostrophe inside a word (`scripts/french-text-guard.mjs`).

Write file sizes the French way in the French files (`5,5 Mo`); the build compares them with the English ones.

There is one "page not found" page per language: `404.html` in English and `fr/404.html` in French. Cloudflare Pages answers a missing address with the nearest `404.html` up the folder tree, so a missing address under `/fr/` gets the French page. Astro builds the French one as `fr/404/index.html`; the build step in `astro.config.mjs` moves it to `fr/404.html`. Both are kept out of the sitemap and sent with `noindex`.

## Publish when approved

The intended provider setup matches SimplyShapedSites: GitHub source, Cloudflare Pages Direct Upload, Squarespace domain registration and Cloudflare DNS. The existing SimplyShapedGames/SimplyShapedGames.github.io repository remains the intended Games source destination. Do not publish this replacement through its old GitHub Pages workflow or replace the live site before the coordinated cutover.

The updated workflow checks and produces a downloadable `simplyshapedgames-cloudflare-pages-<commit>` ZIP of the public `dist/` output only. It has read-only repository permissions and no deployment job, API token or account binding. Local `pnpm package:cloudflare` reruns complete output checks and creates a byte-verified `validation/cloudflare-pages/release-*/site/` folder plus a separate private manifest. Upload only the `site` folder or the checked CI artifact, never the source checkout.

Follow [the Cloudflare Pages cutover guide](CLOUDFLARE-PAGES.md). Preview the new Games site first, verify the SimplyShaped parent is live for all thirty non-game migration destinations, preserve DNS mail records and rollback evidence, then change only the verified domain mappings. Retained CNAME/.nojekyll files are compatibility artifacts, not Cloudflare configuration.

No account, repository setting, source visibility, DNS record or public deployment is changed by these scripts.
