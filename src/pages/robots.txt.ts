import type { APIRoute } from 'astro';
import { getSiteRoot, toAbsoluteUrl } from '../utils/seo';

export const GET: APIRoute = ({ site }) => {
  const siteRoot = getSiteRoot(site);
  const body = [
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${toAbsoluteUrl('/sitemap.xml', siteRoot)}`,
    '',
  ].join('\n');

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};