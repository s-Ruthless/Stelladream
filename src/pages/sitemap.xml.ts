import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getSiteRoot, normalizePathname, toAbsoluteUrl } from '../utils/seo';

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export const GET: APIRoute = async ({ site }) => {
  const projects = (await getCollection('projects', ({ data }) => !data.draft)).sort(
    (a, b) => a.data.order - b.data.order || b.data.date.valueOf() - a.data.date.valueOf(),
  );
  const allPages = await getCollection('pages', ({ data }) => !data.draft);
  const reservedRoots = new Set(['about', 'projects']);
  const pages = allPages.filter((page) => !reservedRoots.has(page.id.split('/')[0]));
  const siteRoot = getSiteRoot(site);
  const latestDate = projects.reduce<Date | undefined>((latest, project) => {
    const current = project.data.updated ?? project.data.date;
    return !latest || current > latest ? current : latest;
  }, undefined);

  const entries: Array<{ loc: string; lastmod?: Date; image?: string }> = [
    { loc: siteRoot, lastmod: latestDate },
    { loc: toAbsoluteUrl('/projects/', siteRoot), lastmod: latestDate },
    { loc: toAbsoluteUrl('/about/', siteRoot) },
    ...pages.map((page) => ({
      loc: toAbsoluteUrl(normalizePathname(`/${page.id}`), siteRoot),
      lastmod: page.data.updated,
    })),
    ...projects.map((project) => ({
      loc: toAbsoluteUrl(normalizePathname(`/projects/${project.id}`), siteRoot),
      lastmod: project.data.updated ?? project.data.date,
      image: project.data.cover ? toAbsoluteUrl(project.data.cover, siteRoot) : undefined,
    })),
  ];

  const urls = entries
    .map((entry) => {
      const lines = ['  <url>', `    <loc>${escapeXml(entry.loc)}</loc>`];
      if (entry.lastmod) lines.push(`    <lastmod>${escapeXml(entry.lastmod.toISOString())}</lastmod>`);
      if (entry.image) {
        lines.push(`    <image:image><image:loc>${escapeXml(entry.image)}</image:loc></image:image>`);
      }
      lines.push('  </url>');
      return lines.join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};