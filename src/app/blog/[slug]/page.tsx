import { redirect } from "next/navigation";

// The CRM's live preview still emits /blog/:slug. Keep it working while the
// public Namokar site uses /blogs/:slug as its canonical article route.
export const instant = false;

type Params = Promise<{ slug: string }>;

export default async function LegacyBlogArticlePage({ params }: { params: Params }) {
  const { slug } = await params;
  redirect(`/blogs/${encodeURIComponent(slug)}`);
}
