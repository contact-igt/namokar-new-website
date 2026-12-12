import Image from "next/image";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import type { BlogArticle, BlogCategory, BlogSummary } from "@/lib/blogApi";
import { blogPath } from "@/lib/blogApi";
import { addBlogHeadingIds, sanitizeBlogHtml, visibleBlogText } from "@/lib/blogHtml";
import { LINKS, SITE, TEL_HREF } from "@/config/site";
import BlogShareControls from "./BlogShareControls";
import BlogHelpfulFeedback from "./BlogHelpfulFeedback";
import styles from "./Blog.module.css";

type Dict = Record<string, unknown>;
type Props = { article: BlogArticle; recent: BlogSummary[]; related: BlogSummary[]; categories: BlogCategory[] };
const rec = (value: unknown): Dict => value && typeof value === "object" && !Array.isArray(value) ? value as Dict : {};
const arr = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const text = (value: unknown, fallback = "") => typeof value === "string" ? value.trim() : fallback;
const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const displayDate = (value: string | null) => value ? dateFormat.format(new Date(value)) : "";

function ArticleImage({ image, title, className }: { image: BlogArticle["image"]; title: string; className?: string }) {
  if (!image) return null;
  return <Image src={image.url} alt={image.alt || title} width={image.width || 1200} height={image.height || 630} unoptimized className={className} />;
}

function Header({ article }: { article: BlogArticle }) {
  return (
    <header className={styles.articleHeader}>
      {article.category && <span className={styles.categoryPill}>{article.category}</span>}
      <h1 id="article-title">{article.title}</h1>
      {article.excerpt && <p className={styles.articleLead}>{article.excerpt}</p>}
      <div className={styles.articleMeta}>
        {article.author && <span>{article.author}</span>}
        {article.publishedAt && <time dateTime={article.publishedAt}>{displayDate(article.publishedAt)}</time>}
      </div>
      {article.image && <div className={styles.featuredImage}><ArticleImage image={article.image} title={article.title} /></div>}
    </header>
  );
}

function ArticleBanner({ article }: { article: BlogArticle }) {
  return (
    <section className={`${styles.listingHero} ${styles.articleBanner}`} aria-labelledby="article-banner-title">
      <div className="container">
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/">Home</Link><span>/</span><Link href={LINKS.blogs}>Health Articles</Link><span>/</span><span>{article.title}</span>
        </nav>
        <div className={styles.listingHeroCopy}>
          <p className={styles.listingEyebrow}>Namokar Eye &amp; Oculoplasty Centre</p>
          <h1 id="article-banner-title">Health <span className="title-secondary">articles.</span></h1>
          <div className={styles.listingHeroRule} aria-hidden="true" />
          <p className={styles.listingHeroLead}>Eye-health information and guidance from Namokar Eye &amp; Oculoplasty Centre.</p>
        </div>
      </div>
    </section>
  );
}

function RecentCard({ post }: { post: BlogSummary }) {
  return (
    <li className={styles.postCard}>
      <Link href={blogPath(post.slug)} className={styles.postImage} aria-label={post.title}>
        {post.image ? <ArticleImage image={post.image} title={post.title} /> : <span aria-hidden="true" />}
      </Link>
      <div>
        <Link href={blogPath(post.slug)} className={styles.postTitle}>{post.title}</Link>
        {post.publishedAt && <time className={styles.postDate} dateTime={post.publishedAt}>{displayDate(post.publishedAt)}</time>}
      </div>
    </li>
  );
}

