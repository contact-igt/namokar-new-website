import type { MetadataRoute } from "next";
import { ALLOW_INDEXING, PAGES, indexable } from "@/config/routes";
import { LINKS, SITE } from "@/config/site";
import { fetchCategoryCatalog } from "@/lib/blogApi";

/** Lists only pages that are cleared for search engines. Empty until pages are reviewed and indexing is on. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!ALLOW_INDEXING) return [];
  const pages = (Object.keys(PAGES) as (keyof typeof PAGES)[])
    .filter((k) => indexable(k))
    .map((k) => ({ url: `${SITE.origin}${PAGES[k].path}` }));
  // Blog content stays out of search until this page is marked reviewed in routes.ts.
  if (!PAGES.blogs.reviewed) return pages;
  const result = await fetchCategoryCatalog();
  if (!result.ok || result.items.length === 0) return pages;
  const blogIndex: MetadataRoute.Sitemap = [{ url: `${SITE.origin}${LINKS.blogs}` }];
  const articles = result.items.map((article) => ({
    url: `${SITE.origin}${LINKS.blogs}/${article.slug}`,
    ...(article.updatedAt || article.publishedAt ? { lastModified: article.updatedAt ?? article.publishedAt! } : {}),
  }));
  return [...pages, ...blogIndex, ...articles];
}
