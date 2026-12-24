# SimplyShapedGames on Cloudflare Pages

The site is a static Astro build served by Cloudflare Pages under `simplyshapedgames.fr`. It is uploaded by hand (Pages Direct Upload). GitHub stores the source; the workflow there checks and packages the site but cannot deploy it. Nothing in this repository changes an account, a DNS record or the live site.

## Make a checked upload

With Node 24 and pnpm 11.19.0:

```text
pnpm check
pnpm test
pnpm build
pnpm package:cloudflare
```

`pnpm build` runs `scripts/verify-build.mjs` and `scripts/cloudflare-pages.mjs verify` on the output. Packaging writes a new `validation/cloudflare-pages/release-*/site/` folder (ignored by Git) with a manifest of per-file hashes next to it. Upload only the `site` folder. The script refuses symlinks and source or runtime files, and enforces the dashboard's limits of 1,000 files and 25 MiB a file.

The **Website checks and Cloudflare Pages package** workflow offers the same output as a ZIP named `simplyshapedgames-cloudflare-pages-<commit>`, with `_headers`, `_redirects` and `404.html` at its root. Use the artifact of a reviewed, successful run only. The workflow has read-only permissions and no deployment credential.

The dashboard accepts a folder or a ZIP. A Direct Upload project cannot later be switched to Git integration. See [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/).

## What must keep working

- The twelve project pages and the six journal posts, with their artwork, store and download links and package names.
- `public/_redirects`: the thirty redirects to simplyshaped.fr for the pages that moved there, kept unchanged. There is no catch-all redirect and no redirect of the app-ads file.
- `privacypolicy.md`, the game-service policy, letter for letter (SHA-256 `44fe362eeee849b99113e3312507b20570010cfa810a030b66a54adf9e2728f0`). The page around it adds a separate section about the website itself.
- `/privacypolicy/` and its deletion anchor `#request-user-data-deletion`. The old address `/privacypolicy.html` answers with a permanent redirect to `/privacypolicy/`, anchor kept by the browser.
- `app-ads.txt`, with SHA-256 `2b7a6e481379ccf43e1ee55b371f6c6f1f462433d207623220d7fe14e1417e0a` as stored in Git and built by the workflow (LF line endings) and `c8416c30c433882be806e11fbcf981d4b607f4c710c5962155f50fff458afa71` in a Windows checkout (CRLF). One seller ID was corrected on 24 December 2026: the sharethrough.com line carried a 17-character ID, `d53b998a7bd4ecd12`, where the ad network's published list has `d53b998a7bd4ecd2`.
- Both RSS feeds and the six old image addresses under `/assets/img/`.
- Pages on the custom domain can be indexed. Every `pages.dev` address is sent with `noindex`. That is not access control: upload only public material.

## Redirects the build adds

`dist/_redirects` is the thirty migration redirects followed by 31 rules written by the build (`scripts/cloudflare-pages.mjs`), 61 in all:

- 24 lowercase journal addresses, twelve in English and the same twelve under `/fr/`, each sent to the address with its original capitals. Linux can serve both spellings, a Windows-built upload only one, so the rule is explicit.
- 4 temporary (302) short links: `/patreon` and `/fr/patreon`, with and without a trailing slash, go to the Patreon page. The target is set in `src/lib/short-links.mjs`.
- 3 permanent redirects for the old `.html` addresses: `/aboutme.html`, `/privacypolicy.html` and `/tags.html` go to the same page without `.html`. The build no longer writes `.html` copies of those pages, and the check fails if one appears.

The local preview does not run `_redirects`. Check them on a Cloudflare preview deployment.

## Headers

`public/_headers`, checked by `scripts/cloudflare-pages.mjs verify` and its test:

- Security headers on every response: `Strict-Transport-Security: max-age=31536000`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and a short `Content-Security-Policy` (`base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'`). The policy has no `script-src` or `style-src`, so the inline scripts and styles keep working.
- Pages revalidate on every visit (`Cache-Control: no-cache, must-revalidate`). The rules name the English and the French addresses: `/`, `/:page`, `/projects/:project` and the same under `/fr/`, each with and without a trailing slash, plus `/*/index.html`.
- `/_astro/*`, `/fonts/*`, `/decor/*` and `/brand/*` are cached for one year as `immutable`. Astro puts a content hash in every `/_astro/` file name. The other three folders have fixed file names, so every address that points into them carries a version (`?v=20261223`). When a file in one of them changes, change the version in every place that names it; the build check fails on an address without one.
- Fonts, icons, the web manifest, both RSS feeds, `CNAME` and `.nojekyll` get an explicit `Content-Type`.

## Checks after an upload

Upload to a preview deployment first and check there, then on the custom domain:

1. The home page, each category (12 in all: 4 games, 3 mods, 5 game design documents), every project page, the six posts, the contact draft (it must not send anything by itself), the privacy page and its deletion anchor, in both languages and both colour themes, on a phone and a desktop width.
2. A missing address answers 404 with the English page, and one under `/fr/` with the French page. There are two "page not found" pages, `404.html` and `fr/404.html`; Cloudflare serves the nearest one up the folder tree, and both are sent with `noindex`.
3. Headers: `curl -sI` on a page, a `.woff2` file, a file under `/decor/`, `/favicon.ico`, `/feed.xml` and `/fr/feed.xml`. Cloudflare runs redirects before headers, so read the cache header of the final response.
4. Redirects: one lowercase journal address, `/patreon`, `/privacypolicy.html`, and the thirty addresses that go to simplyshaped.fr.
5. `/app-ads.txt` matches the file in the repository byte for byte.
6. Keep the previous deployment until these checks pass. If something is wrong, roll back to it in the dashboard.

See [Cloudflare headers](https://developers.cloudflare.com/pages/configuration/headers/) and [how Pages serves pages and 404s](https://developers.cloudflare.com/pages/configuration/serving-pages/).

These source and build checks do not prove what the live site does, and a working `mailto:` link does not prove that mail arrives. Check both on the real domain.

## Differences added by Cloudflare

The live `https://simplyshapedgames.fr/robots.txt` is longer than `public/robots.txt` (about 2.7 KB against 80 bytes). Cloudflare's managed robots.txt setting puts its own block in front of the file from this repository: a `Content-Signal` line and `Disallow: /` rules for AI crawlers such as GPTBot, ClaudeBot, CCBot, Google-Extended, GoogleOther, Baiduspider and PetalBot. This difference is expected. To change those extra rules, use the Cloudflare dashboard, not this repository.

Cloudflare's Email Address Obfuscation also rewrites e-mail links in the live HTML. Every address in the pages is wrapped in `<!--email_off-->` and `<!--/email_off-->` so it stays readable without JavaScript, and `scripts/verify-build.mjs` fails on an address outside such a block. After an upload, check that the live contact page does not contain `/cdn-cgi/l/email-protection`.
