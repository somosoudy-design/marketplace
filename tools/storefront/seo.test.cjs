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
const bindings = { './env': { env: { url: 'https://catalog.invalid' } } };
function load(file) {
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const output = {};
  vm.runInNewContext(code, { exports: output, Headers, Response, URL, btoa, atob, require(name) {
    if (name in bindings) return bindings[name];
    if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name + '.ts'));
    return createRequire(file)(name);
  } });
  return output;
}
bindings['@kora/core'] = Object.assign({}, ...['store-link', 'product-selection', 'commerce-presentation', 'option-swatch']
  .map(name => load(root + '/packages/core/src/' + name + '.ts')));
bindings['@kora/core/store-link'] = bindings['@kora/core'];
bindings['@kora/core/catalog-terms'] = load(root + '/packages/core/src/catalog-terms.ts');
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
test('category snippets use actual product families, steer clear of demos and pick a public cover', async () => {
  const catalog = [
    { ...item, is_demo: true, image_path:'demo/old.jpg', title:'Micrófono' },
    { ...item, image_path:'card/01.webp', title:'Corneta JBL' },
    { ...item, image_path:'card/02.webp', title:'Audífonos de estudio' },
  ];
  bindings['./server'] = {
    publicListing: async () => catalog,
    publicCategories: async () => [{ slug:'audio', name:'Audio' }],
  };
  const { listingMetadata, departmentCopy } = load(src + 'lib/catalog-seo.ts');
  const initial = await listingMetadata({ category:'audio' });
  assert.equal(initial.title, 'Audio en Venezuela');
  assert.equal(initial.openGraph.images[0].alt, 'Corneta JBL');
  assert.equal(initial.twitter.images[0].url, 'https://catalog.invalid/catalog/card/01.webp');
  catalog.push({ ...item, title:'Micrófono portátil' });
  const populated = await listingMetadata({ category:'audio' });
  assert.match(populated.title, /Audífonos, cornetas y micrófonos/);
  assert.ok(populated.description.length <= 155);
  assert.equal(populated.alternates.canonical, '/buscar?category=audio');
  assert.match(departmentCopy({ slug:'accesorios', name:'Accesorios' }, ['Blusa']).heading, /Moda y accesorios/);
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
  assert.equal(p.offers.seller['@id'], 'https://mayami.app/#tienda');
  assert.equal(p.offers.seller.url, 'https://mayami.app/tienda/mayami');
  const external = graph({ ...product, store_id: 'third', store_slug: 'independiente', store: { id:'third', name:'Independiente' } })['@graph'][0];
  assert.equal(external.offers.seller.url, 'https://mayami.app/tienda/independiente');
  assert.equal(external.offers.seller['@id'], undefined);
  assert.equal(external.offers.seller.name, 'Independiente');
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
test('each prebuilt screen returns the matching HTML or full RSC without sharing the visitor URL or session', async () => {
  const { staticPage, shellPages } = await import('../../apps/storefront/edge/pages.mjs');
  assert.ok(shellPages.includes('cuenta/preferencias'));
  for (const page of shellPages) for (const rsc of [true, false]) {
    const url = new URL('https://mayami.app/' + page + '?volver=%2Fcheckout');
    const request = new Request(url, { headers: { cookie: 'local=test', ...(rsc ? { RSC: '1' } : {}) } });
    const assets = { fetch: async r => {
      assert.equal(r.url, 'https://mayami.app/_mayami/test/' + page + (rsc ? '.rsc.txt' : '.html.txt'));
      assert.equal(r.headers.get('cookie'), null);
      return new Response('original', { headers: { 'Set-Cookie': 'forbidden' } });
    } };
    const response = await staticPage(request, url, assets, 'test');
    assert.equal(response.status, 200);
    assert.equal(await response.text(), 'original');
    assert.equal(response.headers.get('set-cookie'), null);
    assert.equal(response.headers.get('content-type'), rsc ? 'text/x-component' : 'text/html; charset=utf-8');
    assert.match(response.headers.get('cache-control'), /no-store/);
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.equal(response.headers.has('x-robots-tag'), !['contacto', 'terminos', 'privacidad', 'devoluciones'].includes(page));
  }
});
test('dynamic URLs, server actions, segment requests and missing files still reach Next', async () => {
  const { staticPage } = await import('../../apps/storefront/edge/pages.mjs');
  const skip = async (path, init = {}, assets = { fetch: () => assert.fail('unexpected static read') }) => {
    const url = new URL(path, 'https://mayami.app');
    assert.equal(await staticPage(new Request(url, init), url, assets, 'test'), null);
  };
  for (const path of ['/', '/auth/callback', '/buscar', '/pedidos/123', '/pagar/123', canonical, '/api/reference-rate']) await skip(path);
  await skip('/cuenta', { method: 'POST' });
  for (const h of ['next-action', 'next-router-segment-prefetch', 'authorization', 'range']) await skip('/carrito', { headers: { [h]: 'x' } });
  await skip('/cuenta', {}, { fetch: async () => new Response('missing', { status: 404 }) });
});
const { publicEndpoint } = load(src + '../edge/anonymous.ts');
const config = { NEXT_PUBLIC_SUPABASE_URL: 'https://mimnotafmfasvwrclxan.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'sb_publishable_test' };
test('the build exports only the same anonymous configuration already used by the client', async () => {
  const { storefrontConfig } = await import('./prepare-edge-pages.mjs');
  assert.deepEqual(storefrontConfig({ ...config, OTHER_ENV: 'not-for-publication' }), config);
  assert.deepEqual(storefrontConfig({ ...config, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'unrelated' }), {});
  assert.deepEqual(storefrontConfig({ ...config, NEXT_PUBLIC_SUPABASE_URL: 'https://other.invalid' }), {});
});
test('edge reads share the endpoint logic without sending the client session or URL upstream', async () => {
  const call = async (path, data, body) => {
    const seen = [];
    const request = new Request('https://mayami.app' + path + '?extra=private', {
      headers: { 'content-type': 'application/json', 'cookie': 'private', authorization: 'private' },
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    });
    const result = await publicEndpoint(request, path, config, async (target, init) => {
      assert.equal(new URL(target).origin, config.NEXT_PUBLIC_SUPABASE_URL);
      assert.doesNotMatch(target, /private/);
      assert.equal(init.headers.get('cookie'), null);
      assert.equal(init.headers.get('authorization'), null);
      assert.equal(init.headers.get('apikey'), config.NEXT_PUBLIC_SUPABASE_ANON_KEY);
      assert.equal(init.cache, 'no-store');
      assert.equal(init.redirect, 'manual');
      seen.push(init.body && JSON.parse(init.body));
      return Response.json(target.includes('/categories?') ? [] : data);
    });
    assert.equal(result.status, 200);
    return { result, seen };
  };
  const map = await call('/sitemap.xml', [item]);
  assert.equal(map.seen.length, 2);
  assert.match(await map.result.text(), /\/p\/i\/DxHmVhBDSDmB62i1faFWZg/);
  const rate = await call('/api/reference-rate', { source: 'live', available: true, rate: 11, extra: 'private' });
  assert.deepEqual(await rate.result.json(), { rate: 11 });
  assert.deepEqual(rate.seen, [{ p_pair: 'USD/VES' }]);
  const preview = await call('/api/suggestions', [item, { ...item, is_demo: true }], { term: ' Planta ' });
  assert.deepEqual(await preview.result.json(), [{ title: item.title, slug: item.slug, code: canonical.slice(5) }]);
  assert.deepEqual(preview.seen, [{ p_query: 'Planta', p_limit: 6 }]);
});
test('lightweight reads ignore other projects, elevated credentials and unrelated paths', async () => {
  const send = () => assert.fail('unexpected read');
  const req = new Request('https://mayami.app/sitemap.xml');
  for (const overrides of [{ NEXT_PUBLIC_SUPABASE_URL: 'https://other.invalid' }, { NEXT_PUBLIC_SUPABASE_ANON_KEY: 'invalid' },
    { NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test.' + btoa(JSON.stringify({ role: 'service_role', ref: 'mimnotafmfasvwrclxan' })) + '.test' }]) {
    assert.equal(await publicEndpoint(req, '/sitemap.xml', { ...config, ...overrides }, send), null);
  }
  assert.equal(await publicEndpoint(req, '/api/checkout', config, send), null);
  const failed = await publicEndpoint(req, '/sitemap.xml', config, async () => new Response('unavailable', { status: 500 }));
  assert.equal(failed.status, 503);
  assert.equal(failed.headers.get('cache-control'), 'no-store');
  let calls = 0;
  const moved = await publicEndpoint(req, '/sitemap.xml', config, async (_, init) => {
    calls++;
    assert.equal(init.redirect, 'manual');
    return Response.redirect('https://other.invalid', 307);
  });
  assert.equal(moved.status, 503);
  assert.equal(calls, 1);
});

test('uses a real detail instead of repeating a brand, title or half a sentence', () => {
  const { productIntro, productSnippet, storeSnippet, availabilityNote } = load(src + 'lib/catalog-copy.ts');
  const powder = { ...product, title: 'Polvo Natural Salomé', subtitle: 'Salomé',
    description: 'Polvo Natural – Salomé\n\nAcabado mate de textura fina. Disponible en varios tonos.' };
  assert.equal(productIntro(powder), 'Acabado mate de textura fina. Disponible en varios tonos.');
  assert.match(productSnippet(powder, 'MAYAMI'), /^Polvo Natural Salomé\. Acabado mate/);
  const full = 'Sella tu maquillaje y controla el brillo con un polvo suelto de partícula extra fina que deja un acabado mate natural, sin efecto flashback.';
  const corrected = { ...powder, subtitle: 'Sella tu maquillaje y controla el brillo…', description: powder.title + '\n' + full };
  assert.equal(productIntro(corrected), full);
  assert.equal(productIntro({ ...corrected, subtitle:null, description:'Características principales\n• Acabado mate natural' }), 'Acabado mate natural');
  assert.equal(productIntro({ ...corrected, description:'Palabra '.repeat(50), highlights:['Textura extra fina'] }), 'Textura extra fina');
  assert.doesNotMatch(productSnippet(corrected, 'MAYAMI'), /\s(sin|en|o|un|con|de|y)…$/);
  const line = 'Estabilización y seguimiento durante la grabación con el celular.';
  const long = { ...product, title: 'Soporte', subtitle: line + ' Detalle'.repeat(12) + ' integrad' };
  assert.equal(productIntro(long), line);
  assert.ok(productSnippet(long, 'Tienda').length <= 155);
  const active = { ...long, availability: 'on_order' };
  const inactive = { ...long, availability: 'unavailable' };
  assert.match(productSnippet(active, 'Tienda'), /^Por encargo\./);
  assert.match(productSnippet(inactive, 'Tienda'), /^No disponible\./);
  assert.equal(availabilityNote('sold_out'), 'Agotado');
  assert.notEqual(storeSnippet('Tienda A', 'Gestionado por MAYAMI'), storeSnippet('Tienda B', 'Gestionado por MAYAMI'));
  assert.equal(productIntro({ ...product, description: null, subtitle: null }), null);
});

test('only genuine product-level totals in range may be marked up as ratings', () => {
  const rated = graph({ ...product, rating_avg: 4.51, rating_count: 7 })['@graph'][0].aggregateRating;
  assert.deepEqual({ ...rated }, { '@type': 'AggregateRating', ratingValue: 4.5, ratingCount: 7 });
  for (const [rating_avg, rating_count] of [[0, 7], [5, 0], [null, 1], [4, 1.5], [7, 2], [3, -1]]) {
    assert.equal(graph({ ...product, rating_avg, rating_count })['@graph'][0].aggregateRating, undefined);
  }
});

test('an alternative is explicit, from the same seller and reviewed. Never replace a current selection', () => {
  const { alternativeLink, needsAlternative } = load(src + 'lib/product-alternative.ts');
  const other = { ...product, id: 'cb14ec8d-fb58-4abb-99a3-e91956b693e6', availability: 'on_order' };
  const sold = { ...product, availability: 'unavailable' };
  const reviewed = { ...metadata, product_id: other.id };
  const offer = (row = other, info = reviewed, base = sold) => alternativeLink(base, [row], { [other.id]: info });
  assert.equal(offer().label, 'Ver opción por encargo');
  assert.equal(offer().href, '/p/i/yxTsjftYSruZo-kZVraT5g');
  assert.equal(offer({ ...other, availability: 'available' }).label, 'Ver opción disponible');
  assert.equal(offer(other, reviewed, product), undefined);
  for (const change of [{ id: product.id }, { title: 'Planta XL' }, { store_id: 'another' }, { category_id: 'another' },
    { moderation_status: 'draft' }, { is_demo: true }, { availability: 'unavailable' }]) {
    assert.equal(offer({ ...other, ...change }).href, '/buscar?category=hogar');
  }
  for (const info of [null, { ...reviewed, condition: 'refurbished' }, { ...reviewed, product_id: 'another' },
    { ...reviewed, variants: [{ ...variant, stock: 0 }] }]) {
    assert.equal(offer(other, info).href, '/buscar?category=hogar');
  }
  assert.equal(needsAlternative({ ...product, catalog_metadata: { ...metadata, variants: [
    { ...variant, stock: 0 }, { ...variant, stock: 2 },
  ] } }), false);
});

test('recommendations prefer real category matches over popularity, using only reviewed offers', () => {
  const { recommendationCandidates: suggest, buyableRecommendations: eligible } = load(src + 'lib/product-alternative.ts');
  const current = { ...product, title: 'Monstera decorativa impresa en 3D con maceta' };
  const rose = { ...item, id: 'rose', title: 'Rosa eterna decorativa impresa en 3D' };
  const pot = { ...item, id: 'pot', title: 'Maceta cuadrada', store_id: 'b' };
  const protein = { ...item, id: 'food', title: 'Proteína en polvo' };
  const related = [protein, pot, current, { ...current, id: 'twin' }, rose, { ...rose, id:'hidden', is_demo: true },
    { ...rose, id: 'other', category_id: 'other' }, { ...rose, id: 'sold', availability: 'sold_out' },
    { ...rose, id: 'closed', store_status: 'suspended' }];
  const selected = suggest({ ...current, related });
  assert.deepEqual(Array.from(selected, p => p.id), ['rose', 'pot']);
  assert.equal(related[0], protein);
  assert.equal(suggest({ ...current, related, is_demo: true }).length, 0);
  assert.equal(suggest({ ...current, title: 'Vela de vainilla', related: [pot, protein] })[0], protein);
  const others = [rose, { ...rose, id:'duplicate' }, pot];
  const published = id => ({ ...metadata, product_id: id });
  assert.deepEqual(Array.from(eligible(others, { rose: published('rose'), duplicate: published('duplicate'), pot: published('rose') })), [rose]);
  assert.equal(eligible(others, { rose: { ...published('rose'), variants: [{ ...variant, stock: 0 }] } }).length, 0);
  assert.equal(eligible(others, {}).length, 0);
  const mic = { ...item, id:'mic', title:'Micrófono profesional' };
  assert.equal(suggest({ ...current, title:'Microfono negro de mano', related:[mic,{ ...protein, title:'Reloj negro' }] }).length, 1);
});

test('preferences stay private on a cold visit, a HEAD request and route transitions', async () => {
  const {staticPage}=await import('../../apps/storefront/edge/pages.mjs');
  const url=new URL('https://mayami.app/cuenta/preferencias?volver=/carrito');
  const assets={fetch:async request=>{
    assert.equal(request.url,'https://mayami.app/_mayami/unit/cuenta/preferencias.html.txt');
    assert.equal(request.headers.has('cookie'),false);
    return new Response('public shell');
  }};
  const res=await staticPage(new Request(url,{method:'HEAD',headers:{cookie:'demo=test'}}),url,assets,'unit');
  assert.equal(res.headers.get('x-robots-tag'),'noindex, nofollow');
  assert.match(res.headers.get('cache-control'),/no-store/);
  assert.equal(await res.text(),'');
  const auth=new Request(url,{headers:{authorization:'Bearer fixture'}});
  assert.equal(await staticPage(auth,url,assets,'unit'),null);
});

test('only publish a single explicit, visible brand and ignore generic or ambiguous labels', () => {
  const copy = load(src + 'lib/catalog-copy.ts');
  const wrap = fields => graph({ ...product, ...fields })['@graph'][0];
  assert.equal(wrap({ description: 'Detalles\n• Marca: Salomé\nModelo: Dúo' }).brand.name, 'Salomé');
  assert.equal(wrap({ highlights: ['Marca: SHEIN'] }).brand.name, 'SHEIN');
  assert.equal(wrap({ description: '**Marca:** Casa Azul', brand_name: 'CASA AZUL' }).brand.name, 'CASA AZUL');
  for (const description of ['Compatible con marca: Apple', 'Marca y modelo: ABC', 'Marca: No aplica',
    'Marca: Genérica', 'Marca: ACME / ABC', 'Marca: </script>', 'Marca: ACME\nMarca: ABC']) {
    assert.equal(wrap({ title: 'X para teléfonos', description }).brand, undefined);
  }
  assert.equal(copy.publishedBrand({ brand_name: 'Marca A', highlights: ['Marca: B'] }), undefined);
});

test('legacy sizes, numbered shades and colors have distinct offers and keep the canonical parent', () => {
  const sample = (labels, extra = {}) => graph({ ...product, ...extra, catalog_metadata: { ...metadata,
    variants: labels.map((title, i) => ({ ...variant, title, price_usd: 10+i, variant_id: variant.variant_id.slice(0,-1)+i })) } })['@graph'];
  for (const [labels, axis, expected, fields] of [
    [['Mix gris/blanco / Talla Petite XS', 'Mix gris/blanco / Talla S'], 'size', 'Petite XS'],
    [['Tono 02 – beige', 'Tono 03 – marfil'], 'color', 'Tono 02 – beige'],
    [['Negro', 'Gris'], 'color', 'Negro'],
    [['Fair', 'Nude'], 'color', 'Fair', { description: 'Tonos: 2 a elegir.' }],
    [['Verde claro', 'Azul'], 'color', 'Verde claro', { description: 'Colores: 2 a elegir' }],
  ]) {
    const group = sample(labels, fields)[0];
    assert.equal(group['@type'], 'ProductGroup');
    assert.equal(group.url, 'https://mayami.app' + canonical);
    assert.equal(group.variesBy.join(','), 'https://schema.org/' + axis);
    assert.equal(group.hasVariant[0][axis], expected);
    assert.equal(group.hasVariant[1].offers.price, 11);
    assert.equal(group.hasVariant[1].url, group.hasVariant[1].offers.url);
    assert.notEqual(group.hasVariant[0].url, group.hasVariant[1].url);
  }
  for (const labels of [['iPhone 12', 'iPhone 13'], ['Letra A', 'Letra B'], ['Fair', 'Nude'],
    ['Talla M', 'Talla S', 'Pack mixto'], ['Talla M', 'Talla S', 'Rojo / Talla S']]) {
    const nodes = sample(labels, { description: 'Tonos: 9 a elegir.' });
    assert.equal(nodes.filter(v => v['@type'] === 'Product').length, labels.length);
  }
});
