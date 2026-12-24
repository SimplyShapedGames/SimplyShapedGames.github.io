# SimplyShapedGames: Cloudflare Pages cutover

This is an implementation/checklist, not a deployment receipt. No command below changes an account, DNS record or production website unless the separate manual upload/cutover is explicitly performed.

## Verified local checkpoint, 12 September 2026

- Prepared source before the cache-parity change: `d68acb691a0181239e12b4ab39f4fc5513f2e444`, authored with the Games identity. The source was not pushed and the new site was not published at that checkpoint.
- Preserved pre-cache package: `validation/cloudflare-pages/release-dB48Ub/site/`, 150 files / 37,870,591 bytes; adjacent manifest SHA-256 `1db84d0473de1adbde15f1c9797419ffb1fdccc10caeefa2b4602967b9882dd1`.
- The original public Games portfolio remains the rollback/live source until the new Games deployment is checked and its cutover is completed. Building a candidate is not publication.
- The parent portfolio is verified on `https://simplyshaped.pages.dev/` at deployment `6ad7997e`, with its final approved family logo. The parent domain was purchased; its custom-domain/DNS cutover remained pending in the authoritative private `DOMAIN-HANDOFF.md`. Consult that handoff for subsequent external progress.

## Intended provider mapping

The checked 12 September cache-parity candidate is `validation/cloudflare-pages/release-RR5Xe4/site/`, with 150 files / 37,871,136 bytes and adjacent manifest SHA-256 `70208e24c8d77ede77297ffd89c6fa2e73796b0e3ee6fb17888ec9ffc0d5d928`. Every packaged file was independently rehashed. A complete comparison with `release-dB48Ub` proves **only `_headers` changed**; approved HTML, styles, fonts, artwork, redirects and public metadata remain byte-identical.

Validation passed: 32 unit tests, zero Astro diagnostics, static build and public-link checks, and the explicit private-reference audit (5 private projects / 165 private artwork names). All 63 actual HTML request forms match exactly one cache rule; all 90 fingerprinted assets retain default caching. This is not a new browser sign-off or live deployment claim. Verify actual Cloudflare headers after upload.

Match the related SimplyShapedSites task's confirmed setup: **manual Cloudflare Pages Direct Upload**, Squarespace registrar, Cloudflare authoritative DNS, and GitHub as source storage rather than the public host. SSS uses the Pages project `simplyshapedsites`, no Git connection/automatic workflow, and both apex/www custom domains with HTTPS, apex canonical and no www redirect. Its latest handoff superseded the earlier parked-domain response; verify current live state again before copying account settings.

Current SSS source is clean at `21828a41`. A public check on 12 September at 21:03 UTC confirmed apex and www HTTPS responses, the four shared security headers, explicit navigation revalidation (`Cache-Control: no-cache, must-revalidate`) and noindex on its Pages hostname. This site's `_headers` now uses the same revalidation policy with additional Astro trailing-slash/project paths. Fingerprinted `/_astro/*` and nested artwork retain default caching. Do not copy another site's account IDs, mail records or DNSSEC state.

For Games:

- Public domain remains `simplyshapedgames.fr`; add/retain www as a separate Pages custom domain, with the same apex canonical and no www redirect.
- Source destination remains the existing `SimplyShapedGames/SimplyShapedGames.github.io` repository, under the owner's Games GitHub account. Verify the actual authenticated GitHub owner/session and desired private-source visibility before writing. Do not change repository visibility or disable the old live deployment before the replacement is verified.
- The new **Games Cloudflare Pages account/project identifier and zone mapping are not yet verified**. Do not reuse the Sites/parent project or invent IDs. Registrar remains Squarespace; this is not a Workers application, GitHub Pages deployment or OpenAI Sites deployment.
- The parent portfolio at `simplyshaped.fr` must work before enabling the Games migration redirects. SimplyShapedSites remains separate and unchanged.

## Produce a checked static upload

For a normally installed checkout with Node 24 and pnpm 11.19.0:

```text
pnpm check
pnpm test
pnpm build
pnpm package:cloudflare
```

In this staged Windows snapshot, avoid the environment's automatic pnpm install fallback and use the existing ancestor dependencies instead:

```text
node ../../../node_modules/astro/bin/astro.mjs check
node --test scripts/test-interactions.mjs scripts/test-preview.mjs scripts/test-cloudflare-pages.mjs
node ../../../node_modules/astro/bin/astro.mjs build
node scripts/verify-build.mjs
node scripts/cloudflare-pages.mjs verify
node scripts/cloudflare-pages.mjs package
```

