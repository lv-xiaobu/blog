import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    period: z.string(),
    role: z.string().optional(),
    summary: z.string(),
    stack: z.array(z.string()),
    tags: z.array(z.enum(['AI', 'Web3', '小程序', '官网', '管理后台', 'Telegram'])),
    featured: z.boolean().default(false),
    // 只放确认能公开访问的地址
    links: z.array(z.object({ label: z.string(), href: z.string().url() })).default([]),
    order: z.number(),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    // date：文章讲的那件事在项目里完成的时间，用来排序；written：文章实际写作时间
    date: z.coerce.date(),
    written: z.coerce.date(),
    tags: z.array(z.string()),
    minutes: z.number(),
  }),
});

export const collections = { projects, blog };
