# Game Design Documents category

The `/game-design/` category holds five design documents, kept apart from the released games and mods. Each entry has its original cover, a factual summary, its language, page count and file size, its own page, and Read PDF and Download PDF buttons. The home page list, its filter and the search include all five. The category was published in October 2026.

| Document | Language | PDF pages | Period shown |
| --- | --- | ---: | --- |
| Void Voyagers | French | 11 | Not supplied |
| Aliens Against Peasants | English | 8 | Not supplied |
| Too Cheesy for Me | English | 14 | 2017-2018 academic period, from the supplied file name |
| Space Snail Apocalypse | English | 18 | March 2019, cover date |
| Dragons: The Three Kingdoms | English | 38 | April 2017, cover date |

## Files

- The original PDFs are in `public/documents/game-design/`, unchanged. The build compares each one with its recorded SHA-256 hash (`scripts/site-contract.mjs`) and fails if one differs.
- The covers (`<name>.webp` in the same folder) are renders of each PDF's first page, not new artwork. The document page shows the cover whole.
- The build writes a JPEG copy of each cover next to it (`<name>-share.jpg`), used when a document page is shared (`scripts/build-output.mjs`).
- The home page list shows small copies of the covers made by the image pipeline (`src/lib/document-covers.ts`).

The PDFs keep their original bylines, contact details, reference imagery and bibliography. The website descriptions were written from the documents; the documents themselves were not rewritten or fully proofread.

## Languages

A document opens in the reader's language when that version exists. Otherwise the original opens, the page says which language it is in, and every link to the PDF carries that language (`hreflang`).

## Checks

`pnpm build` checks that every document is listed on the home page, in the category and in the search, that both PDF buttons are present, that the French page gives the file size the French way, and that each page is shared with its own cover. A document is a concept, not a released game, and each page says so.
