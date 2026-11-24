import rss from '@astrojs/rss';
import { allPosts, postUrl, postDate } from '../../lib/catalogue';
import type { APIContext } from 'astro';
export async function GET(context: APIContext) {
  const posts = await allPosts('fr');
  return rss({ title: 'SimplyShapedGames', description: 'Nouveautés et actualités de SimplyShapedGames.', site: context.site!, items: posts.map(post => ({ title: post.data.title, pubDate: postDate(post.id), description: post.data.subtitle || post.data.title, link: postUrl(post.id, 'fr'), categories: post.data.tags })), customData: '<language>fr</language>' });
}
