import type { Route } from "next";
import type { GhostPost } from "./ghost";

export const isCampfirePost = (post: GhostPost) =>
  post.tags?.some((tag) => tag.slug === "product-campfire") ?? false;

export const isStudioTakPost = (post: GhostPost) =>
  !isCampfirePost(post) && (post.tags?.some((tag) => tag.slug === "product-studiotak") ?? false);

export const getLearnPostHref = (post: GhostPost): Route =>
  `${isCampfirePost(post) ? "https://campfireads.io" : ""}/learn/${encodeURIComponent(post.slug)}` as Route;

export const getLearnSeriesHref = (slug: string): Route =>
  `https://campfireads.io/learn/series/${encodeURIComponent(slug)}` as Route;

export const selectLearnPosts = (posts: GhostPost[]) =>
  posts.filter((post) => isStudioTakPost(post) || isCampfirePost(post))
    .sort((a, b) => Number(isStudioTakPost(b)) - Number(isStudioTakPost(a)));
