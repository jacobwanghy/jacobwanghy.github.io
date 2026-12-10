// Astro 5 content layer: the "writing" collection is markdown in src/content/writing.
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const writing = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/writing' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string().optional(),
    // optional per-post OG image path (under /public), e.g. /og-forever.png
    image: z.string().optional(),
    // drafts are hidden from the published index + RSS, visible in `astro dev`
    draft: z.boolean().default(false),
    // render this post in normal sentence case instead of the site-wide lowercase
    sentenceCase: z.boolean().default(false),
  }),
});

export const collections = { writing };
