import { cacheLife } from "next/cache";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PAGE_SIZE = 9;
const CATALOG_PAGE_SIZE = 100;
const MAX_CATALOG_PAGES = 20;
const REVALIDATE_SECONDS = 60;
const REQUEST_TIMEOUT_MS = 8_000;

export type BlogImage = { url: string; alt: string; width?: number; height?: number };
export type BlogSummary = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  author: string;
  publishedAt: string | null;
  updatedAt: string | null;
  image: BlogImage | null;
  category: string;
};
export type BlogCategory = { name: string; count: number };
export type BlogVersion = {
  title: string;
  excerpt: string;
  contentHtml: string;
  blocks: Record<string, unknown>;
  templateKey: string;
  templateVersion: number;
  templateConfig: unknown;
  templateInvalid: boolean;
  seoTitle: string;
  seoDescription: string;
};
export type BlogArticle = BlogSummary & { version: BlogVersion };
export type BlogListResult = {
  ok: boolean;
  items: BlogSummary[];
  categories: BlogCategory[];
  page: number;
  totalPages: number;
  totalItems: number;
  hasNext: boolean;
  hasPrevious: boolean;
  error?: string;
};

type ApiConfig = { root: string; clientId: string };
type RawRecord = Record<string, unknown>;

function resolveConfig(): ApiConfig | null {
  const value = process.env.BLOG_API_BASE_URL?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    const path = url.pathname.replace(/\/+$/, "");
    const match = path.match(/^(.*\/api\/v1)\/public\/clients\/([^/]+)$/i);
    if (!match || !UUID.test(match[2]) || !["https:", "http:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) return null;
    return { root: `${url.origin}${path}`, clientId: match[2].toLowerCase() };
  } catch {
    return null;
  }
}

function record(value: unknown): RawRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? value as RawRecord : {};
}

function cleanText(value: unknown, max = 4000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validDate(value: unknown): string | null {
  return typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : null;
}

function safeImageUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

function mediaImage(media: unknown, order = ["card", "content", "hero"]): BlogImage | null {
  const item = record(media);
  const variants = record(item.variants);
  for (const key of order) {
    const variant = record(variants[key]);
    const url = safeImageUrl(variant.url);
    if (url) return { url, alt: cleanText(item.alt_text, 300), width: Number(variant.width) || undefined, height: Number(variant.height) || undefined };
  }
  const original = safeImageUrl(item.original_url);
  return original ? { url: original, alt: cleanText(item.alt_text, 300) } : null;
}

export function categoryFromBlocks(value: unknown): string {
  const doc = record(value);
  const blocks = record(doc.blocks);
  const hero = record(blocks.hero);
  const direct = cleanText(hero.category, 120);
  if (direct) return direct;
  const instances = record(doc.custom_instances);
  for (const instance of Object.values(instances)) {
    const item = record(instance);
    if (item.componentKey === "hero") {
      const category = cleanText(item.category, 120);
      if (category) return category;
    }
  }
  return "";
}

function normalizeSummary(rawValue: unknown): BlogSummary | null {
  const raw = record(rawValue);
  if (raw.status !== undefined && raw.status !== "published") return null;
  const slug = cleanText(raw.slug, 191).toLowerCase();
  const title = cleanText(raw.title, 300);
  if (!SLUG.test(slug) || !title) return null;
  const version = record(raw.published_version);
  return {
    id: cleanText(raw.id, 80) || slug,
    slug,
    title,
    excerpt: cleanText(version.excerpt ?? raw.excerpt, 600),
    author: cleanText(record(raw.author).name, 160),
    publishedAt: validDate(raw.published_at),
    updatedAt: validDate(raw.updated_at),
    image: mediaImage(raw.featured_media),
    category: categoryFromBlocks(version.blocks_json),
  };
}

async function requestJson(url: string): Promise<RawRecord> {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    next: { revalidate: REVALIDATE_SECONDS, tags: ["namokar-blogs"] },
  });
  if (!response.ok) throw new Error(`The blog service responded with ${response.status}.`);
  const payload = record(await response.json());
  if (payload.success === false || !Array.isArray(record(payload.data).items) && !record(payload.data).slug) {
    throw new Error("The blog service returned an unexpected response.");
  }
  return record(payload.data);
}

function listUrl(config: ApiConfig, options: { page: number; limit: number; view: "summary" | "full"; q?: string; sort?: string; category?: string }): string {
  const query = new URLSearchParams({ page: String(options.page), limit: String(options.limit), view: options.view, sort_by: options.sort === "title" ? "title" : "published_at", sort_order: options.sort === "oldest" ? "asc" : options.sort === "title" ? "asc" : "desc" });
  if (options.q) query.set("search", options.q);
  return `${config.root}/blogs?${query}`;
}

