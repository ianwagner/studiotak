# Learn product split launch

Deploy this change on the agreed day that campfireads.io/learn launches. This checkout has not been deployed.

- Studio Tak article pages query `tag:product-studiotak`; untagged posts return 404.
- The shared library queries `tag:[product-studiotak,product-campfire]`, with Studio Tak first. Cards, search, sidebar, footer, featured content, and hub structured data use each post’s destination.
- Middleware looks up Campfire articles in Ghost and returns HTTP 301 to their final URL, preserving query parameters. New Campfire posts are covered without a rebuild. All `/learn/series/<slug>` routes return 301 to Campfire; local series pages have been removed.
- The sitemap includes only Studio Tak Learn articles, retains partner URLs and topic pages, and excludes series.
- Studio Tak continues to use its existing `GHOST_CONTENT_URL` and `GHOST_CONTENT_API_KEY` environment variables. The Campfire variable names in the brief apply to that separate project.

## Outstanding integration

Neither `learn-article-split.md` nor `/api/ghost/article-email` exists in this repository. The redirect behavior uses product tags rather than the missing list. Locate the service handling the publish webhook and update its article link to `https://campfireads.io/learn/<slug>` when the post has `product-campfire`. The shared `getLearnPostHref` helper expresses this routing rule, but no email integration was added or modified here.

## Validation and coordinated launch

Run `node scripts/test-learn-split.cjs`, `npm run lint`, and `npm run build`.
The split tests use fixtures and make no live Ghost requests or email sends.

Before deploying, verify Ghost has exactly one product tag per article and compare its Campfire posts against the migration list. Deploy Campfire with its Ghost credentials, then deploy this site on the agreed day. Check live HTTP responses for a Campfire article (301 with the correct Location), each of the four series (301), a Studio Tak article (200), and an untagged or unknown slug (404). Confirm topics containing Studio Tak guides appear first and Studio Tak articles lead within topics, test Campfire search/card destinations, and check the sitemap contains no moved URLs. Verify the publish email’s link through its owning service. Submit Campfire’s sitemap in Google Search Console.
