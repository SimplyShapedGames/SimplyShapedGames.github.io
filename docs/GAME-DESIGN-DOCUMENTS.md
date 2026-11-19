# Game Design Documents category

Local candidate added on 6 October 2026. No commit, push or deployment performed.

## Scope and content

The `/game-design/` category contains five design-document projects, separately labelled from the three released games and two published mods. Each entry has an original cover preview, factual summary, language, PDF page count and file size, an individual detail page, and Read PDF / Download PDF actions. The homepage category filter and search include all five.

| Document | Language | PDF pages | Period shown |
| --- | --- | ---: | --- |
| Void Voyagers | French | 11 | Not supplied |
| Aliens Against Peasants | English | 8 | Not supplied |
| Too Cheesy for Me | English | 14 | 2017–2018 academic period from supplied filename |
| Space Snail Apocalypse | English | 18 | March 2019, cover date |
| Dragons: The Three Kingdoms | English | 38 | April 2017, cover date |

Original PDFs are copied unchanged into `public/documents/game-design/`. Cover previews are native first-page renders, not newly invented artwork. PDFs retain any original bylines, contact details, reference imagery and bibliography. Document excerpts informed the website descriptions; the original documents were not rewritten or fully proofread.

## Verification

- Astro check: zero errors, warnings or hints.
- Full existing test suite: 70 passing tests.
- Astro static build, local-link checks, original-PDF hash checks, privacy and square-preview guards: passed.
- Live preview: 10 creations, category counts 10/3/2/5; 25 pages and 28 image responses passed. All five served PDFs match their supplied SHA-256 hashes and return PDF content types.
- Cloudflare output constraints/security configuration: passed; 183 static files, largest PDF below the 25 MiB limit. No upload performed.
- Browser: desktop light category, mobile dark detail and home GDD filter, search yielding exactly five GDDs, and PDF download control checked. No warning/error console messages observed.
- Separate critic independently verified all five PDF hashes/page counts, source excerpts, desktop category, 320px dark category/detail, homepage filters and search. Reran static verification and 32 interaction tests.
- Existing support-related work was preserved. SSG navigation and catalogue references were updated; SS and SSS were not modified because this is a Games-only category.

## Independent review

Review 1: correctness 9.5, completeness 9.5, instruction compliance 9.5, user experience 9.2, technical robustness 9.3, verification 9.3; overall **9.4/10, PASS** against the 9/10 threshold. No material defects and zero substantive revision cycles.

The critic's sole non-blocking finding was ambiguous verification-summary wording. It was corrected to report five game/mod pages and five GDD pages separately, then static verification was rerun successfully. Website output is unchanged by that wording correction.

Initial/final critic score: 9.4/10. Remaining limitation: local preview only; production deployment and full proofreading of original PDFs are outside this work.

Screenshot: `C:/Users/storm/.codex/visualizations/2026/09/28/01a0e97d-369d-77f1-ad09-8538275da815/gdds/category-desktop.png`.

## Publication — 9 October 2026

The earlier sections describe the dated local candidate. Fresh checks on 9 October found the category, five details and five PDFs returning 404. The user then explicitly authorized publication.

The verified candidate was uploaded to the existing Cloudflare Pages project, checked on its hosted preview, and published as production deployment `b99ecacc-46df-49fb-896e-9f0b148af721`. The public category is https://simplyshapedgames.fr/game-design/. All 31 physical HTML pages and five original PDFs return 200; all five hosted PDFs match their original hashes. The full test suite now has 72 passing tests, including strengthened shared GDD-reference checks.

This release also clarifies service deliverables and enquiry scope and adds a Game design document enquiry option. Matching umbrella portfolio references are included in the family audit. Detailed publication evidence and rollback information are retained privately in `.private/brand-governance/gdd-release-2026-10-09.md`. No commit or push performed.
