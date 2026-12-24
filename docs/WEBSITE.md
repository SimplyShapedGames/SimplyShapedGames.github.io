# SimplyShapedGames website

The site is an Astro static website for Cloudflare Pages, about the games, mods and game design documents of SimplyShapedGames. It uses the original Games logo and artwork, three self-hosted fonts (Chewy for headings, Caveat Brush for the handwritten notes, Nunito for text), light and dark themes and Markdown content. No backend, database, paid hosting or external font request is needed. What belongs on this site is set out in [GAMES-SITE-SPLIT.md](GAMES-SITE-SPLIT.md).

## Theme surfaces

The colours are set once per theme at the top of `src/styles/playroom.css`. The day theme is dark ink (`#102740`) on warm paper (`#fff5df`); the night theme is cream ink (`#fff3d8`) on dark paper (`#25231f`). Filled buttons are yellow (`#ffd43d`) in both themes, with dark labels. Keep these colours through hover, keyboard focus and press states; secondary buttons use the surface colour with the ink colour.

The home page opens on one wide picture of floating islands, one island per game or mod, in a day and a night version (`public/decor/playroom/`). The picture is decoration, so it has no text alternative; the same games are listed with links right below it. The test "active Playroom paper, links and filled actions retain AA text contrast in both themes" in `scripts/test-services-visual-system.mjs` reads the colours from the style sheet and fails if text, links, button labels or form borders lose their contrast.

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

A new entry is public only when its file name is also added to the lists that decide what the site shows: `gameProjectIds` or `gameDesignProjectIds` in `src/lib/catalogue.ts`, and the same lists in `scripts/site-contract.mjs`, which the tests and the build check use. An entry in the lists then appears on the home page, its category, the search and its own page. Keep related IDs valid. Sort order is numeric and shared across the site.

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

Keep adding posts to `_posts/YYYY-MM-DD-Title.md`. The three original Android game posts keep their dated filenames and URLs; their titles, subtitles and copy were rewritten on 5 September 2026 to match the journal's editorial voice. Slide's unavailable iOS listing is no longer advertised. `related_projects` links posts to project slugs. The journal, tags and RSS are generated from those files. A new post is public only when its file name is also added to `gamePostIds` in `src/lib/catalogue.ts` and to the list of posts in `scripts/site-contract.mjs`.

Retained game posts use original-case canonical URLs. Linux can generate both case variants; Windows may store only one physical directory. Cloudflare `_redirects` therefore appends explicit lowercase-to-canonical rules for the six retained posts, twelve for the English journal and twelve for the French one, keeping Windows-built uploads compatible. It also appends the four short-link rules for `/patreon` and three rules for the old `.html` addresses (next paragraph), 31 rules in all. The thirty existing non-game redirects to SimplyShaped remain unchanged. No game privacy or advertising redirect is permitted.

`/aboutme/`, `/privacypolicy/`, `/tags/`, `/feed.xml`, `/app-ads.txt`, the six legacy images under `/assets/img/` (listed in `astro.config.mjs`) and the custom domain are retained. The old addresses `/aboutme.html`, `/privacypolicy.html` and `/tags.html` answer with a permanent redirect to the same page without `.html`; the build no longer writes a second copy of those pages. The root privacy policy remains the source; its opening game examples now list released titles only, with the terms otherwise unchanged. The domain and advertising file remain root sources and are copied without modification. Generated copies in `public/` are ignored by Git.

The old Jekyll theme sources (layouts, includes, styles, scripts, demo images and the old RSS template) were removed in December 2026; they remain in the Git history. Astro builds only `src/`, the selected content collections and `public/`. The theme's LICENSE remains in place. Do not put a `feed.xml` file at the repository root: Vite would serve it in development instead of the Astro `/feed.xml` endpoint.

## French pages

Every page exists in English at the root and in French under `/fr/`. Most files in `src/pages/fr/` only load the matching root page, so a page is written once. French text comes from four places:

- `src/lib/fr.ts` maps the English interface text to French. A missing entry stops the build with the text that needs a French version, and a test fails on an entry that no page uses any more.
- `src/content/projects-fr/` and `_posts-fr/` hold the French version of each creation and journal post, under the same file name as the English one.
- Longer passages (About, Contact, Support, the privacy and legal pages) are written in both languages inside the page file.
- French image descriptions are built in `src/lib/i18n.ts` in French word order ("Icône du jeu ShapeDash", "Couverture du document Void Voyagers"). Journal tags keep their English name in addresses; `frTags` in `src/lib/fr.ts` gives the label shown on French pages.

French typography is applied by the site, so text in `fr.ts` and in the French Markdown files can be typed with a plain apostrophe and plain spaces. `src/lib/french-typography.mjs` turns `'` inside a word into `’` and puts a narrow no-break space before `; ! ?` and a no-break space before a colon, inside « » and between a number and `€`, `%` or `Mo`. It leaves code, addresses, times such as 10:00 and text marked `lang="en"` alone. French text typed directly in a page file is not converted: type `’` there, `&nbsp;` before a colon and `&#8239;` before `; ! ?`. The build check reads every built page under `/fr/` and fails on a plain space before `; : ! ?` or a straight apostrophe inside a word (`scripts/french-text-guard.mjs`).

Write file sizes the French way in the French files (`5,5 Mo`); the build compares them with the English ones.

There is one "page not found" page per language: `404.html` in English and `fr/404.html` in French. Cloudflare Pages answers a missing address with the nearest `404.html` up the folder tree, so a missing address under `/fr/` gets the French page. Astro builds the French one as `fr/404/index.html`; the build step in `astro.config.mjs` moves it to `fr/404.html`. Both are kept out of the sitemap and sent with `noindex`.

## Publish when approved

The site is hosted on Cloudflare Pages and uploaded by hand (Direct Upload); GitHub stores the source. The old GitHub Pages workflow is gone and must not be brought back.

The workflow checks the site and produces a downloadable `simplyshapedgames-cloudflare-pages-<commit>` ZIP of the public `dist/` output only. It has read-only repository permissions and no deployment job, API token or account binding. Local `pnpm package:cloudflare` reruns the output checks and creates a byte-verified `validation/cloudflare-pages/release-*/site/` folder with a manifest next to it. Upload only the `site` folder or the checked CI artifact, never the source checkout.

Follow [the Cloudflare Pages guide](CLOUDFLARE-PAGES.md): upload to a preview first, run its checks, then publish. Retained CNAME/.nojekyll files are compatibility artifacts, not Cloudflare configuration.

No account, repository setting, source visibility, DNS record or public deployment is changed by these scripts.
