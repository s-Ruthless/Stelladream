import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * 项目集合：每个项目一个 Markdown 文件（src/content/projects/<slug>.md）
 * 新增项目 = 新增一个 md 文件，无需改页面代码。
 */
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    cover: z.string().optional(),
    repo: z.url().optional(),
    demo: z.url().optional(),
    featured: z.boolean().default(false),
    order: z.number().default(99),
    draft: z.boolean().default(false),
  }),
});

/**
 * 关于页集合：页面正文和资料来自 src/content/about/about.md
 * 修改关于页内容只需编辑这个 Markdown 文件。
 */
const about = defineCollection({
  loader: glob({ pattern: 'about.md', base: './src/content/about' }),
  schema: z.object({
    title: z.string(),
    eyebrow: z.string().default('About'),
    description: z.string(),
    skillsTitle: z.string().default('技术栈'),
    skills: z.array(z.string()).default([]),
  }),
});

/**
 * 项目列表页集合：页头文案来自 src/content/projects-page/projects.md
 * 项目卡片由 projects 集合自动生成，不在这里维护。
 */
const projectsPage = defineCollection({
  loader: glob({ pattern: 'projects.md', base: './src/content/projects-page' }),
  schema: z.object({
    eyebrow: z.string().default('Projects'),
    title: z.string(),
    description: z.string(),
  }),
});

/**
 * 自定义纯内容页面集合：每个页面对应 src/content/pages/<路径>.md
 * 文件名决定访问路径，例如 friends.md → /friends/
 */
const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    eyebrow: z.string().default('Page'),
    updated: z.coerce.date().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, projectsPage, about, pages };