import rss from '@astrojs/rss';
import { allPosts, postUrl, postDate } from '../../lib/catalogue';
import { makeT, tagLabel } from '../../lib/i18n';
import type { APIContext } from 'astro';
export async function GET(context: APIContext) {
  const posts = await allPosts('fr');
  // The channel link is the French home page; each post address already starts with /fr/.
  return rss({ title: 'SimplyShapedGames', description: makeT('fr')('Release news and updates from SimplyShapedGames: new games, new mods and what changed in each version.'), site: new URL('/fr/', context.site), items: posts.map(post => ({ title: post.data.title, pubDate: postDate(post.id), description: post.data.subtitle || post.data.title, link: postUrl(post.id, 'fr'), categories: post.data.tags.map(tag => tagLabel('fr', tag)) })), customData: '<language>fr</language>' });
}
