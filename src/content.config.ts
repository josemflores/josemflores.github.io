import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const TAGS = [
  'Hardware',
  'PCB',
  'FPGA/HDL',
  'Embedded',
  'Software',
  'Research',
  'Analog',
  'Award',
] as const;

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** One sentence, shown on cards. */
      summary: z.string(),
      /** Start or completion date, used for sorting (newest first). */
      date: z.coerce.date(),
      status: z.enum(['complete', 'in-progress']),
      tags: z.array(z.enum(TAGS)).min(1),
      tools: z.array(z.string()).default([]),
      featured: z.boolean().default(false),
      /** Relative path to an image in src/assets/projects/<slug>/. Omit to show a placeholder. */
      cover: image().optional(),
      coverAlt: z.string().optional(),
      github: z.url().optional(),
      link: z.url().optional(),
      linkLabel: z.string().optional(),
      /** Optional demo video URL (YouTube etc.), shown as a "Watch demo" button. */
      video: z.url().optional(),
      award: z.string().optional(),
      /** Optional key specs shown as a datasheet table, e.g. { label: "Baud rate", value: "9600" }. */
      specs: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
      /** Optional manual sort weight for the home page (lower = first). */
      order: z.number().optional(),
    }),
});

export const collections = { projects };
