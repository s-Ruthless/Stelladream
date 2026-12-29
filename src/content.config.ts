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
 * 页面集合：所有页面型 Markdown 统一放在 src/content/site-pages/
 * - about.md：/about/ 关于页
 * - project-list.md：/projects/ 项目列表页的页头文案
 * - 其他文件：自动生成 /<文件名>/ 自定义页面
 * - 下划线开头的文件不参与构建，页面模板见 _page-template.md
 */
const pages = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/site-pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    eyebrow: z.string().default('Page'),
    updated: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    skillsTitle: z.string().default('技术栈'),
    skills: z.array(z.string()).default([]),
  }),
});

export const collections = { projects, pages };