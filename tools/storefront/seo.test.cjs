const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const req = createRequire(root + '/apps/storefront/package.json');
const ts = req('typescript');
const src = root + '/apps/storefront/src/';
const bindings = {};
function load(file) {
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const output = {};
  vm.runInNewContext(code, { exports: output, Response, URL, btoa, atob, require(name) {
    if (name in bindings) return bindings[name];
    if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name + '.ts'));
    return createRequire(file)(name);
  } });
  return output;
}
bindings['@kora/core'] = Object.assign({}, ...['store-link', 'product-selection', 'commerce-presentation']
  .map(name => load(root + '/packages/core/src/' + name + '.ts')));
bindings['@kora/api'] = { publicImageUrl: (base, bucket, media) => base + '/' + bucket + '/' + media };
const index = bindings['@/lib/site-index'] = load(src + 'lib/site-index.ts');
const { productGraph, jsonLd } = load(src + 'lib/structured-data.ts');
const item = {
  id: '0f11e656-1043-4839-81eb-68b57da15666', slug: 'planta', title: 'Planta', is_demo: false,
  moderation_status: 'published', store_status: 'active', store_slug: 'kora',
  store_id: '5afbabbf-0678-40ee-a5d8-540f53efe114', store: { id: '5afbabbf-0678-40ee-a5d8-540f53efe114', name: 'Mayami' },
  category_id: 'c', category_slug: 'hogar', category_name: 'Hogar', availability: 'available',
  max_per_order: 10, images: [], compare_at_usd: 50,
};
const variant = { active: true, variant_id: 'cb14ec8d-fb58-4abb-99a3-e91956b693e6', title: 'Única',
  price_usd: 25, stock: 1, options: {}, media_classified: false, images: [] };