function normalizeArticle(rawValue: unknown, requestedSlug: string): BlogArticle | null {
  const raw = record(rawValue);
  if (raw.status !== undefined && raw.status !== "published") return null;
  const slug = cleanText(raw.slug, 191).toLowerCase();
  const version = record(raw.published_version);
  if (!SLUG.test(slug) || slug !== requestedSlug || !Object.keys(version).length) return null;
  const blocks = record(version.blocks_json);
  const template = cleanText(version.template_key, 50) || "template_1";
  const summary = normalizeSummary(raw);
  if (!summary) return null;
  return {
    ...summary,
    title: cleanText(version.title, 300) || summary.title,
    excerpt: cleanText(version.excerpt, 600) || summary.excerpt,
    image: mediaImage(raw.featured_media, ["hero", "content", "card"]) || summary.image,
    category: categoryFromBlocks(blocks),
    version: {
      title: cleanText(version.title, 300) || summary.title,
      excerpt: cleanText(version.excerpt, 600),
      contentHtml: typeof version.content_html === "string" ? version.content_html.slice(0, 500_000) : "",
      blocks,
      templateKey: template,
      templateVersion: Number.isInteger(Number(version.template_version)) ? Number(version.template_version) : 1,
      templateConfig: version.template_invalid === true ? null : version.template_config_json ?? null,
      templateInvalid: Boolean(version.template_invalid),
      seoTitle: cleanText(version.seo_title, 120),
      seoDescription: cleanText(version.seo_description, 300),
    },
  };
}

export async function fetchBlogArticle(rawSlug: string): Promise<{ ok: true; article: BlogArticle } | { ok: false; kind: "not_found" | "unavailable" }> {
  const slug = cleanText(rawSlug, 191).toLowerCase();
  const config = resolveConfig();
  if (!SLUG.test(slug)) return { ok: false, kind: "not_found" };
  if (!config) return { ok: false, kind: "unavailable" };
  try {
    const url = `${config.root}/blogs/${encodeURIComponent(slug)}`;
    const response = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), next: { revalidate: REVALIDATE_SECONDS, tags: [`namokar-blog:${slug}`, "namokar-blogs"] } });
    if (response.ok) {
      const payload = record(await response.json());
      const article = payload.success === false ? null : normalizeArticle(record(payload.data), slug);
      if (article) return { ok: true, article };
    } else if (response.status !== 404) {
      return { ok: false, kind: "unavailable" };
    }

    // The CRM list can contain a published article whose detail endpoint is temporarily
    // out of sync. Request the full public projection and match the exact slug so the
    // listing's working published record can still be opened.
    const listing = await requestJson(listUrl(config, { page: 1, limit: CATALOG_PAGE_SIZE, view: "full", q: slug }));
    const rawItems = record(listing).items as unknown[];
    const matchingItem = rawItems.map((item) => record(item)).find((item) => cleanText(item.slug, 191).toLowerCase() === slug);
    const article = matchingItem ? normalizeArticle(matchingItem, slug) : null;
    return article ? { ok: true, article } : { ok: false, kind: "not_found" };
  } catch {
    return { ok: false, kind: "unavailable" };
  }
}

export async function submitBlogFeedback(rawSlug: string, vote: "yes" | "no"): Promise<{ ok: boolean; status: number; message: string; setCookie?: string }> {
  const slug = cleanText(rawSlug, 191).toLowerCase();
  const config = resolveConfig();
  if (!SLUG.test(slug)) return { ok: false, status: 400, message: "The article link is invalid." };
  if (!config) return { ok: false, status: 503, message: "Feedback is temporarily unavailable. Please try again." };
  const response = await fetch(`${config.root}/blogs/${encodeURIComponent(slug)}/feedback`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ response: vote }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });
  const payload = record(await response.json().catch(() => ({})));
  const data = record(payload.data);
  const message = cleanText(data.message ?? payload.message ?? payload.error, 300);
  return {
    ok: response.ok && payload.success !== false && data.success !== false,
    status: response.status,
    message: message || (response.ok ? "Thank you for your feedback." : "Feedback could not be submitted. Please try again."),
    setCookie: response.headers.get("set-cookie") ?? undefined,
  };
}