function Categories({ categories, maxItems = 8, showCount = false, heading = "Categories" }: { categories: BlogCategory[]; maxItems?: number; showCount?: boolean; heading?: string }) {
  return (
    <section className={styles.widget} aria-label={heading}>
      <h2 className={styles.widgetTitle}>{heading}</h2>
      {categories.length ? <ul className={styles.categoryList}>
        {categories.slice(0, Math.min(20, Math.max(1, maxItems))).map((category) => (
          <li key={category.name}><Link href={`/blogs?category=${encodeURIComponent(category.name)}`}>{category.name}</Link>{showCount && <span>{category.count}</span>}</li>
        ))}
      </ul> : <p className={styles.widgetEmpty}>Categories are currently unavailable.</p>}
      <Link href={LINKS.blogs} className={styles.viewAll}>All articles</Link>
    </section>
  );
}

function PostWidget({ heading, posts }: { heading: string; posts: BlogSummary[] }) {
  return <section className={styles.widget}><h2 className={styles.widgetTitle}>{heading}</h2>{posts.length ? <ul className={styles.postList}>{posts.map((post) => <RecentCard key={post.id} post={post} />)}</ul> : <p className={styles.widgetEmpty}>No articles are currently available.</p>}</section>;
}

function Sidebar({ categories, recent, related }: Omit<Props, "article">) {
  return <aside className={styles.sidebar} aria-label="More eye-care articles"><PostWidget heading="Related Posts" posts={related} /><PostWidget heading="Recent Posts" posts={recent} /><Categories categories={categories} /></aside>;
}

function SafeContent({ html, className }: { html: string; className?: string }) {
  const safe = addBlogHeadingIds(sanitizeBlogHtml(html)).html;
  if (!visibleBlogText(safe)) return null;
  return <div className={`${styles.prose} ${className ?? ""}`} dangerouslySetInnerHTML={{ __html: safe }} />;
}

function SafeLink({ href, children }: { href: unknown; children: ReactNode }) {
  const value = text(href);
  if (value.startsWith("/") && !value.startsWith("//")) return <Link href={value}>{children}</Link>;
  let url: URL | null = null;
  try {
    url = new URL(value);
  } catch { /* invalid CMS URL */ }
  if (!url || !["https:", "http:", "tel:", "mailto:"].includes(url.protocol) || url.username || url.password) return null;
  return <a href={url.toString()} target={url.protocol === "http:" || url.protocol === "https:" ? "_blank" : undefined} rel="noopener noreferrer">{children}</a>;
}