const metadata = { product_id: item.id, variants: [variant], general_images: [{ path: 'one.jpg' }] };
const product = { ...item, catalog_metadata: metadata };
const graph = p => productGraph(p, 'https://media.example');
const canonical = '/p/i/DxHmVhBDSDmB62i1faFWZg';
test('legacy URLs move only to a single public match and retain exact variant selection', () => {
  const resolve = (query, matches = [item], p = item) => index.canonicalLegacyPath(p, matches, query);
  assert.equal(resolve({}), canonical);
  assert.equal(resolve({ variant: variant.variant_id }), canonical + '?v=yxTsjftYSruZo-kZVraT5g');
  assert.equal(resolve({ v: 'yxTsjftYSruZo-kZVraT5g' }), canonical + '?v=yxTsjftYSruZo-kZVraT5g');
  for (const q of [{ variant: '' }, { v: 'broken' }, { variant: [variant.variant_id, 'b'] },
    { section: 'preguntas' }, { utm_source: 'social' }, { variant: variant.variant_id, v: 'bad' }]) {
    assert.equal(resolve(q), null);
  }
  assert.equal(resolve({}, [item, { id: 'another' }]), null);
  assert.equal(resolve({}, [item], { ...item, is_demo: true }), null);
});
test('sitemap pages through the anonymous catalogue and lists each canonical public destination once', async () => {
  const offsets = [];
  const paths = await index.sitemapPaths(async ({ limit, offset }) => {
    offsets.push(offset);
    return offset ? [{ ...item, slug: 'demo', is_demo: true, id: 'demo' }, { ...item, id: 'hidden', store_status: 'suspended' },
      { ...item, id: 'draft', moderation_status: 'draft' }, { ...item, id: 'last', slug: 'last' }] : Array(limit).fill(item);
  }, [{ id: 'c', parent_id: 'parent', slug: 'hogar' }, { id: 'parent', slug: 'casa' }, { id: 'empty', slug: 'empty' }]);
  assert.deepEqual(offsets, [0, 60]);
  assert.equal(paths.filter(p => p === canonical).length, 1);
  assert.ok(paths.includes('/p/last') && paths.includes('/tienda/mayami') && paths.includes('/buscar?category=casa'));
  const xml = index.sitemapXml(paths);
  assert.match(xml, /https:\/\/mayami\.app\/buscar\?category=hogar/);
  assert.doesNotMatch(xml, /empty|demo|draft|hidden|carrito|cuenta|checkout|variant=/);
  assert.throws(() => index.sitemapXml(['//otro.example']));
  assert.match(index.sitemapXml(['/buscar?category=casa&page=2']), /&amp;page=2/);
});
test('partial upstream failure never returns a truncated successful sitemap', async () => {
  bindings['@/lib/server'] = { publicApi: () => ({ catalog: {
    categories: async () => [], search: async ({ offset }) => {
      if (offset) throw new Error('private message');
      return Array(60).fill(item);
    },
  } }) };
  const result = await load(src + 'app/sitemap.xml/route.ts').GET();
  assert.equal(result.status, 503);
  assert.equal(result.headers.get('cache-control'), 'no-store');
  assert.doesNotMatch(await result.text(), /private|<urlset/);
});
test('categories, stores and pagination use one origin and distinct titles without indexing arbitrary searches', async () => {
  bindings['./server'] = {
    publicListing: async (_, __, page) => page <= 2 ? [item] : [],
    publicCategories: async () => [{ slug: 'hogar', name: 'Hogar' }],
  };
  const { listingMetadata } = load(src + 'lib/catalog-seo.ts');
  const page = await listingMetadata({ category: 'hogar', page: '2', utm_source: 'shared' });
  assert.equal(page.alternates.canonical, '/buscar?category=hogar&page=2');
  assert.match(page.title, /Hogar.*Página 2/);
  assert.equal((await listingMetadata({ page: '1' })).alternates.canonical, '/buscar');
  assert.equal((await listingMetadata({ page: '2' }, { slug: 'test' })).alternates.canonical, '/tienda/test?page=2');
  for (const q of [{ q: 'personal@example.com' }, { min: '12' }, { sort: 'price_desc' }, { category: 'ghost' },
    { page: '3' }, { page: '3x' }, { category: ['hogar', 'otro'] }, { vista: 'tienda' }]) {
    const result = await listingMetadata(q);
    assert.equal(result.robots.index, false);
    assert.doesNotMatch(JSON.stringify(result), /personal@example/);
  }
});
test('product and breadcrumbs use the live selection and encode untrusted seller content', () => {
  const title = '</script><img src=x onerror="x"> &';
  const payload = jsonLd(graph({ ...product, title }));
  assert.doesNotMatch(payload, /[<>&]/);
  const [p, crumbs] = JSON.parse(payload)['@graph'];
  assert.equal(p.name, title);
  assert.equal(p.url, 'https://mayami.app' + canonical);
  assert.equal(p.offers.price, 25);
  assert.equal(p.offers.priceCurrency, 'USD');
  assert.equal(p.offers.seller.name, 'MAYAMI');
  assert.equal(p.offers.availability, 'https://schema.org/InStock');
  assert.equal(p.offers.itemCondition, undefined);
  assert.equal(crumbs.itemListElement[1].item, 'https://mayami.app/buscar?category=hogar');
  assert.equal(crumbs.itemListElement.at(-1).item, p.url);
});
test('each active colour keeps its own offer, stock, image and deep link', () => {
  const variants = ['Gris', 'Blanco', 'Inactivo'].map((color, i) => ({
    ...variant, active: i < 2, variant_id: variant.variant_id.slice(0, -1) + i, media_classified: true,
    options: { Color: color }, title: color, stock: i, price_usd: 20 + i, images: [{ id: color, path: color + '.jpg', sort: 0 }],
  }));
  const group = graph({ ...product, catalog_metadata: { ...metadata, variants } })['@graph'][0];
  assert.equal(group['@type'], 'ProductGroup');
  assert.equal(group.hasVariant.length, 2);
  const [first, second] = group.hasVariant;
  assert.equal(first.offers.availability, 'https://schema.org/OutOfStock');
  assert.equal(second.offers.price, 21);
  assert.match(second.image[0], /Blanco.jpg/);
  assert.notEqual(first.url, second.url);
  assert.match(second.url, /\?v=/);
});
test('hidden, demo, mismatched and unpriced products do not generate public offers', () => {
  for (const fields of [{ is_demo: true }, { store_status: 'suspended' }, { moderation_status: 'draft' },
    { catalog_metadata: { ...metadata, product_id: 'other' } }, { catalog_metadata: { ...metadata, general_images: [] } },
    { catalog_metadata: { ...metadata, variants: [{ ...variant, price_usd: 0 }] } }]) {
    assert.equal(graph({ ...product, ...fields }), null);
  }
  for (const [availability, label] of [['on_order', 'BackOrder'], ['reservable', 'PreOrder'], ['sold_out', 'OutOfStock']]) {
    assert.equal(graph({ ...product, availability })['@graph'][0].offers.availability, 'https://schema.org/' + label);
  }
});
