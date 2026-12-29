import { site } from '../config/site';

export type JsonLdNode = Record<string, unknown>;

/** 生成站点根地址（带结尾斜杠），用于 canonical、分享图与结构化数据。 */
export const getSiteRoot = (siteUrl: URL | string | undefined): string => {
  const base = siteUrl ?? 'https://stelladream.vercel.app';
  return new URL('/', base).toString();
};

/** 让路径统一带结尾斜杠，保证 canonical 与 sitemap 指向同一版本。 */
export const normalizePathname = (pathname: string): string => {
  if (!pathname || pathname === '/') return '/';
  return `${pathname.replace(/\/+$/, '')}/`;
};

export const toAbsoluteUrl = (path: string, siteRoot: string): string =>
  new URL(path, siteRoot).toString();

/** JSON.stringify 后转义 `<`，避免结构化数据里的文本提前闭合 script 标签。 */
export const serializeJsonLd = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, '\\u003c');

export const buildPersonNode = (siteRoot: string, knowsAbout: string[] = []): JsonLdNode => ({
  '@type': 'Person',
  '@id': `${siteRoot}#person`,
  name: site.author.name,
  alternateName: [site.name, site.nameZh],
  url: siteRoot,
  image: toAbsoluteUrl(site.seo.defaultImage, siteRoot),
  description: site.description,
  jobTitle: site.seo.jobTitle,
  sameAs: [site.links.github, site.links.gitee],
  ...(knowsAbout.length ? { knowsAbout } : {}),
});

export const buildBreadcrumbNode = (
  id: string,
  items: Array<{ name: string; url: string }>,
): JsonLdNode => ({
  '@type': 'BreadcrumbList',
  '@id': id,
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
});