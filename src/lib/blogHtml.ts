const ALLOWED = new Set(["p", "br", "strong", "b", "em", "i", "u", "s", "sub", "sup", "code", "pre", "ol", "ul", "li", "blockquote", "h2", "h3", "h4", "hr", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "figure", "figcaption", "img", "a"]);
const VOID = new Set(["br", "hr", "img"]);
const DROP_CONTENT = new Set(["script", "style", "iframe", "object", "embed", "noscript", "template", "svg", "math", "textarea", "title", "head", "form", "button", "video", "audio", "canvas"]);

function decodeEntities(value: string): string {
  return value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);?/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code = entity[1].toLowerCase() === "x" ? Number.parseInt(entity.slice(2), 16) : Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    }
    return ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " } as Record<string, string>)[entity.toLowerCase()] ?? match;
  });
}

function safeUrl(value: unknown, allowRelative = false): string | null {
  if (typeof value !== "string") return null;
  const cleaned = decodeEntities(value).replace(/[\u0000-\u0020\u007f-\u009f]/g, "").trim();
  if (!cleaned || cleaned.length > 2048) return null;
  if (allowRelative && cleaned.startsWith("/") && !cleaned.startsWith("//") && !cleaned.startsWith("/\\")) return cleaned;
  if (allowRelative && cleaned.startsWith("#")) return cleaned;
  try {
    const url = new URL(cleaned);
    if (!["http:", "https:", "mailto:", "tel:"].includes(url.protocol)) return null;
    if ((url.protocol === "http:" || url.protocol === "https:") && (url.username || url.password)) return null;
    return url.protocol === "mailto:" || url.protocol === "tel:" ? cleaned : url.toString();
  } catch {
    return null;
  }
}

function attrs(source: string): Record<string, string> {
  const result: Record<string, string> = {};
  const re = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source))) result[match[1].toLowerCase()] ??= match[2] ?? match[3] ?? match[4] ?? "";
  return result;
}

const escapeAttr = (s: string) => decodeEntities(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escapeText = (s: string) => s.replace(/&(?!(?:#\d+|#x[\da-f]+|[a-z][a-z\d]*);)/gi, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Conservative allow-list sanitizer for CMS HTML. Only this output may reach dangerouslySetInnerHTML. */
export function sanitizeBlogHtml(input: unknown): string {
  if (typeof input !== "string" || !input) return "";
  const html = input.slice(0, 500_000);
  const stack: string[] = [];
  let out = "";
  let index = 0;
  while (index < html.length) {
    const lt = html.indexOf("<", index);
    if (lt < 0) { out += escapeText(html.slice(index)); break; }
    if (lt > index) out += escapeText(html.slice(index, lt));
    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      index = end < 0 ? html.length : end + 3;
      continue;
    }
    const match = /^<(\/)?([a-zA-Z][a-zA-Z\d-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/.exec(html.slice(lt, lt + 20_000));
    if (!match) { out += "&lt;"; index = lt + 1; continue; }
    const [, closing, rawTag, rawAttrs] = match;
    const tag = rawTag.toLowerCase();
    index = lt + match[0].length;
    if (!closing && DROP_CONTENT.has(tag)) {
      const end = new RegExp(`</${tag}\\s*>`, "i").exec(html.slice(index));
      index = end ? index + end.index + end[0].length : html.length;
      continue;
    }
    if (!ALLOWED.has(tag)) continue;
    if (closing) {
      const pos = stack.lastIndexOf(tag);
      if (pos < 0) continue;
      while (stack.length > pos) out += `</${stack.pop()}>`;
      continue;
    }
    const values = attrs(rawAttrs);
    let rendered = "";
    if (tag === "a") {
      const href = safeUrl(values.href, true);
      if (!href) continue;
      rendered += ` href="${escapeAttr(href)}" rel="noopener noreferrer"`;
      if (/^https?:/i.test(href)) rendered += ' target="_blank"';
      if (values.title) rendered += ` title="${escapeAttr(values.title.slice(0, 200))}"`;
    } else if (tag === "img") {
      const src = safeUrl(values.src);
      if (!src || !/^https?:/i.test(src)) continue;
      rendered += ` src="${escapeAttr(src)}" alt="${escapeAttr((values.alt ?? "").slice(0, 300))}" loading="lazy" decoding="async"`;
      for (const key of ["width", "height"]) if (/^\d{1,5}$/.test(values[key] ?? "")) rendered += ` ${key}="${values[key]}"`;
    } else if (tag === "th" || tag === "td") {
      for (const key of tag === "th" ? ["colspan", "rowspan", "scope"] : ["colspan", "rowspan"]) {
        const value = values[key];
        if (key === "scope" && ["row", "col", "rowgroup", "colgroup"].includes(value)) rendered += ` scope="${value}"`;
        else if ((key === "colspan" || key === "rowspan") && /^\d{1,2}$/.test(value ?? "")) rendered += ` ${key}="${value}"`;
      }
    }
    out += `<${tag}${rendered}>`;
    if (!VOID.has(tag)) stack.push(tag);
  }
  while (stack.length) out += `</${stack.pop()}>`;
  return out;
}

export function visibleBlogText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();
}

export function addBlogHeadingIds(html: string): { html: string; toc: Array<{ id: string; text: string; level: number }> } {
  const counts = new Map<string, number>();
  const toc: Array<{ id: string; text: string; level: number }> = [];
  const next = html.replace(/<h([234])>([\s\S]*?)<\/h\1>/g, (whole, rawLevel: string, body: string) => {
    const text = visibleBlogText(body);
    if (!text) return whole;
    const base = text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/[\s-]+/g, "-").slice(0, 80) || "section";
    const count = (counts.get(base) ?? 0) + 1;
    counts.set(base, count);
    const id = count === 1 ? base : `${base}-${count}`;
    toc.push({ id, text, level: Number(rawLevel) });
    return `<h${rawLevel} id="${id}">${body}</h${rawLevel}>`;
  });
  return { html: next, toc };
}
