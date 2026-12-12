import { NextResponse } from "next/server";
import { submitBlogFeedback } from "@/lib/blogApi";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "A valid feedback response is required." }, { status: 400 });
  }

  const values = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const slug = typeof values.slug === "string" ? values.slug : "";
  const vote = values.response;
  if (vote !== "yes" && vote !== "no") {
    return NextResponse.json({ message: "Choose yes or no to submit feedback." }, { status: 400 });
  }

  try {
    const result = await submitBlogFeedback(slug, vote);
    const response = NextResponse.json({ message: result.message }, { status: result.status });
    if (result.setCookie) response.headers.set("set-cookie", result.setCookie);
    return response;
  } catch {
    return NextResponse.json({ message: "Feedback is temporarily unavailable. Please try again." }, { status: 503 });
  }
}
