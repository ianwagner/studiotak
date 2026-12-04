import type { MetadataRoute } from "next";
import { getGhostPosts } from "@/lib/ghost";
import { isStudioTakPost } from "@/lib/learnProducts";
import { getPublishedPages, normalizeSlugPath } from "@/lib/pageContent";
import { getSiteUrl } from "@/lib/siteUrl";
import { excludePartnerPosts, isPartnerPost } from "@/lib/partners";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteBase = getSiteUrl();
  const [pages, posts] = await Promise.all([getPublishedPages(), getGhostPosts()]);
  const learnUrl = new URL("/learn", siteBase).toString();

  const hasLearnPage = pages.some((page) => normalizeSlugPath(page.slug) === "/learn");
  const pageEntries = pages
    .filter((page) => {
      const slug = normalizeSlugPath(page.slug);
      const isCampfirePage = slug === "/campfire" || slug.startsWith("/campfire/");
      const isAllowedLearnPage = !slug.startsWith("/learn/") || slug.startsWith("/learn/topics/");
      return !page.noindex && !page.sitemapExclude && !isCampfirePage && isAllowedLearnPage;
    })
    .map((page) => {
      const slug = normalizeSlugPath(page.slug);
      const url = new URL(slug === "/" ? "/" : slug, siteBase).toString();
      return {
        url,
        lastModified: page.updatedAt ?? new Date().toISOString()
      };
    });

  const learnPosts = excludePartnerPosts(posts).filter(isStudioTakPost);
  const postEntries = learnPosts.map((post) => ({
    url: new URL(`/learn/${post.slug}`, siteBase).toString(),
    lastModified: post.updated_at ?? post.published_at ?? new Date().toISOString()
  }));
  const partnerEntries = posts.filter(isPartnerPost).map((post) => ({
    url: new URL(`/partners/${post.slug}`, siteBase).toString(),
    lastModified: post.updated_at ?? post.published_at ?? new Date().toISOString()
  }));
  const learnEntry = hasLearnPage ? [] : [{ url: learnUrl, lastModified: new Date().toISOString() }];
  const partnersEntry = { url: new URL("/partners", siteBase).toString(), lastModified: new Date().toISOString() };
  const founderEntry = { url: new URL("/founder", siteBase).toString(), lastModified: new Date().toISOString() };
  const legalEntries = [
    { url: new URL("/terms-of-service", siteBase).toString(), lastModified: new Date().toISOString() },
    { url: new URL("/privacy-policy", siteBase).toString(), lastModified: new Date().toISOString() }
  ];
  return [founderEntry, partnersEntry, ...legalEntries, ...learnEntry, ...pageEntries, ...partnerEntries, ...postEntries];
}
