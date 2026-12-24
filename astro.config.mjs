import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { cp, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { mergePagesRedirects } from './scripts/cloudflare-pages.mjs';
import { publicGamePosts, verifyRedirects } from './scripts/site-contract.mjs';
import { pruneUnusedAssets, writeShareCovers } from './scripts/build-output.mjs';
import { fileURLToPath } from 'node:url';

// Keep the legacy URLs for advertising verification and shared article images.
// Only these files of assets/img/ are public: the five images the journal posts
// link to by their old address, and the old logo address.
const legacyImages = ['GameLogo_ShapeDash.png', 'GameLogo_Slide.png', 'GamePanel_Slide.png', 'Sprite_GameFeature2.png', 'Sprite_GameLogo2.png', 'SSGLogo.png'];
async function copyLegacyImages(target) {
  // Start from an empty folder so an image dropped from the list cannot linger from an earlier run.
  await rm(new URL('assets/img/', target), { recursive: true, force: true });
  await mkdir(new URL('assets/img/', target), { recursive: true });
  for (const file of legacyImages) await cp(new URL(`./assets/img/${file}`, import.meta.url), new URL(`assets/img/${file}`, target));
}
function preservePublicFiles() {
  return {
    name: 'ssg-preserve-public-files',
    hooks: {
      'astro:config:setup': async () => {
        // The same legacy asset URLs must also work in the local preview.
        const publicDir = new URL('./public/', import.meta.url);
        await copyLegacyImages(publicDir);
        for (const file of ['app-ads.txt', 'CNAME']) {
          await cp(new URL(`./${file}`, import.meta.url), new URL(file, publicDir));
        }
      },
      'astro:build:done': async ({ dir }) => {
        await copyLegacyImages(dir);
        for (const file of ['app-ads.txt', 'CNAME']) {
          await cp(new URL(`./${file}`, import.meta.url), new URL(file, dir));
        }
        // Cloudflare Pages answers a missing address with the nearest 404.html up the folder tree.
        // Astro writes only the root 404 page as a file, so the French one, built as fr/404/index.html,
        // is moved to fr/404.html. Missing addresses under /fr/ then get the French page.
        await rename(new URL('fr/404/index.html', dir), new URL('fr/404.html', dir));
        await rm(new URL('fr/404/', dir), { recursive: true });
        // Preserve all 30 scoped non-game migrations, then add local aliases
        // for retained journal routes that differ only by case on Windows,
        // in both languages, the short links to outside pages, and the
        // .html addresses of the previous theme (redirects, not copied pages).
        await verifyRedirects();
        const migrations = await readFile(new URL('./public/_redirects', import.meta.url), 'utf8');
        await writeFile(new URL('_redirects', dir), mergePagesRedirects(migrations, await publicGamePosts()));
        // Each game design document page is shared with a JPEG copy of its cover.
        const covers = await writeShareCovers(fileURLToPath(dir));
        console.log(`Wrote ${covers.length} JPEG covers for sharing.`);
        // The build copies every imported original into _astro/, used or not: remove the ones no page, style or script names.
        const removed = await pruneUnusedAssets(fileURLToPath(dir));
        console.log(`Removed ${removed.length} unused files from _astro/.`);
      }
    }
  };
}

export default defineConfig({
  site: 'https://simplyshapedgames.fr',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    // The lowercase journal aliases are redirects and the 404 pages are error pages, not pages to index.
    // English pages have no prefix and French pages sit under /fr/, so the sitemap pairs them as hreflang alternates.
    sitemap({ filter: page => !/\/\d{4}-\d{2}-\d{2}-ssg-/.test(page) && !/\/404\/?$/.test(page), i18n: { defaultLocale: 'en', locales: { en: 'en', fr: 'fr' } } }),
    preservePublicFiles(),
  ],
  devToolbar: { enabled: false }
});
