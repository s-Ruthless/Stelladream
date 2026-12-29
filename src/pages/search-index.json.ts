import type { APIRoute } from 'astro';
import { getCollection, render, type CollectionEntry } from 'astro:content';

interface SearchHeading {
  text: string;
  slug: string;
}

interface SearchDocument {
  type: 'project' | 'page';
  id: string;
  title: string;
  description: string;
  url: string;
  tags: string[];
  headings: SearchHeading[];
  text: string;
  updated?: string;
}

/** 将 Markdown 正文转成可检索的纯文本，保留图片 alt 与链接文字 */
const toPlainText = (markdown: string | undefined): string =>
  (markdown ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, ' $1 ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, ' $1 ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, ' $1 ')
    .replace(/^:::\s*\w+.*$/gm, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, ' ')
    .replace(/^\s*>\s?/gm, ' ')
    .replace(/^\s*[-*+]\s+/gm, ' ')
    .replace(/^\s*\d+\.\s+/gm, ' ')
    .replace(/[*_~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const pickHeadings = (headings: { depth: number; slug: string; text: string }[]): SearchHeading[] =>
  headings
    .filter((heading) => heading.depth === 2 || heading.depth === 3)
    .map((heading) => ({
      text: heading.text.replace(/\s+/g, ' ').trim(),
      slug: heading.slug,
    }))
    .filter((heading) => heading.text.length > 0);

const formatDate = (date?: Date): string | undefined =>
  date ? date.toISOString().slice(0, 10) : undefined;

const buildProjectDocument = async (
  project: CollectionEntry<'projects'>,
): Promise<SearchDocument> => {
  const { headings } = await render(project);
  const { title, summary, tags, updated, date } = project.data;
  return {
    type: 'project',
    id: `project:${project.id}`,
    title,
    description: summary,
    url: `/projects/${project.id}/`,
    tags: [...tags],
    headings: pickHeadings(headings),
    text: toPlainText(project.body),
    updated: formatDate(updated ?? date),
  };
};

const buildPageDocument = async (
  page: CollectionEntry<'pages'>,
  url: string,
  extraTags: string[] = [],
): Promise<SearchDocument> => {
  const { headings } = await render(page);
  const { title, description, updated } = page.data;
  return {
    type: 'page',
    id: `page:${page.id}`,
    title,
    description,
    url,
    tags: extraTags,
    headings: pickHeadings(headings),
    text: toPlainText(page.body),
    updated: formatDate(updated),
  };
};

export const GET: APIRoute = async () => {
  const projects = (await getCollection('projects', ({ data }) => !data.draft)).sort(
    (a, b) => a.data.order - b.data.order || b.data.date.valueOf() - a.data.date.valueOf(),
  );
  const pages = await getCollection('pages', ({ data }) => !data.draft);
  const fixedPageIds = new Set(['about', 'project-list']);

  const documents: SearchDocument[] = [];

  for (const project of projects) {
    documents.push(await buildProjectDocument(project));
  }

  const aboutPage = pages.find((page) => page.id === 'about');
  if (aboutPage) {
    documents.push(await buildPageDocument(aboutPage, '/about/', [...aboutPage.data.skills]));
  }

  const projectListPage = pages.find((page) => page.id === 'project-list');
  if (projectListPage) {
    documents.push(await buildPageDocument(projectListPage, '/projects/'));
  }

  const customPages = pages.filter((page) => !fixedPageIds.has(page.id));
  for (const page of customPages) {
    documents.push(await buildPageDocument(page, `/${page.id}/`));
  }

  return new Response(JSON.stringify({ version: 1, documents }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
};
