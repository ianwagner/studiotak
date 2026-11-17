import { NextResponse, type NextRequest } from "next/server";
import { getGhostPostBySlug } from "./lib/ghost";
import { getLearnPostHref, getLearnSeriesHref } from "./lib/learnProducts";

export async function middleware(request: NextRequest) {
  const series = request.nextUrl.pathname.match(/^\/learn\/series\/([^/]+)\/?$/);
  const article = request.nextUrl.pathname.match(/^\/learn\/([^/]+)\/?$/);
  let destination: string | undefined;
  if (series) {
    destination = getLearnSeriesHref(decodeURIComponent(series[1]));
  } else if (article) {
    const post = await getGhostPostBySlug(decodeURIComponent(article[1]), "product-campfire");
    if (post) destination = getLearnPostHref(post);
  }
  if (destination) {
    const url = new URL(destination);
    url.search = request.nextUrl.search;
    return NextResponse.redirect(url, 301);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/learn/:slug", "/learn/series/:slug"] };