Set `SS_PRIVATE_REFERENCE_ROOT` to the original checkout's `.private` directory for the private-reference audit. Do not copy private assets into the staged source or upload.

Packaging creates a new `validation/cloudflare-pages/release-*/site/` folder. Upload **only the site folder**. Keep the adjacent `release-manifest.json` privately for its per-file SHA-256 values and rollback evidence. The script checks the complete static output, refuses symlinks/private source/runtime files, preserves previous releases and verifies copied bytes. It enforces Cloudflare dashboard Direct Upload's current 1,000-file and 25 MiB-per-file limits rather than silently dropping artwork.

The **Website checks and Cloudflare Pages package** workflow also offers a ZIP named `simplyshapedgames-cloudflare-pages-<commit>`. It contains the public output at its root, including `_headers`, `_redirects`, `404.html`, `.nojekyll`, images and other static files. No `dist` wrapper or source repository is needed. Only use the artifact from the reviewed successful run. The workflow has read-only permissions and no deployment credential/job.

Dashboard Direct Upload accepts a folder or ZIP. Direct Upload cannot later be switched to Git integration on that same Pages project, so confirm that intentional SSS parity before creating it. [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/).

## Preserved Games contracts

- All approved game, mod and game-design projects (five in September 2026, twelve since December 2026) and six retained journal posts stay on the Games domain, with their artwork, store/download links and package IDs.
- `public/_redirects` retains the **original thirty** non-game project/category/post redirects byte-for-byte. The build appends **twelve** lowercase-to-original-case game-post aliases to `dist/_redirects` (since December 2026 also the same twelve under `/fr/` and four `/patreon` short links, see the last section). Exact output checks prevent omissions, collisions or accidental cross-domain redirection of retained posts. No catch-all, www, privacy or app-ads redirect is introduced.
- `privacypolicy.md` keeps its terms, with SHA-256 `f869ba011afde23f666c905211c80d34cf9d38fc5256cf1999760d8ededea38b`. Three spellings were corrected on 24 December 2026, the same way as on the parent portfolio: the name written "SimplyShapedGames" in one word, the date written "5 September 2026" and "analysing".
- `app-ads.txt` keeps its contents, with SHA-256 `2b7a6e481379ccf43e1ee55b371f6c6f1f462433d207623220d7fe14e1417e0a` for the file as stored in Git and built by the workflow (LF line endings) and `c8416c30c433882be806e11fbcf981d4b607f4c710c5962155f50fff458afa71` for a Windows checkout (CRLF). One seller ID was corrected on 24 December 2026: the sharethrough.com line carried a 17-character ID, `d53b998a7bd4ecd12`, where the ad network's published list has `d53b998a7bd4ecd2`.
- `/privacypolicy/`, `/privacypolicy.html`, `#request-user-data-deletion`, `/app-ads.txt`, RSS and legacy image URLs continue locally. A separate section in the privacy page wrapper describes website hosting and the browser-only email-draft workflow without editing the game-service policy source.
- Ordinary custom-domain pages remain indexable. Both standard and branch/hash `pages.dev` addresses get noindex, with the SSS security-header baseline. Existing robots, canonical metadata, sitemap and real custom 404 are preserved. Noindex is not access control; only approved public material may be uploaded.

## Cutover checklist