export async function fetchBlogListing(raw: { page?: string; q?: string; sort?: string; category?: string }): Promise<BlogListResult> {
  const config = resolveConfig();
  const requestedPage = Number.parseInt(raw.page ?? "1", 10);
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 10_000) : 1;
  const q = cleanText(raw.q, 120).replace(/\s+/g, " ");
  const sort = raw.sort === "oldest" || raw.sort === "title" ? raw.sort : "newest";
  const category = cleanText(raw.category, 120).replace(/\s+/g, " ");
  const empty = { items: [], categories: [], page, totalPages: 0, totalItems: 0, hasNext: false, hasPrevious: false };
  if (!config) return { ok: false, ...empty, error: "The blog feed is not configured yet." };
  try {
    const categoryResult = await fetchCategoryCatalog();
    const cats = categoryResult.ok ? categoryResult.categories : [];
    if (category && !categoryResult?.ok) return { ok: false, ...empty, error: "The blog categories could not be loaded." };
    if (category) {
      const normalizedCategory = category.toLocaleLowerCase();
      let items = categoryResult!.items.filter((item) => item.category.toLocaleLowerCase() === normalizedCategory);
      if (q) items = items.filter((item) => `${item.title} ${item.excerpt} ${item.slug}`.toLocaleLowerCase().includes(q.toLocaleLowerCase()));
      if (sort === "oldest") items.sort((a, b) => (a.publishedAt ?? "").localeCompare(b.publishedAt ?? ""));
      else if (sort === "title") items.sort((a, b) => a.title.localeCompare(b.title));
      const totalItems = items.length;
      const totalPages = Math.ceil(totalItems / PAGE_SIZE);
      const pageItems = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
      return { ok: true, items: pageItems, categories: cats, page, totalPages, totalItems, hasNext: page < totalPages, hasPrevious: page > 1 };
    }
    const data = await requestJson(listUrl(config, { page, limit: PAGE_SIZE, view: "summary", q, sort }));
    const rawItems = record(data).items as unknown[];
    const items = rawItems.map(normalizeSummary).filter((item): item is BlogSummary => Boolean(item));
    const pagination = record(data.pagination);
    const totalItems = Number(pagination.total_items) || items.length;
    const totalPages = Number(pagination.total_pages) || Math.ceil(totalItems / PAGE_SIZE);
    return { ok: true, items, categories: cats, page: Number(pagination.page) || page, totalPages, totalItems, hasNext: Boolean(pagination.has_next_page), hasPrevious: Boolean(pagination.has_previous_page) };
  } catch (error) {
    return { ok: false, ...empty, error: error instanceof Error ? error.message : "The blog service could not be reached." };
  }
}

export async function fetchCategoryCatalog(): Promise<{ ok: boolean; items: BlogSummary[]; categories: BlogCategory[] }> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 86_400 });
  const config = resolveConfig();
  if (!config) return { ok: false, items: [], categories: [] };
  const all: BlogSummary[] = [];
  try {
    for (let page = 1; page <= MAX_CATALOG_PAGES; page += 1) {
      const data = await requestJson(listUrl(config, { page, limit: CATALOG_PAGE_SIZE, view: "full" }));
      const rawItems = record(data).items as unknown[];
      all.push(...rawItems.map(normalizeSummary).filter((item): item is BlogSummary => Boolean(item)));
      const pagination = record(data.pagination);
      if (!pagination.has_next_page || rawItems.length === 0 || (Number.isInteger(pagination.total_pages) && page >= Number(pagination.total_pages))) break;
      if (page === MAX_CATALOG_PAGES) return { ok: false, items: [], categories: [] };
    }
    const grouped = new Map<string, { name: string; count: number }>();
    for (const item of all) {
      if (!item.category) continue;
      const key = item.category.toLocaleLowerCase().replace(/\s+/g, " ").trim();
      const existing = grouped.get(key);
      if (existing) existing.count += 1;
      else grouped.set(key, { name: item.category, count: 1 });
    }
    const categories = [...grouped.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return { ok: true, items: all, categories };
  } catch {
    return { ok: false, items: [], categories: [] };
  }
}

export async function fetchRecentBlogs(excludeSlug?: string, limit = 4): Promise<BlogSummary[]> {
  const config = resolveConfig();
  if (!config) return [];
  try {
    const data = await requestJson(listUrl(config, { page: 1, limit: Math.min(20, Math.max(1, limit + (excludeSlug ? 1 : 0))), view: "summary" }));
    const items = (record(data).items as unknown[]).map(normalizeSummary).filter((item): item is BlogSummary => Boolean(item));
    return items.filter((item) => item.slug !== excludeSlug).slice(0, limit);
  } catch {
    return [];
  }
}

export function resolveRelatedBlogs(article: BlogArticle, catalog: BlogSummary[], limit = 4): BlogSummary[] {
  const doc = article.version.blocks;
  const explicit = Array.isArray(doc.related_blog_ids) ? doc.related_blog_ids.map(String) : [];
  const byId = new Map(catalog.map((item) => [item.id, item]));
  const result: BlogSummary[] = [];
  const add = (item?: BlogSummary) => {
    if (item && item.slug !== article.slug && !result.some((entry) => entry.slug === item.slug) && result.length < limit) result.push(item);
  };
  for (const id of explicit) add(byId.get(id));
  for (const item of catalog) if (article.category && item.category.toLocaleLowerCase() === article.category.toLocaleLowerCase()) add(item);
  for (const item of catalog) add(item);
  return result;
}

export function blogPath(slug: string): string {
  return `/blogs/${encodeURIComponent(slug)}`;
}
