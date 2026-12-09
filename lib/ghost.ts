type GhostTag = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  visibility?: string | null;
};

export type GhostPost = {
  id: string;
  slug: string;
  title: string;
  excerpt?: string | null;
  html?: string | null;
  feature_image?: string | null;
  feature_image_alt?: string | null;
  feature_image_caption?: string | null;
  published_at?: string | null;
  updated_at?: string | null;
  canonical_url?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  og_title?: string | null;
  og_description?: string | null;
  twitter_title?: string | null;
  twitter_description?: string | null;
  reading_time?: number | null;
  tags?: GhostTag[];
  authors?: Array<{ id: string; name: string; slug: string; website?: string | null }>;
};

export const getReadingTimeMinutes = (post: GhostPost): number | null => {
  if (typeof post.reading_time === "number" && post.reading_time > 0) {
    return Math.ceil(post.reading_time);
  }

  // Ghost normally supplies reading_time. The fallback keeps the label useful
  // for older API responses and custom Ghost configurations.
  const text = post.html?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return null;
  return Math.max(1, Math.ceil(text.split(" ").length / 225));
};

type GhostListResponse = {
  posts: GhostPost[];
};

type GhostSingleResponse = {
  posts: GhostPost[];
};

const ghostUrl = process.env.GHOST_CONTENT_URL;
const ghostKey = process.env.GHOST_CONTENT_API_KEY;

const getGhostApiBase = (): URL | null => {
  if (!ghostUrl || !ghostKey) return null;
  return new URL("/ghost/api/content/", ghostUrl);
};

const buildGhostUrl = (path: string, params: URLSearchParams): string | null => {
  const base = getGhostApiBase();
  if (!base || !ghostKey) return null;
  const cleanedPath = path.replace(/^\/+/, "");
  const url = new URL(cleanedPath, base);
  params.set("key", ghostKey);
  url.search = params.toString();
  return url.toString();
};

const fetchGhost = async <T>(path: string, params: URLSearchParams, revalidate = 120): Promise<T | null> => {
  const url = buildGhostUrl(path, params);
  if (!url) return null;
  try {
    const response = await fetch(url, { next: { revalidate } });
    if (!response.ok) {
      console.error("Ghost Content API request failed", response.status, response.statusText);
      return null;
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error("Ghost Content API request failed", error);
    return null;
  }
};

const normalizeGhostTag = (value?: string | null): string | null => {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.replace(/^#/, "").replace(/[:\s]+/g, "-").toLowerCase();
};

export async function getGhostPosts(tag?: string | null, productsOnly = false): Promise<GhostPost[]> {
  const params = new URLSearchParams({
    include: "tags,authors",
    limit: "all",
    order: "published_at desc",
    fields: [
      "id",
      "title",
      "slug",
      "excerpt",
      "html",
      "feature_image",
      "feature_image_alt",
      "feature_image_caption",
      "published_at",
      "updated_at",
      "canonical_url",
      "reading_time"
    ].join(",")
  });
  const normalizedTag = normalizeGhostTag(tag);
  if (normalizedTag) {
    params.set("filter", `tag:${normalizedTag}`);
  }
  if (productsOnly) {
    const productFilter = "tag:[product-studiotak,product-campfire]";
    params.set("filter", normalizedTag ? `tag:${normalizedTag}+${productFilter}` : productFilter);
  }
  const data = await fetchGhost<GhostListResponse>("posts/", params);
  return (data?.posts ?? []).map((post) => {
    const readingTimeMinutes = getReadingTimeMinutes(post);
    const { html: _html, ...summary } = post;
    return readingTimeMinutes ? { ...summary, reading_time: readingTimeMinutes } : summary;
  });
}

export async function getGhostPostBySlug(slug: string, tag?: string): Promise<GhostPost | null> {
  const params = new URLSearchParams({
    include: "tags,authors",
    fields: [
      "id",
      "title",
      "slug",
      "excerpt",
      "html",
      "feature_image",
      "feature_image_alt",
      "feature_image_caption",
      "published_at",
      "updated_at",
      "canonical_url",
      "meta_title",
      "meta_description",
      "og_title",
      "og_description",
      "twitter_title",
      "twitter_description",
      "reading_time"
    ].join(",")
  });
  const data = await fetchGhost<GhostSingleResponse>(
    `posts/slug/${encodeURIComponent(slug)}/`,
    params
  );
  const post = data?.posts?.[0] ?? null;
  const normalizedTag = normalizeGhostTag(tag);
  if (normalizedTag && !post?.tags?.some((postTag) => postTag.slug === normalizedTag)) {
    return null;
  }
  return post;
}

/** Published standalone pages, kept separate from the Learn post feed. */
export async function getGhostPageBySlug(slug: string): Promise<GhostPost | null> {
  const data = await fetchGhost<{ pages: GhostPost[] }>(
    `pages/slug/${encodeURIComponent(slug)}/`,
    new URLSearchParams({ fields: "id,slug,title,html,published_at,updated_at,meta_title,meta_description" })
  );
  return data?.pages?.[0] ?? null;
}

/** Only product-tagged articles belong in the shared Learn library. */
export async function getLearnPosts(): Promise<GhostPost[]> {
  const { selectLearnPosts } = await import("./learnProducts");
  return selectLearnPosts(await getGhostPosts(undefined, true));
}