function ContentBlock({ kind, data }: { kind: string; data: unknown }) {
  const item = rec(data);
  if (item.enabled === false) return null;
  if (kind === "key_takeaways") {
    const values = arr(item.items).map((entry) => text(entry)).filter(Boolean);
    return values.length ? <section className={styles.takeaways}><h2>{text(item.heading, "Key Takeaways")}</h2><ul>{values.slice(0, 50).map((value, index) => <li key={`${index}-${value}`}>{value}</li>)}</ul></section> : null;
  }
  if (kind === "numbered_list") {
    const values = arr(item.items).slice(0, 50).map(rec).filter((entry) => text(entry.title) || text(entry.description));
    return values.length ? <section className={styles.contentBlock}><h2>{text(item.heading, "In this article")}</h2><ol>{values.map((entry, index) => <li key={index}><strong>{text(entry.title)}</strong>{text(entry.description) && <p>{text(entry.description)}</p>}</li>)}</ol></section> : null;
  }
  if (kind === "image_comparison") {
    const values = arr(item.items).slice(0, 12).map(rec).filter((entry) => text(entry.title) || text(entry.description));
    return values.length ? <section className={styles.contentBlock}><h2>{text(item.heading, "Visual guide")}</h2><div className={styles.comparisonGrid}>{values.map((entry, index) => <article key={index}><strong>{text(entry.title)}</strong>{text(entry.description) && <p>{text(entry.description)}</p>}</article>)}</div></section> : null;
  }
  if (kind === "expert_quote" && text(item.quote)) return <figure className={styles.quote}><blockquote>{text(item.quote)}</blockquote><figcaption>{text(item.name)}{text(item.role) ? ` · ${text(item.role)}` : ""}</figcaption></figure>;
  if (kind === "medical_cta" && (text(item.heading) || text(item.description))) return <section className={styles.ctaCard}><h2>{text(item.heading)}</h2>{text(item.description) && <p>{text(item.description)}</p>}<div>{[rec(item.primary), rec(item.secondary)].map((button, index) => text(button.label) && <SafeLink key={index} href={button.url}>{text(button.label)}</SafeLink>)}</div></section>;
  if (kind === "faq") {
    const faqs = arr(item.items).slice(0, 50).map(rec).filter((entry) => text(entry.question) && text(entry.answer));
    return faqs.length ? <section className={styles.contentBlock}><h2>{text(item.heading, "Frequently asked questions")}</h2>{faqs.map((faq, index) => <details className={styles.faq} key={index}><summary>{text(faq.question)}</summary><p>{text(faq.answer)}</p></details>)}</section> : null;
  }
  if (kind === "medical_disclaimer" || kind === "disclaimer") {
    const disclaimer = text(item.text);
    if (!disclaimer) return null;
    const body = disclaimer.replace(/^medical\s+disclaimer\s*:\s*/i, "");
    return <aside className={styles.disclaimer} role="note"><ShieldCheck size={20} aria-hidden="true" /><div><strong>Medical disclaimer</strong><p>{body}</p></div></aside>;
  }
  if (kind === "table") {
    const headers = arr(item.headers).slice(0, 8).map((entry) => text(entry));
    const rows = arr(item.rows).slice(0, 30).map((row) => arr(row).slice(0, 8).map((cell) => text(cell)));
    return headers.length && rows.length ? <section className={styles.contentBlock}><h2>{text(item.heading)}</h2>{text(item.content) && <p>{text(item.content)}</p>}<div className={styles.tableWrap}><table><thead><tr>{headers.map((cell, i) => <th key={i}>{cell}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div></section> : null;
  }
  if (kind === "article_table_of_contents") return null;
  if (kind === "spacer") return <div className={styles.spacer} aria-hidden="true" />;
  if (kind === "divider") return <hr className={styles.divider} />;
  return null;
}

function Toc({ html }: { html: string }) {
  const { toc } = addBlogHeadingIds(sanitizeBlogHtml(html));
  if (!toc.length) return null;
  return <nav className={styles.widget} aria-label="On this page"><h2 className={styles.widgetTitle}>On this page</h2><ul className={styles.tocList}>{toc.map((item) => <li key={item.id} data-level={item.level}><a href={`#${item.id}`}>{item.text}</a></li>)}</ul></nav>;
}

function renderCustom(article: BlogArticle, props: Props): ReactNode[] | null {
  const config = rec(article.version.templateConfig);
  const sections = arr(config.sections).slice(0, 20).map(rec).filter((section) => section.enabled !== false && Array.isArray(section.slots));
  if (!sections.length || config.schemaVersion !== 1) return null;
  const doc = article.version.blocks;
  const instances = rec(doc.custom_instances);
  let bodyPlaced = false;
  let heroPlaced = false;
  const widgetPlaced = new Set<string>();
  const renderComponent = (componentValue: unknown): ReactNode => {
    const component = rec(componentValue);
    if (component.enabled === false) return null;
    const key = text(component.componentKey);
    const settings = rec(component.settings);
    const data = rec(instances[text(component.blockId)]);
    if (key === "hero") {
      if (heroPlaced) return null;
      heroPlaced = true;
      return <Header key={text(component.id)} article={article} />;
    }
    if (key === "rich_article_content") {
      if (bodyPlaced) return null;
      bodyPlaced = true;
      return <SafeContent key={text(component.id)} html={text(component.blockId) === "article_content" ? article.version.contentHtml : text(data.html)} />;
    }
    if (key === "blog_categories") {
      widgetPlaced.add("categories");
      return <Categories key={text(component.id)} categories={props.categories} heading={text(settings.heading) || "Categories"} maxItems={Number(settings.maxItems) || 8} showCount={Boolean(settings.showCount)} />;
    }
    if (key === "recent_related_blogs") {
      widgetPlaced.add("recent_related");
      const mode = text(settings.mode, "tabs");
      const limit = Math.max(1, Math.min(10, Number(settings.maxItems) || 4));
      return <div key={text(component.id)} className={styles.customWidgets}>
        {mode !== "recent" && <PostWidget heading={text(settings.heading) || "Related Posts"} posts={props.related.slice(0, limit)} />}
        {mode !== "related" && <PostWidget heading={mode === "tabs" ? "Recent Posts" : text(settings.heading) || "Recent Posts"} posts={props.recent.slice(0, limit)} />}
      </div>;
    }
    if (key === "share") {
      widgetPlaced.add("share");
      if (data.enabled !== true && rec(rec(doc.blocks).share).enabled !== true) return null;
      return <BlogShareControls key={text(component.id)} url={`${SITE.origin}${blogPath(article.slug)}`} title={article.title} alignment={text(settings.alignment, "left")} />;
    }
    if (key === "feedback") {
      widgetPlaced.add("feedback");
      const feedback = rec(rec(doc.blocks).feedback);
      if (data.enabled !== true && feedback.enabled !== true) return null;
      return <BlogHelpfulFeedback key={text(component.id)} slug={article.slug} prompt={text(data.prompt, text(feedback.prompt, "Was this article helpful?"))} showPrompt={settings.showPrompt !== false} />;
    }
    if (key === "article_table_of_contents") return <Toc key={text(component.id)} html={article.version.contentHtml} />;
    if (key === "appointment_card") return <section key={text(component.id)} className={styles.ctaCard}><h2>{text(settings.heading, "Book an Appointment")}</h2><SafeLink href={settings.targetUrl}>{text(settings.buttonLabel, "Contact the centre")}</SafeLink></section>;
    if (key === "newsletter_card") return <section key={text(component.id)} className={styles.widget}><h2 className={styles.widgetTitle}>{text(settings.heading, "Stay informed")}</h2><p>{text(settings.description)}</p><Link className={styles.viewAll} href={LINKS.contact}>{text(settings.buttonLabel, "Contact us")}</Link></section>;
    if (["key_takeaways", "image_comparison", "numbered_list", "expert_quote", "medical_cta", "faq", "medical_disclaimer", "table", "spacer", "divider"].includes(key)) return <ContentBlock key={text(component.id)} kind={key} data={data} />;
    return null;
  };
  const nodes = sections.map((section, sectionIndex) => {
    const slots = arr(section.slots).slice(0, 3).map((slotValue, slotIndex) => {
      const slot = rec(slotValue);
      const components = arr(slot.components).slice(0, 10);
      const rendered = components.map(renderComponent).filter((node) => node !== null && node !== undefined && node !== false);
      return rendered.length ? <div key={text(slot.id) || `slot-${slotIndex}`} className={styles.customSlot}>{rendered}</div> : null;
    }).filter((slot): slot is ReactElement => slot !== null);
    if (!slots.length) return null;
    const layout = ["content_sidebar", "two_column", "three_column", "full_width"].includes(text(section.layout)) ? text(section.layout) : "full_width";
    return <section key={text(section.id) || `section-${sectionIndex}`} className={styles.customSection} data-layout={layout}>{slots}</section>;
  }).filter((section): section is ReactElement => section !== null);
  if (!heroPlaced) nodes.unshift(<Header key="article-header" article={article} />);
  if (!bodyPlaced) nodes.push(<SafeContent key="article-content" html={article.version.contentHtml} />);
  if (!widgetPlaced.has("categories")) nodes.push(<Categories key="default-categories" categories={props.categories} />);
  if (!widgetPlaced.has("recent_related")) nodes.push(<div key="default-related" className={styles.customWidgets}><PostWidget heading="Related Posts" posts={props.related} /><PostWidget heading="Recent Posts" posts={props.recent} /></div>);
  const feedback = rec(rec(doc.blocks).feedback);
  if (feedback.enabled === true && !widgetPlaced.has("feedback")) nodes.push(<BlogHelpfulFeedback key="default-helpful-feedback" slug={article.slug} prompt={text(feedback.prompt, "Was this article helpful?")} />);
  if (rec(rec(doc.blocks).share).enabled === true && !widgetPlaced.has("share")) nodes.push(<BlogShareControls key="default-share-controls" url={`${SITE.origin}${blogPath(article.slug)}`} title={article.title} />);
  return nodes;
}

export default function BlogArticleRenderer(props: Props) {
  const { article } = props;
  const blockDoc = article.version.blocks;
  const blocks = rec(blockDoc.blocks);
  const appointment = rec(rec(blocks.sidebar).appointment_cta);
  const template = article.version.templateKey;
  const custom = template === "custom_template" && !article.version.templateInvalid ? renderCustom(article, props) : null;
  const body = custom ?? <>
    <Header article={article} />
    {article.version.contentHtml && <SafeContent html={article.version.contentHtml} />}
    {template === "template_1" && article.version.templateVersion >= 2 && <>
      {["key_takeaways", "image_comparison", "numbered_list", "expert_quote", "medical_cta", "faq", "disclaimer"].map((key) => <ContentBlock key={key} kind={key} data={key === "disclaimer" ? blocks.disclaimer : blocks[key]} />)}
    </>}
    {template === "template_2" && <>
      {["key_takeaways", "image_comparison", "numbered_list", "expert_quote", "medical_cta", "faq", "disclaimer"].map((key) => <ContentBlock key={key} kind={key} data={key === "disclaimer" ? blocks.disclaimer : blocks[key]} />)}
      {Object.keys(appointment).length > 0 && <section className={styles.ctaCard}><h2>{text(appointment.heading, "Book an Appointment")}</h2><p>{text(appointment.description)}</p><Link href={LINKS.contact}>Request a consultation</Link><a href={TEL_HREF}>Call the centre</a></section>}
    </>}
    {template !== "custom_template" && rec(blocks.feedback).enabled === true && <BlogHelpfulFeedback slug={article.slug} prompt={text(rec(blocks.feedback).prompt, "Was this article helpful?")} />}
    {template !== "custom_template" && rec(blocks.share).enabled === true && <BlogShareControls url={`${SITE.origin}${blogPath(article.slug)}`} title={article.title} />}
    {template !== "template_1" && template !== "template_2" && !custom && <p className={styles.fallbackNote}>This article layout is unavailable. The published article content is shown below.</p>}
    <p className={styles.medicalNote}>This article is for general information and does not replace a consultation with an eye-care professional.</p>
  </>;
  const hasCustomWidgets = template === "custom_template" && custom;
  return (
    <>
      <ArticleBanner article={article} />
      <div className={styles.detailPage}>
        <div className={`container ${styles.detailContainer}`}>
        <div className={styles.articleLayout} data-custom-template={Boolean(hasCustomWidgets)}>
          <article className={styles.articleBody}>{body}</article>
          {!hasCustomWidgets && <Sidebar categories={props.categories} recent={props.recent} related={props.related} />}
        </div>
      </div>
      </div>
    </>
  );
}

export function BlogServiceUnavailable() {
  return <div className="container"><div className={styles.state}><h2>Articles are temporarily unavailable</h2><p>Please try again shortly, or contact the centre for help.</p><Link href={LINKS.blogs} className={styles.viewAll}>Browse all articles</Link></div></div>;
}

export function BlogArticleNotFound() {
  return <div className="container"><div className={styles.state}><h2>Article not found</h2><p>This article may have been unpublished or the address may be incorrect.</p><Link href={LINKS.blogs} className={styles.viewAll}>Browse all articles</Link></div></div>;
}
