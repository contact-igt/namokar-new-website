import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CtaBand from "@/components/CtaBand";
import BlogArticleRenderer, { BlogServiceUnavailable } from "@/components/BlogArticleRenderer";
import { ALLOW_INDEXING, PAGES } from "@/config/routes";
import { LINKS, SITE } from "@/config/site";
import { fetchBlogArticle, fetchCategoryCatalog, fetchRecentBlogs, resolveRelatedBlogs } from "@/lib/blogApi";
import { onlineBookingAvailable } from "@/lib/booking";
import { sanitizeBlogHtml } from "@/lib/blogHtml";

// CRM article data is read at request time for slugs that were not present at build time.
export const instant = false;

type Params = Promise<{ slug: string }>;

// Cache Components requires a static seed; unknown article slugs still resolve through the public API at request time.
export function generateStaticParams() {
  return [{ slug: "no-articles-yet" }];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const result = await fetchBlogArticle(slug);
  if (!result.ok) return { title: `Article unavailable | ${SITE.name}`, robots: { index: false, follow: false } };
  const { article } = result;
  const title = article.version.seoTitle || article.title;
  const description = article.version.seoDescription || article.excerpt || `Health information from ${SITE.name}.`;
  const canonical = `${LINKS.blogs}/${article.slug}`;
  const robots = { index: ALLOW_INDEXING && PAGES.blogs.reviewed, follow: true };
  const image = article.image ? [{ url: article.image.url, ...(article.image.width ? { width: article.image.width } : {}), ...(article.image.height ? { height: article.image.height } : {}), alt: article.image.alt || article.title }] : undefined;
  return {
    title: `${title} | ${SITE.name}`,
    description,
    alternates: { canonical },
    robots,
    openGraph: { type: "article", title, description, url: canonical, siteName: SITE.name, locale: "en_IN", ...(article.publishedAt ? { publishedTime: article.publishedAt } : {}), ...(article.updatedAt ? { modifiedTime: article.updatedAt } : {}), ...(article.author ? { authors: [article.author] } : {}), ...(image ? { images: image } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image[0].url] } : {}) },
  };
}

function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export default async function BlogArticlePage({ params }: { params: Params }) {
  const { slug } = await params;
  const result = await fetchBlogArticle(slug);
  if (!result.ok) {
    if (result.kind === "not_found") notFound();
    return <main id="main"><BlogServiceUnavailable /><CtaBand id="blog-unavailable" heading="Need help with your eye care?" lead="Contact the centre to plan your visit or arrange a consultation." online={onlineBookingAvailable()} /></main>;
  }
  const article = result.article;
  const [catalog, recent] = await Promise.all([fetchCategoryCatalog(), fetchRecentBlogs(article.slug, 4)]);
  const categories = catalog.ok ? catalog.categories : [];
  const related = catalog.ok ? resolveRelatedBlogs(article, catalog.items, 4) : [];
  const pageUrl = `${SITE.origin}${LINKS.blogs}/${article.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.version.seoDescription || article.excerpt || undefined,
    mainEntityOfPage: pageUrl,
    datePublished: article.publishedAt || undefined,
    dateModified: article.updatedAt || article.publishedAt || undefined,
    author: article.author ? { "@type": "Person", name: article.author } : undefined,
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.origin },
    image: article.image?.url,
    articleBody: sanitizeBlogHtml(article.version.contentHtml).replace(/<[^>]*>/g, " ").slice(0, 5000),
  };
  const online = onlineBookingAvailable();
  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <BlogArticleRenderer article={article} recent={recent} related={related} categories={categories} />
      <CtaBand id="article-cta-h" heading="Have a question about your eyes?" lead="Contact the centre to plan your visit or arrange an eye consultation." online={online} />
    </main>
  );
}
