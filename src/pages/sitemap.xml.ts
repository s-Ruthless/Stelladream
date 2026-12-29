import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { site } from '../config';
import { getSiteRoot, normalizePathname, toAbsoluteUrl } from '../lib/seo';

type ChangeFreq = 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';

interface SitemapImage {
  loc: string;
  title?: string;
  caption?: string;
}

interface SitemapEntry {
  loc: string;
  lastmod?: Date;
  changefreq?: ChangeFreq;
  priority?: number;
  images?: SitemapImage[];
}

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/** 从 Markdown 正文提取图片，供 image sitemap 使用 */
const extractMarkdownImages = (body: string | undefined, siteRoot: string): SitemapImage[] => {
  const images: SitemapImage[] = [];
  const seen = new Set<string>();
  const pattern = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+["']([^"']*)["'])?\)/g;

  for (const match of (body ?? '').matchAll(pattern)) {
    const alt = match[1]?.trim();
    const rawUrl = match[2]?.trim();
    const title = match[3]?.trim();
    if (!rawUrl || /^(?:data|javascript|mailto):/i.test(rawUrl) || rawUrl.startsWith('#')) continue;
    const loc = toAbsoluteUrl(rawUrl, siteRoot);
    if (seen.has(loc)) continue;
    seen.add(loc);
    images.push({
      loc,
      title: title || alt || undefined,
      caption: alt || undefined,
    });
  }

  return images;
};

/** 合并封面与正文图片，并保留更完整的标题 / 说明 */
const collectProjectImages = (project: CollectionEntry<'projects'>, siteRoot: string): SitemapImage[] => {
  const imageMap = new Map<string, SitemapImage>();
  const add = (image: SitemapImage) => {
    const prev = imageMap.get(image.loc);
    imageMap.set(image.loc, {
      loc: image.loc,
      title: image.title ?? prev?.title,
      caption: image.caption ?? prev?.caption,
    });
  };

  if (project.data.cover) {
    add({
      loc: toAbsoluteUrl(project.data.cover, siteRoot),
      title: project.data.title,
      caption: project.data.summary,
    });
  }
  for (const image of extractMarkdownImages(project.body, siteRoot)) add(image);
  return Array.from(imageMap.values());
};

export const GET: APIRoute = async ({ site: astroSite }) => {
  const projects = (await getCollection('projects', ({ data }) => !data.draft)).sort(
    (a, b) => a.data.order - b.data.order || b.data.date.valueOf() - a.data.date.valueOf(),
  );
  const allPages = await getCollection('pages', ({ data }) => !data.draft);
  const fixedPageIds = new Set(['about', 'project-list']);
  const aboutPage = allPages.find((page) => page.id === 'about');
  const projectListPage = allPages.find((page) => page.id === 'project-list');
  const customPages = allPages.filter((page) => !fixedPageIds.has(page.id));

  const siteRoot = getSiteRoot(astroSite);
  const projectsUrl = toAbsoluteUrl('/projects/', siteRoot);
  const aboutUrl = toAbsoluteUrl('/about/', siteRoot);
  const latestProjectDate = projects.reduce<Date | undefined>((latest, project) => {
    const current = project.data.updated ?? project.data.date;
    return !latest || current > latest ? current : latest;
  }, undefined);

  const homeProjects = (() => {
    const featured = projects.filter((project) => project.data.featured);
    return (featured.length > 0 ? featured : projects).slice(0, site.home.featuredLimit);
  })();
  const homeImages: SitemapImage[] = homeProjects
    .filter((project) => project.data.cover)
    .map((project) => ({
      loc: toAbsoluteUrl(project.data.cover as string, siteRoot),
      title: project.data.title,
      caption: project.data.summary,
    }));
  const projectListImages: SitemapImage[] = projects
    .filter((project) => project.data.cover)
    .map((project) => ({
      loc: toAbsoluteUrl(project.data.cover as string, siteRoot),
      title: project.data.title,
      caption: project.data.summary,
    }));

  const entries: SitemapEntry[] = [
    {
      loc: siteRoot,
      lastmod: latestProjectDate,
      changefreq: 'weekly',
      priority: 1.0,
      images: homeImages,
    },
    {
      loc: projectsUrl,
      lastmod: projectListPage?.data.updated ?? latestProjectDate,
      changefreq: 'weekly',
      priority: 0.9,
      images: projectListImages,
    },
    {
      loc: aboutUrl,
      lastmod: aboutPage?.data.updated,
      changefreq: 'monthly',
      priority: 0.7,
      images: extractMarkdownImages(aboutPage?.body, siteRoot),
    },
    ...customPages.map((page) => ({
      loc: toAbsoluteUrl(normalizePathname(`/${page.id}`), siteRoot),
      lastmod: page.data.updated,
      changefreq: 'monthly' as const,
      priority: 0.6,
      images: extractMarkdownImages(page.body, siteRoot),
    })),
    ...projects.map((project) => ({
      loc: toAbsoluteUrl(normalizePathname(`/projects/${project.id}`), siteRoot),
      lastmod: project.data.updated ?? project.data.date,
      changefreq: 'monthly' as const,
      priority: 0.8,
      images: collectProjectImages(project, siteRoot),
    })),
  ];

  const urls = entries
    .map((entry) => {
      const lines = [
        '  <url>',
        `    <loc>${escapeXml(entry.loc)}</loc>`,
        '    <mobile:mobile type="pc,mobile" />',
      ];
      if (entry.lastmod) lines.push(`    <lastmod>${escapeXml(entry.lastmod.toISOString())}</lastmod>`);
      if (entry.changefreq) lines.push(`    <changefreq>${entry.changefreq}</changefreq>`);
      if (typeof entry.priority === 'number') lines.push(`    <priority>${entry.priority.toFixed(1)}</priority>`);
      for (const image of entry.images ?? []) {
        lines.push('    <image:image>');
        lines.push(`      <image:loc>${escapeXml(image.loc)}</image:loc>`);
        if (image.title) lines.push(`      <image:title>${escapeXml(image.title)}</image:title>`);
        if (image.caption) lines.push(`      <image:caption>${escapeXml(image.caption)}</image:caption>`);
        lines.push('    </image:image>');
      }
      lines.push('  </url>');
      return lines.join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:mobile="http://www.baidu.com/schemas/sitemap-mobile/1/">\n${urls}\n</urlset>\n`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};