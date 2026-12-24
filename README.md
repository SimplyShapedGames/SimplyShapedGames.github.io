# SimplyShapedGames: game development and mods

This website is built with **Astro** for static **Cloudflare Pages** hosting at `simplyshapedgames.fr`, in English and in French under `/fr/`. It presents game-development services with project-specific quotes, four released games, three mods, five original Game Design Documents and six retained journal posts. Design documents have their own `/game-design/` category and original PDF downloads; they are not presented as released games. The wider portfolio belongs to SimplyShaped; website services belong to SimplyShapedSites. Use `pnpm dev` for development and `pnpm build` for the checked static output.

See [the Games split notes](docs/GAMES-SITE-SPLIT.md) for content boundaries, [the website guide](docs/WEBSITE.md) for validation and [the Cloudflare Pages guide](docs/CLOUDFLARE-PAGES.md) for safe manual upload/cutover. The workflow checks and packages only; it cannot deploy. Project descriptions are in `src/content/projects/`; retained posts are selected by the Games catalogue contract.

## Credits

The first version of this site was built on the [Beautiful Jekyll](https://github.com/daattali/beautiful-jekyll) theme by Dean Attali, under the MIT licence in `LICENSE`. The theme's files and its documentation were removed from this repository in December 2026, once nothing in the Astro site used them any more. They remain in the Git history.
