const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '../..');
const req = createRequire(root + '/apps/storefront/package.json');
const ts = req('typescript');
const React = req('react');
const { renderToStaticMarkup } = req('react-dom/server');
const categories = ['Tecnología', 'Audio', 'Belleza', 'Odontología', 'Hogar', 'Mascotas', 'Accesorios'].map(
  (name, i) => ({
    id: `category-${i}`,
    name,
    slug: ['tecnologia', 'audio', 'belleza', 'odontologia', 'hogar', 'mascotas', 'accesorios'][i],
    image_path: null, active: true, parent_id: null,
  }),
);
let homeCategories = categories;
let products = [];
const ports = {
  '@kora/api': loadSource('packages/api/src/collections.ts', {
    '@kora/core': require('../../packages/core/src/availability.ts'),
  }),
  '@/components/product-card': { ProductGrid: ({ products }) => React.createElement('div', null, products.map(p => p.title).join('|')) },
  '@/components/home-collections': { HomeCollections: () => null },
  '@kora/core': require('../../packages/core/src/store-link.ts'),
  '@kora/design-tokens': require('../../packages/design-tokens/src/index.ts'),
  'react/jsx-runtime': req('react/jsx-runtime'),
  'next/link': { default: ({ children, prefetch, ...props }) => React.createElement('a', props, children) },
  'lucide-react': req('lucide-react'),
  '@/lib/catalog-taxonomy': loadSource('apps/storefront/src/lib/catalog-taxonomy.ts', {}),
  '@/lib/product-link': require('../../apps/storefront/src/lib/product-link.ts'),
  '@/lib/site-index': loadSource('apps/storefront/src/lib/site-index.ts', {
    '@kora/core/store-link': require('../../packages/core/src/store-link.ts'),
    './product-link': require('../../apps/storefront/src/lib/product-link.ts'),
  }),
  '@/lib/server': {
    publicCategories: async () => homeCategories,
    publicApi: () => ({ catalog: { home: async () => ({ categories: homeCategories, stores: [] }), cardsByIds: async () => [] } }),
  },
  '@/lib/store-presentation': require('../../apps/storefront/src/lib/store-presentation.ts'),
  '@/components/store-badge': { StoreIdentity: ({store,href}) => React.createElement('a', {href}, store.name) },
  '@/components/store-avatar': { StoreAvatar: () => null },
  '@/components/home-campaigns': { HomeCampaigns: () => null },
  '@/components/link-progress': { LinkProgress: () => null },
  '@/components/photo': {
    ProductPhoto: ({ id, path, alphaMask }) =>
      React.createElement('span', {
        className: 'product-photo',
        'data-photo-id': id,
        'data-photo-path': path,
        'data-mask': alphaMask,
      }),
  },
  '@/components/catalog-failure': { Failure: () => React.createElement('p', null, 'Error') },
  '@/lib/discovery-server': { readDiscovery: async () => ({ products: [], categoryProducts: products }) },
  '@/components/discovery-feed': { DiscoveryFeed: ({children}) => children },
  '@/lib/category-navigation-art': { categoryNavigationMask: (slug, path) => `${slug}:${path}` },
};
const m = { exports: {} };
new vm.Script(
  ts.transpileModule(fs.readFileSync(root + '/apps/storefront/src/app/page.tsx', 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText,
).runInNewContext({
  exports: m.exports,
  crypto: { randomUUID: () => 'local-categories' },
  encodeURIComponent,
  require: (n) => {
    if (n in ports) return ports[n];
    throw Error('Unexpected import ' + n);
  },
});
async function render() {
  return renderToStaticMarkup(await m.exports.default());
}
test('the storefront publishes its actual contact and policy link without assuming return windows or free shipping', async () => {
  const html = await render();
  const script = html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/);
  assert.ok(script);
  const data = JSON.parse(script[1])['@graph'];
  const shop = data.find(entry => entry['@type'] === 'OnlineStore');
  const policy = require('../../apps/storefront/src/data/policies.json');
  assert.equal(shop['@id'], data.find(entry => entry['@type'] === 'WebSite').publisher['@id']);
  assert.equal(shop.contactPoint.email, 'soporte@mayami.app');
  assert.ok(JSON.stringify(policy).includes(shop.contactPoint.email));
  assert.deepEqual(shop.hasMerchantReturnPolicy, {
    '@type': 'MerchantReturnPolicy', merchantReturnLink: 'https://mayami.app/devoluciones',
  });
  assert.ok(JSON.stringify(policy).includes('"/devoluciones"'));
  assert.equal(shop.shippingDetails, undefined);
});

test('every category appears once in the same navigation, including categories beyond the first four', async () => {
  const html = await render();
  assert.equal((html.match(/<nav /g) || []).length, 1);
  assert.equal((html.match(/class="market-category-tile"/g) || []).length, 7);
  for (const { name, slug } of categories) {
    assert.equal((html.match(new RegExp(`href="/buscar\\?category=${slug}"`, 'g')) || []).length, 1);
    assert.ok(html.includes(`<h2>${slug === 'accesorios' ? 'Moda y accesorios' : name}</h2>`));
  }
  assert.match(html, /lucide-paw-print/);
  assert.match(html, /lucide-headphones/);
  assert.doesNotMatch(html, /Más categorías|market-category-nav|Ver productos/);
});
test('known empty departments disappear while parents with active children remain discoverable', async () => {
  const read = ports['@/lib/discovery-server'].readDiscovery;
  const list = ports['@/lib/server'].publicCategories;
  try {
    ports['@/lib/discovery-server'].readDiscovery = async () => ({ categoryIds: ['child', categories[1].id], products: [] });
    ports['@/lib/server'].publicCategories = async () => [...categories, { id: 'child', parent_id: categories[0].id }];
    const html = await render();
    assert.match(html, /category=tecnologia/);
    assert.match(html, /category=audio/);
    assert.doesNotMatch(html, /category=mascotas/);
    assert.match(html, /Ver todo/);
  } finally {
    ports['@/lib/discovery-server'].readDiscovery = read;
    ports['@/lib/server'].publicCategories = list;
  }
});
test('category destinations are encoded without changing slugs or category names', async () => {
  homeCategories = [{ id: 'special', slug: 'audio & video', name: 'Audio & vídeo', image_path: null }];
  const html = await render();
  assert.match(html, /href="\/buscar\?category=audio%20%26%20video"/);
  assert.match(html, /<h2>Audio &amp; vídeo<\/h2>/);
  homeCategories = categories;
});
test('existing product and category images are preserved, with safe icon fallback for missing/demo-only images', async () => {
  homeCategories = categories.map((c) => ({ ...c }));
  homeCategories[1].image_path = 'seller/audio.jpg';
  homeCategories[2].image_path = 'demo/not-public.jpg';
  products = [{ id: 'product-tech', category_id: categories[0].id, image_path: 'seller/tech.jpg', is_demo: false }];
  const html = await render();
  assert.match(
    html,
    /data-photo-id="product-tech" data-photo-path="seller\/tech.jpg" data-mask="tecnologia:seller\/tech.jpg"/,
  );
  assert.match(html, /data-photo-id="category-1" data-photo-path="seller\/audio.jpg"/);
  assert.doesNotMatch(html, /demo\/not-public/);
  assert.equal((html.match(/market-category-icon/g) || []).length, 5);
  assert.equal((html.match(/class="market-category-art" aria-hidden="true"/g) || []).length, 7);
  homeCategories = categories;
  products = [];
});

test('keeps the existing product photo, category fallback, exact source and navigation matte', async () => {
  homeCategories = categories.map((c, index) => ({
    ...c,
    image_path: index === 0 ? 'category/old.jpg' : index === 1 ? 'category/audio.png' : 'demo/placeholder.png',
  }));
  products = [
    { id: 'product-technology', category_id: categories[0].id, image_path: 'product/original.png', is_demo: false },
  ];
  try {
    const html = await render();
    assert.match(
      html,
      /data-photo-id="product-technology" data-photo-path="product\/original.png" data-mask="tecnologia:product\/original.png"/,
    );
    assert.match(html, /data-photo-path="category\/audio.png"/);
    assert.doesNotMatch(html, /data-photo-path="category\/old.jpg"|data-photo-path="demo\//);
    assert.equal((html.match(/class="market-category-art" aria-hidden="true"/g) || []).length, 7);
  } finally {
    homeCategories = categories;
    products = [];
  }
});

test('encodes category slugs without losing or inventing destinations', async () => {
  homeCategories = [{ ...categories[0], slug: 'audio & video' }];
  try {
    const html = await render();
    assert.match(html, /href="\/buscar\?category=audio%20%26%20video"/);
    assert.doesNotMatch(html, /Más categorías|Ver productos/);
  } finally {
    homeCategories = categories;
  }
});

function loadSource(relative, replacements = {}) {
  const filename = path.join(root, relative);
  const module = { exports: {} };
  const imports = createRequire(filename);
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function('exports', 'require', source)(module.exports, name => name in replacements ? replacements[name] : imports(name));
  return module.exports;
}

const discovery = loadSource('apps/storefront/src/lib/discovery.ts', {
  '@kora/core': loadSource('packages/core/src/product-selection.ts'),
  './catalog-selection': loadSource('apps/storefront/src/lib/catalog-selection.ts'),
});
test('one precomputed rank per ID preserves existing visit order, ties and duplicate replacement', () => {
  const rows = Array.from({ length: 60 }, (_, i) => ({ id: 'item-' + i }));
  rows.push({ id: 'item-15', replaced: true });
  for (const seed of ['A', 'visit-B', '0123456789']) {
    const hash = id => { let n = 2166136261; for (const c of seed + id) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; };
    const expected = [...new Map(rows.map(row => [row.id, row])).values()].sort((a,b) => hash(a.id)-hash(b.id) || a.id.localeCompare(b.id));
    assert.deepEqual(Array.from(discovery.discoveryWindow(rows, seed)), expected);
  }
});

function discoveryFixture(immediateIndexes) {
  const reads = { cards: 0, metadata: 0 };
  const catalogue = Array.from({ length: 79 }, (_, index) => ({
    id: String(index), is_demo: false, category_id:'photo-'+index,
    availability: immediateIndexes.includes(index) || index === 16 ? 'available' : 'on_order',
    moderation_status: 'published',
    store_status: 'active',
  }));
  const readMetadata = async ids => Object.fromEntries(ids.map(id => [id, {
    condition: null,
    variants: [{
      variant_id: id, price_usd: 14, active: true, images: [],
      stock: id === '16' ? 0 : id === '67' ? null : 2,
    }],
  }]));
  const { readDiscovery } = loadSource('apps/storefront/src/lib/discovery-server.ts', {
    '@kora/api': ports['@kora/api'],
    'server-only': {},
    './discovery': discovery,
    './server': {
      publicApi: () => ({ catalog: {
        search: async ({ limit, offset }) => catalogue.slice(offset, offset + limit),
        cardsByIds: async ids => { reads.cards++; return ids.map(id => catalogue[Number(id)]); },
      } }),
      publicCatalogMetadata: ids => { reads.metadata++; return readMetadata(ids); },
    },
  });
  return { catalogue, readDiscovery, reads };
}

test('home reuses only current-request cards and sends just the visible batch of options', async () => {
  const { catalogue, readDiscovery, reads } = discoveryFixture(Array.from({ length: 40 }, (_, i) => i));
  const first = await readDiscovery('initial', 0);
  assert.deepEqual(reads, { cards: 0, metadata: 1 });
  assert.equal(Object.keys(first.metadata).length, 12);
  const withdrawn = first.windowIds[12];
  catalogue[Number(withdrawn)].store_status = 'suspended';
  const next = await readDiscovery('initial', first.next, first.windowIds);
  assert.deepEqual(reads, { cards: 1, metadata: 2 });
  assert.equal(next.products.length, 11);
  assert.equal(next.metadata[withdrawn], undefined);
});

test('Inicio prioritizes genuinely purchasable stock across windows and preserves each seeded order', async () => {
  const immediate = [1, 3, 5, 10, 12, 17, 21, 27, 61, 65, 67, 73, 78];
  const { catalogue, readDiscovery } = discoveryFixture(immediate);
  const seed = 'stock-first';
  const previousRank = [
    ...discovery.discoveryWindow(catalogue.slice(0, 60), seed),
    ...discovery.discoveryWindow(catalogue.slice(60), seed),
  ].map(row => row.id);
  const expectedAvailable = previousRank.filter(id => immediate.includes(Number(id)));
  const expectedLater = previousRank.filter(id => !immediate.includes(Number(id)));
  const first = await readDiscovery(seed, 0);
  const second = await readDiscovery(seed, first.next, first.windowIds);
  const nextWindow = await readDiscovery(seed, 60);
  assert.deepEqual(first.products.map(p => p.id), expectedAvailable.slice(0, 12));
  assert.deepEqual(second.products.map(p => p.id), [...expectedAvailable.slice(12), ...expectedLater.slice(0, 11)]);
  assert.deepEqual([...first.windowIds, ...nextWindow.windowIds], [...expectedAvailable, ...expectedLater]);
  assert.equal(first.categoryProducts.length, 0, 'cards without image paths are never artwork');
  assert.equal(second.stores, undefined);
});

test('Inicio starts with orders when no variant is immediately purchasable', async () => {
  const { readDiscovery } = discoveryFixture([]);
  const page = await readDiscovery('no-stock', 0);
  assert.equal(page.products.length, 12);
  assert.ok(page.products.some(product => product.availability === 'on_order'));
  for (const product of page.products) assert.equal(discovery.discoveryPriority(product, page.metadata[product.id]), 1);
  assert.equal(page.hasMore, true);
});
test('Inicio keeps category links and a catalog fallback when discovery fails', async () => {
  const source = ports['@/lib/discovery-server'];
  const original = source.readDiscovery;
  try {
    source.readDiscovery = async () => { throw Error('offline'); };
    const html = await render();
    assert.match(html, /href="\/buscar\?category=audio"/);
    assert.match(html, /role="status"/);
    assert.match(html, /href="\/buscar"/);
  } finally {
    source.readDiscovery = original;
  }
});

test('Inicio retains catalog navigation if promotions and categories cannot load', async () => {
  const source = ports['@/lib/server'];
  const original = source.publicApi;
  const existing = source.publicCategories;
  try {
    const offline = async () => { throw Error('offline'); };
    source.publicCategories = offline;
    source.publicApi = () => ({ catalog: { home: offline, cardsByIds: offline } });
    const html = await render();
    assert.match(html, /href="\/buscar"/);
    assert.doesNotMatch(html, /market-category-tile|<p>Error/);
  } finally {
    source.publicApi = original;
    source.publicCategories = existing;
  }
});

test('Inicio recovers the same departments and verified store links if the promotion read fails', async () => {
  const server = ports['@/lib/server'];
  const feed = ports['@/lib/discovery-server'];
  const original = { ...server };
  const restore = feed.readDiscovery;
  try {
    server.publicApi = () => ({ catalog: { home: async () => { throw Error('offline'); }, cardsByIds: async () => [] } });
    server.publicCategories = async () => [...categories, {id:'child', active:true, slug:'cables', parent_id:categories[0].id}];
    feed.readDiscovery = async () => ({
      categoryIds: ['child', categories[1].id], products: [],
      stores: [{id:'local', slug:'casa', name:'Tienda local', kind:'seller'}],
      categoryProducts: [{id:'card', image_path:'path/image.jpg', category_id:'child'}],
    });
    const html = await render();
    assert.match(html, /category=tecnologia/);
    assert.match(html, /data-photo-id="card"/);
    assert.match(html, /category=audio/);
    assert.doesNotMatch(html, /category=(cables|mascotas)/);
    assert.match(html, /href="\/tienda\/casa">Tienda local/);
  } finally { Object.assign(server, original); feed.readDiscovery = restore; }
});

test('only current checked recommended products appear when the rotating feed is offline', async () => {
  const server = ports['@/lib/server'];
  const feed = ports['@/lib/discovery-server'];
  const original = server.publicApi;
  const restore = feed.readDiscovery;
  const card = { moderation_status:'published',store_status:'active',is_demo:false,price_usd:9,availability:'available',stock_total:2 };
  try {
    feed.readDiscovery = async () => { throw Error('offline'); };
    server.publicApi = () => ({ catalog: {
      home: async () => ({ categories, recommended:[
        {...card, id:'first',title:'Vigente'}, {...card,id:'hidden',title:'Retirado'},
        {...card,id:'fake',is_demo:true,title:'Muestra'}, {...card,id:'closed',store_status:'paused',title:'Pausado'},
      ] }), cardsByIds: async () => [],
    } });
    const calls = [];
    server.publicCatalogMetadata = async ids => { calls.push(Array.from(ids)); return { first:{} }; };
    const html = await render();
    assert.deepEqual(calls, [['first','hidden']]);
    assert.match(html, /Productos destacados/);
    assert.match(html, /Vigente/);
    assert.doesNotMatch(html, /Retirado|Muestra|Pausado|No pudimos/);
    server.publicCatalogMetadata = async () => { throw Error('offline'); };
    const withoutOptions = await render();
    assert.doesNotMatch(withoutOptions, /Vigente|Retirado|Muestra|Pausado/);
    assert.match(withoutOptions, /Explorar el catálogo/);
  } finally { server.publicApi = original; delete server.publicCatalogMetadata; feed.readDiscovery = restore; }
});

test('only published real sellers are used for recovery and artwork stays stable across visits without extra reads', async () => {
  const { catalogue, readDiscovery, reads } = discoveryFixture([0,1,2,3,4,5]);
  for (let i = 0; i < 6; i++) Object.assign(catalogue[i], {
    store_id:'a', store_slug:'real', store_name:'Tienda real', store_kind:'seller',
    image_path:i + '.webp', category_id:'audio', price_usd:5, stock_total:2, popularity:i,
  });
  Object.assign(catalogue[3], { store_id:'closed', store_status:'suspended' });
  Object.assign(catalogue[4], { store_id:'sample', is_demo:true });
  Object.assign(catalogue[5], { store_id:'draft', moderation_status:'draft' });
  for (const seed of ['one','two']) {
    const first = await readDiscovery(seed, 0);
    assert.deepEqual(Array.from(first.stores, s => s.id), ['a']);
    assert.deepEqual(Array.from(first.categoryProducts, item => item.id), ['2']);
  }
  assert.deepEqual(reads, { cards:0, metadata:2 });
});

test('when both feeds fail, prefer confirmed coverage over linking to an empty department', async () => {
  const server = ports['@/lib/server'];
  const feed = ports['@/lib/discovery-server'];
  const original = server.publicApi;
  const restore = feed.readDiscovery;
  try {
    const offline = async () => { throw Error('offline'); };
    const catalog = { home:offline, cardsByIds:offline, categoryCoverage:async () => [categories[1].id] };
    feed.readDiscovery = offline;
    server.publicApi = () => ({ catalog });
    const html = await render();
    assert.match(html, /category=audio/);
    assert.doesNotMatch(html, /category=mascotas/);
    assert.match(html, /Explorar el catálogo/);
    catalog.categoryCoverage = offline;
    assert.match(await render(), /category=mascotas/);
  } finally { server.publicApi = original; feed.readDiscovery = restore; }
});
