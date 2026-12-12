import { redirect } from "next/navigation";

// The CRM uses the singular /blog path in its live preview.
export default function LegacyBlogListingPage() {
  redirect("/blogs");
}
