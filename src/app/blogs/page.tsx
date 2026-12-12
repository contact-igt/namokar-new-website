import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import BookButton from "@/components/BookButton";
import Breadcrumb from "@/components/Breadcrumb";
import HeadingText from "@/components/HeadingText";
import { ArrowRightIcon } from "@/components/Icons";
import styles from "@/components/Blog.module.css";
import { ALLOW_INDEXING, PAGES } from "@/config/routes";
import { LINKS, SITE } from "@/config/site";
import { fetchBlogListing } from "@/lib/blogApi";
import { onlineBookingAvailable } from "@/lib/booking";
import { withBrand } from "@/lib/seo";

// The listing depends on request search params and the tenant's live public feed.
export const instant = false;

type Search = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const formatDate = (date: string | null) => date ? dateFormat.format(new Date(date)) : "";

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const query = await searchParams;
  const params = { page: first(query.page), q: first(query.q), sort: first(query.sort), category: first(query.category) };
  const result = await fetchBlogListing(params);
  const filtered = Boolean(params.q || params.category || params.sort && params.sort !== "newest");
  const index = ALLOW_INDEXING && PAGES.blogs.reviewed && result.ok && result.totalItems > 0 && !filtered;
  const title = withBrand("Health Articles");
  const description = "Eye-health articles from Namokar Eye & Oculoplasty Centre, Ashok Vihar, New Delhi.";
  const canonical = params.page && Number(params.page) > 1 && !filtered ? `${LINKS.blogs}?page=${Math.floor(Number(params.page))}` : LINKS.blogs;
  return {
    title,
    description,
    alternates: { canonical },
    robots: { index, follow: true },
    openGraph: { title, description, url: canonical, type: "website", siteName: SITE.name, locale: "en_IN" },
  };
}

function listingHref(options: { page?: number; q?: string; sort?: string; category?: string }) {
  const query = new URLSearchParams();
  if (options.page && options.page > 1) query.set("page", String(options.page));
  if (options.q) query.set("q", options.q);
  if (options.sort && options.sort !== "newest") query.set("sort", options.sort);
  if (options.category) query.set("category", options.category);
  const text = query.toString();
  return text ? `${LINKS.blogs}?${text}` : LINKS.blogs;
}

export default async function BlogsPage({ searchParams }: { searchParams: Search }) {
  const query = await searchParams;
  const params = { page: first(query.page), q: first(query.q), sort: first(query.sort), category: first(query.category) };
  const result = await fetchBlogListing(params);
  const online = onlineBookingAvailable();
  const hasFilters = Boolean(params.q || params.category);
  return (
    <main id="main">
      <section className={styles.listingHero} aria-labelledby="blogs-hero-title">
        <div className="container">
          <Breadcrumb current="Health Articles" />
          <div className={styles.listingHeroCopy}>
            <p className={styles.listingEyebrow}>Namokar Eye &amp; Oculoplasty Centre</p>
            <h1 id="blogs-hero-title"><HeadingText>Health articles.</HeadingText></h1>
            <div className={styles.listingHeroRule} aria-hidden="true" />
            <p className={styles.listingHeroLead}>Eye-health information and guidance from Namokar Eye &amp; Oculoplasty Centre.</p>
            <div className={styles.listingHeroAction}><BookButton online={online} /></div>
          </div>
        </div>
      </section>
      <section className={`section section--tight ${styles.listingPage}`} aria-label="Published articles">
        <div className="container">
          <div className={styles.filterPanel}>
            <form className={styles.listingTools} action={LINKS.blogs} method="get" role="search">
              <label className={styles.searchField}>
                <span className="sr-only">Search health articles</span>
                <input type="search" name="q" maxLength={120} defaultValue={params.q} placeholder="Search health articles" aria-label="Search articles" />
              </label>
              {params.category && <input type="hidden" name="category" value={params.category} />}
              <label className={styles.sortField}>
                <span className="sr-only">Sort articles</span>
                <select name="sort" defaultValue={params.sort === "oldest" || params.sort === "title" ? params.sort : "newest"} aria-label="Sort articles">
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="title">Title A–Z</option>
                </select>
              </label>
              <button type="submit">Search articles</button>
            </form>

            {result.categories.length > 0 && (
              <div className={styles.topicFilters}>
                <p className={styles.filterLabel}>Browse by topic</p>
                <nav className={styles.listingCategories} aria-label="Filter articles by category">
                  <Link href={listingHref({ q: params.q, sort: params.sort })} data-active={!params.category}>All topics</Link>
                  {result.categories.map((item) => <Link key={item.name} href={listingHref({ category: item.name, q: params.q, sort: params.sort })} data-active={params.category?.toLocaleLowerCase() === item.name.toLocaleLowerCase()}>{item.name}<span>{item.count}</span></Link>)}
                </nav>
              </div>
            )}
          </div>

          {!result.ok ? (
            <div className="empty-state" role="status">
              <h2 className="h2">Articles are temporarily unavailable</h2>
              <p>{result.error ?? "Please try again shortly."}</p>
            </div>
          ) : result.items.length ? (
            <>
              <div className={styles.resultsHeading}>
                <div><p className={styles.resultsEyebrow}>Latest from Namokar</p><p className={styles.listingHeading}>{result.totalItems} {result.totalItems === 1 ? "article" : "articles"}{params.category ? ` in ${params.category}` : ""}{params.q ? ` matching “${params.q}”` : ""}</p></div>
              </div>
              <ul className={`tile-grid ${styles.blogGrid}`}>
                {result.items.map((article) => (
                  <li key={article.id}>
                    <Link href={`${LINKS.blogs}/${article.slug}`} className={`tile ${styles.blogCard}`}>
                      {article.image && <span className={styles.tileImage}><Image src={article.image.url} alt={article.image.alt || article.title} width={article.image.width || 800} height={article.image.height || 520} unoptimized /></span>}
                      <span className={styles.blogCardContent}>
                        {article.category && <span className={styles.articleCategory}>{article.category}</span>}
                        <span className="tile-title">{article.title}</span>
                        {article.excerpt && <span className="tile-blurb">{article.excerpt}</span>}
                        <span className={styles.blogCardMeta}>
                          <time dateTime={article.publishedAt ?? undefined}>{formatDate(article.publishedAt)}</time>
                          <span className={styles.readArticle}><span>Read article</span><span className={styles.readArrow}><ArrowRightIcon width={16} height={16} /></span></span>
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {result.totalPages > 1 && (
                <nav className={styles.pagination} aria-label="Article pages">
                  {result.hasPrevious ? <Link rel="prev" href={listingHref({ page: result.page - 1, q: params.q, sort: params.sort, category: params.category })}>← Previous</Link> : <span />}
                  <span>Page {result.page} of {result.totalPages}</span>
                  {result.hasNext ? <Link rel="next" href={listingHref({ page: result.page + 1, q: params.q, sort: params.sort, category: params.category })}>Next →</Link> : <span />}
                </nav>
              )}
            </>
          ) : (
            <div className="empty-state">
              <h2 className="h2">{hasFilters ? "No articles found" : "No articles yet"}</h2>
              <p>{hasFilters ? "Try another search or clear the selected topic." : "Published articles will appear here when they are available."}</p>
              {hasFilters && <Link href={LINKS.blogs} className="text-link">Clear filters</Link>}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
