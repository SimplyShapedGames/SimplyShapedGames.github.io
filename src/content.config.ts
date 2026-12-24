import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projectSchema = z.object({
    title: z.string(), category: z.enum(['games', 'mods', 'game-design', 'websites', 'design']),
    status: z.enum(['Released', 'In development', 'Ongoing maintenance', 'Completed']),
    summary: z.string(), platforms: z.array(z.string()).default([]), technologies: z.array(z.string()).default([]),
    role: z.string(), kind: z.string().optional(), cover: z.string().optional(), icon: z.string().optional(), imageNote: z.string().optional(),
    featured: z.boolean().default(false), order: z.number(),
    document: z.object({
      file: z.string().startsWith('/documents/game-design/').endsWith('.pdf'),
      preview: z.string().startsWith('/documents/game-design/').endsWith('.webp'),
      language: z.enum(['English', 'French']), pages: z.number().int().positive(),
      size: z.string(), period: z.string().optional(),
      width: z.number().positive(), height: z.number().positive(),
      // Other-language versions of the same document, used when the reader's language matches.
      versions: z.array(z.object({ language: z.enum(['English', 'French']), file: z.string().startsWith('/documents/game-design/').endsWith('.pdf'), pages: z.number().int().positive(), size: z.string() })).default([]),
    }).optional(),
    gallery: z.array(z.object({ image: z.string(), caption: z.string(), alt: z.string() })).default([]),
    links: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
    related: z.array(z.string()).default([]), published: z.boolean().default(true),
  });
const projects = defineCollection({ loader: glob({ pattern: '**/*.md', base: './src/content/projects' }), schema: projectSchema });
const projectsFr = defineCollection({ loader: glob({ pattern: '**/*.md', base: './src/content/projects-fr' }), schema: projectSchema });
// Existing posts remain the source of truth, including their original URLs.
const postSchema = z.object({
    title: z.string(), subtitle: z.string().optional(), tags: z.array(z.string()).default([]),
    'cover-img': z.string().optional(), 'thumbnail-img': z.string().optional(), 'share-img': z.string().optional(),
    related_projects: z.array(z.string()).default([]),
    image: z.string().optional(), 'wide-image': z.string().optional()
  });
const posts = defineCollection({ loader: glob({ pattern: '*.md', base: './_posts', generateId: ({ entry }) => entry.replace(/\.md$/, '') }), schema: postSchema });
const postsFr = defineCollection({ loader: glob({ pattern: '*.md', base: './_posts-fr', generateId: ({ entry }) => entry.replace(/\.md$/, '') }), schema: postSchema });
const pages = defineCollection({
  loader: glob({ pattern: 'privacypolicy.md', base: '.' }),
  schema: z.object({ title: z.string(), subtitle: z.string().optional() }),
});
export const collections = { projects, projectsFr, posts, postsFr, pages };
