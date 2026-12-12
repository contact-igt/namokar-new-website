import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { assetByFile, previewRequestAllowed } from "@/config/assets";

/** Gate private review content and unapproved media before rendering or image optimization. */
export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const notFound = () => NextResponse.rewrite(new URL("/page-not-found", request.url));

  // The private review index answers only in the local review preview, to this computer.
  if (path === "/review") return previewRequestAllowed(request.headers) ? NextResponse.next() : notFound();

  // The image optimizer keeps resized copies. A copy of a pending photograph made for a local review
  // request must never be handed to anyone else, so refuse optimizer requests for pending media
  // unless the request is itself a local review request.
  if (path === "/_next/image") {
    const src = request.nextUrl.searchParams.get("url") ?? "";
    if (src.startsWith("/media/")) {
      let file = "";
      try {
        file = decodeURIComponent(src.slice("/media/".length).split("?")[0]);
      } catch {
        return notFound();
      }
      const asset = assetByFile(file);
      if (asset && !asset.approved && !previewRequestAllowed(request.headers)) return notFound();
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = { matcher: ["/review", "/_next/image"] };