1. Record the actual Games GitHub owner/repository, Cloudflare account/new Pages project, production branch, zone, Squarespace domain and current live host. Save the old source/deployment and DNS export for rollback; no broad deletion, repository transfer or visibility change.
2. In the correct account, choose **Pages Direct Upload**, not Workers. Upload the checked artifact to a preview first. Record the exact URL and deployment identifier. Do not infer success from a generic HTTP 200 or a placeholder.
3. Inspect actual SSG content, desktop/mobile layouts, themes, navigation, filters (12 All / 4 Games / 3 Mods / 5 Game design in December 2026), project pages, six game stories, contact draft creation and privacy/data deletion. Verify the draft is not sent automatically and the contact address has a separate delivery test.
4. On the Cloudflare preview, verify 404 status for an absent path, security and noindex response headers, each lower-case game-post alias, all thirty parent migration routes, assets and canonical URLs. Astro's local preview does not execute Cloudflare routing rules. [Cloudflare headers](https://developers.cloudflare.com/pages/configuration/headers/) and [route/404 behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/).
5. Confirm all parent redirect destinations already work at `simplyshaped.fr`. Keep the old Games host available while publishing the verified artifact to the correct Pages production project.
6. Before changing DNS authority, export every record and preserve MX, SPF, DKIM, DMARC, service/ownership TXT and CNAME, CAA and relevant DNSSEC/DS configuration. Use the exact nameservers assigned to the Games zone, not a guessed copy of SSS's pair. Coordinate DNSSEC so the authority change does not break resolution.
7. Add apex and www to this exact Games Pages project's Custom domains. Follow its verified targets and certificate state before replacing only conflicting web/parking records. Keep registrar and all mail services. [Cloudflare custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/).
8. Verify apex/www serve the real approved Games site over valid HTTPS, canonical uses the Games apex, ordinary pages do not inherit noindex, and Pages previews still do. Verify explicit navigation/root-file revalidation and normal caching for fingerprinted/nested assets. Keep SSS-equivalent no-www-redirect behavior; do not add unrelated Worker, dashboard cache or security rules. Cloudflare processes redirects before headers, so check cache headers on the final document response.
9. Verify live `/app-ads.txt` byte-for-byte, both privacy URL forms and deletion anchor, every project page, all six canonical/lowercase stories, RSS, static images, all thirty parent routes and a genuine 404. Check the parent/Sites family links and actual email receipt separately. Then confirm the coordinated source replacement with the owner.
10. Retain the former working deployment and DNS values until checks are complete. If website, certificates, routes or mail regress, stop further switches and restore only the recorded web mapping or prior deployment. Do not remove the domains, source repositories or historical evidence.

## Mail and verification limits

The established Games contact is `stormeckhart@simplyshapedgames.fr`; its syntax and mailto behavior do not prove inbox operation. Preserve this domain's own mail records, not a copy of SSS's records. SSS's known forwarding uses Squarespace/Mailgun, not Cloudflare Email Routing, and its actual receipt remained unconfirmed in the related task. Do not advertise new aliases or claim mail testing from configuration alone.

These source/build checks do not establish account ownership, actual Cloudflare deployment behavior, browser sign-off or email delivery. No account IDs or API secrets are included. Public-hosting completion requires the checks above on the actual custom domain.

## Later changes to headers and robots.txt (December 2026)

The sections above describe the September 2026 cutover. Since then:

- `public/_headers` also sends `Strict-Transport-Security: max-age=31536000` and a short `Content-Security-Policy` (`base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'`) on every response. The policy has no `script-src` or `style-src`, so the inline scripts and styles keep working.
- `/_astro/*` is cached for one year as `immutable`, because Astro puts a content hash in every file name there. Navigation routes still revalidate and nested artwork keeps the default caching.
- Fonts, icons, the web manifest, both RSS feeds, `CNAME` and `.nojekyll` get an explicit `Content-Type`. Check these on a preview deployment after the next upload: `curl -sI` on one `.woff2` file, `/favicon.ico`, `/feed.xml` and `/fr/feed.xml`.
- The build now appends 28 rules to the thirty migration redirects in `dist/_redirects`: twelve lowercase journal aliases for English, the same twelve under `/fr/`, and four temporary (302) rules that send `/patreon` and `/fr/patreon`, with or without a trailing slash, to the Patreon page. The Patreon address is set in `src/lib/short-links.mjs`. Check `/patreon` on a preview deployment: Astro's local preview does not run these rules.
- There are two "page not found" pages: `404.html` in English and `fr/404.html` in French. Cloudflare Pages serves the nearest `404.html` up the folder tree, so a missing address under `/fr/` gets the French one. `public/_headers` marks both `noindex`. After an upload, open a missing address such as `/fr/nothing-here/` on the preview deployment and check that it answers 404 with the French page; Astro's local preview does not do this.
- `scripts/cloudflare-pages.mjs verify` and its test enforce all of the above.

The live `https://simplyshapedgames.fr/robots.txt` is longer than `public/robots.txt` (about 2.7 KB against 80 bytes). Cloudflare's managed robots.txt setting puts its own block in front of the file from this repository: a `Content-Signal` line and `Disallow: /` rules for AI crawlers such as GPTBot, ClaudeBot, CCBot, Google-Extended, GoogleOther, Baiduspider and PetalBot. This difference is expected. To change those extra rules, use the Cloudflare dashboard, not this repository.

Cloudflare's Email Address Obfuscation also rewrites e-mail links in the live HTML. Every address in the pages is wrapped in `<!--email_off-->` and `<!--/email_off-->` so it stays readable without JavaScript, and `scripts/verify-build.mjs` fails on an address outside such a block. After an upload, check that the live contact page does not contain `/cdn-cgi/l/email-protection`.
