// Run with node scripts/test-learn-split.cjs. No live Ghost or email calls.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, dependencies = {}, globals = {}) {
  const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  }).outputText;
  const exports = {};
  vm.runInNewContext(output, {
    exports, require: name => dependencies[name] ?? require(name),
    URL, URLSearchParams, console, ...globals
  }, { filename: file });
  return exports;
}
const products = load('lib/learnProducts.ts');
const post = (slug, product) => ({ id: slug, slug, title: slug, tags: product ? [{ slug: product }] : [] });
const studio = post('studio-guide', 'product-studiotak');
const campfire = post('campfire-guide', 'product-campfire');
const untagged = post('help');
assert.equal(products.getLearnPostHref(studio), '/learn/studio-guide');
assert.equal(products.getLearnPostHref(campfire), 'https://campfireads.io/learn/campfire-guide');
assert.equal(products.selectLearnPosts([campfire, untagged, studio]).map(p => p.slug).join(','), 'studio-guide,campfire-guide');
assert.equal(products.isStudioTakPost({ ...studio, tags: [...studio.tags, ...campfire.tags] }), false);
let requestedUrl;
const ghost = load('lib/ghost.ts', { './learnProducts': products }, {
  process: { env: { GHOST_CONTENT_URL: 'https://ghost.example', GHOST_CONTENT_API_KEY: 'test-key' } },
  fetch: async url => {
    requestedUrl = new URL(url);
    const filter = requestedUrl.searchParams.get('filter');
    const slugMatch = requestedUrl.pathname.match(/\/posts\/slug\/([^/]+)\/$/);
    const slug = slugMatch ? decodeURIComponent(slugMatch[1]) : null;
    const posts = slug === campfire.slug ? [campfire] : slug === studio.slug ? [studio] : filter ? [campfire, studio] : [];
    return { ok: true, json: async () => ({ posts }) };
  }
});
const { middleware } = load('middleware.ts', {
  './lib/ghost': ghost, './lib/learnProducts': products,
  'next/server': { NextResponse: {
    redirect: (url, status) => ({ status, location: url.toString() }),
    next: () => ({ status: 200 })
  } }
});
(async () => {
  const nextConfig = (await import('../next.config.mjs')).default('phase-production-build');
  const redirects = await nextConfig.redirects();
  const learnRedirects = redirects.filter(redirect => redirect.source.startsWith('/learn/'));
  assert.equal(learnRedirects.length, 28);
  assert.ok(learnRedirects.every(redirect =>
    redirect.permanent && redirect.destination === `https://campfireads.io${redirect.source}`
  ));
  assert.ok(!redirects.some(redirect => redirect.source === '/learn/studio-guide'));
  assert.deepEqual(
    redirects.find(redirect => redirect.source === '/campfire/ai-instructions'),
    {
      source: '/campfire/ai-instructions',
      destination: 'https://campfireads.io/llms.txt',
      permanent: true
    }
  );
  await ghost.getGhostPostBySlug('studio-guide', 'product-studiotak');
  assert.equal(requestedUrl.pathname, '/ghost/api/content/posts/slug/studio-guide/');
  assert.equal(requestedUrl.searchParams.get('filter'), null);
  assert.equal(await ghost.getGhostPostBySlug('studio-guide', 'product-campfire'), null);
  const library = await ghost.getLearnPosts();
  assert.equal(requestedUrl.searchParams.get('filter'), 'tag:[product-studiotak,product-campfire]');
  assert.equal(library[0].slug, 'studio-guide');
  const request = path => ({ nextUrl: new URL(path, 'https://www.studiotak.co') });
  const moved = await middleware(request('/learn/campfire-guide?utm_source=test'));
  assert.equal(moved.status, 301);
  assert.equal(moved.location, 'https://campfireads.io/learn/campfire-guide?utm_source=test');
  for (const slug of ['make-better-meta-ads', 'build-a-creative-testing-system', 'master-meta-creative-scaling', 'build-a-branded-meta-ad-strategy']) {
    const series = await middleware(request(`/learn/series/${slug}`));
    assert.equal(series.status, 301);
    assert.equal(series.location, `https://campfireads.io/learn/series/${slug}`);
  }
  assert.equal((await middleware(request('/learn/studio-guide'))).status, 200);
  assert.equal((await middleware(request('/learn/unknown'))).status, 200);
  assert.equal((await middleware(request('/learn/topics/learn/meta'))).status, 200);
  const sitemap = load('app/sitemap.ts', {
    '@/lib/ghost': { getGhostPosts: async () => [studio, campfire, untagged] },
    '@/lib/learnProducts': products,
    '@/lib/pageContent': { getPublishedPages: async () => [
      { slug: '/learn' }, { slug: '/learn/campfire-guide' }, { slug: '/campfire' },
      { slug: '/campfire/demo' }, { slug: '/campfire/ai-instructions' },
      { slug: '/learn/series/make-better-meta-ads' }, { slug: '/learn/topics/learn/meta' }
    ], normalizeSlugPath: slug => slug },
    '@/lib/siteUrl': { getSiteUrl: () => 'https://www.studiotak.co' },
    '@/lib/partners': { excludePartnerPosts: posts => posts, isPartnerPost: () => false }
  }).default;
  const urls = (await sitemap()).map(entry => entry.url);
  assert.ok(urls.includes('https://www.studiotak.co/learn/studio-guide'));
  assert.ok(urls.includes('https://www.studiotak.co/learn/topics/learn/meta'));
  assert.ok(!urls.some(url => url.includes('campfire-guide') || url.includes('/series/') || url.endsWith('/help')));
  assert.ok(!urls.some(url => new URL(url).pathname === '/campfire' || new URL(url).pathname.startsWith('/campfire/')));
  console.log('Learn split checks passed: product filtering, ordering, destinations, 301s, query preservation, and route fallthrough.');
})().catch(error => { console.error(error); process.exitCode = 1; });
