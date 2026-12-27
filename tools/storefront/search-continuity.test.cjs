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
function load(file, ports, globals = {}) {
  const m = { exports: {} };
  const source = fs.readFileSync(root + '/apps/storefront/src/' + file, 'utf8');
  new vm.Script(ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText).runInNewContext({ exports: m.exports, URLSearchParams, URL, setTimeout: fn => { pendingRestore = fn; return 1; }, clearTimeout: () => { pendingRestore = null; }, window: typeof browserWindow === 'undefined' ? undefined : browserWindow, ...globals, require: n => {
    if (n === 'react/jsx-runtime') return req(n);
    if (n === '@kora/core/catalog-price-range') return load('../../../packages/core/src/catalog-price-range.ts', {});
    if (n === '@/lib/catalog-price-range' || n === './catalog-price-range') return load('lib/catalog-price-range.ts', {});
    if (n === '@kora/core/catalog-terms' && file === 'lib/search-suggestions.ts') return load('../../../packages/core/src/catalog-terms.ts', {});
    if (n in ports) return ports[n];
    throw Error('Unexpected import ' + n);
  }});
  return m.exports;
}
let pathname = '/buscar', query = '';
let restoreEffect, pendingRestore;
const fieldRef = { current: { value: '' } };
const eventListeners = new Map();
const browserWindow = { location: { href: 'http://localhost/buscar?q=audio' }, addEventListener: (name, fn) => eventListeners.set(name, fn), removeEventListener: (name, fn) => { if (eventListeners.get(name) === fn) eventListeners.delete(name); } };
const { HeaderSearchInput } = load('components/header-search-input.tsx', {
  react: { useRef: () => fieldRef, useEffect: fn => { restoreEffect = fn; } },
  'next/navigation': { usePathname: () => pathname, useSearchParams: () => new URLSearchParams(query) },
});
for (const [route, params, expected] of [['/tienda/mayami', 'q=audio', 'audio'], ['/buscar', 'q=aud%C3%ADfonos', 'audífonos'], ['/buscar', 'q=tablet+roja', 'tablet roja'], ['/buscar', '', ''], ['/', 'q=otra', ''], ['/carrito', 'q=otra', '']]) {
  test(`header reflects only catalog query: ${route} ${params}`, () => {
    pathname = route; query = params;
    const element = HeaderSearchInput();
    assert.equal(element.props.defaultValue, expected);
    assert.equal(element.props.name, 'q');
    assert.equal(element.props.type, 'search');
    assert.equal(element.key, `${route}:${expected}`);
  });
}
const Link = ({ children, href, prefetch: _prefetch, ...props }) => React.createElement('a', { href, ...props }, children);
const { Empty, CatalogRecovery } = load('components/states.tsx', {
  react: React, 'next/navigation': { useRouter: () => ({}) }, 'next/link': { default: Link },
  'lucide-react': Object.fromEntries(['SearchX', 'RefreshCw', 'WifiOff', 'Heart', 'ShoppingBag', 'Store'].map(name => [name, () => null])),
});
const searchCalls = [];
let searchRows = [], categoryRows = [], coveredRows = null;
const nav = load('lib/catalog-navigation.ts', { react: React, 'next/navigation': { useRouter: () => ({}) } });
const actualFilters = load('components/search-filters.tsx', { react: React, '@/lib/catalog-navigation': nav, 'next/link': { default: Link }, 'lucide-react': { SlidersHorizontal: () => null, X: () => null } });
const actualSort = load('components/search-sort.tsx', { react: React, '@/lib/catalog-navigation': nav });
test('catalog forms omit empty fields and default sort without losing accents, zero or store scope', () => {
  assert.equal(nav.catalogDestination('/buscar', new URLSearchParams('sort=relevance&category=audio&availability=&min=&max=')), '/buscar?category=audio');
  assert.equal(nav.catalogDestination('/buscar', [['q', '  ']]), '/buscar');
  assert.equal(nav.catalogDestination('/tienda/mayami', [['q', '  café & té '], ['min', '0'], ['sort', 'price_desc']]),
    '/tienda/mayami?q=caf%C3%A9+%26+t%C3%A9&min=0&sort=price_desc');
});
test('catalog navigation keeps the document, closes the keyboard and leaves non-local submissions alone', () => {
  const pushed = [];
  const win = { location: new URL('https://mayami.app/') };
  let blurred = false;
  const field = { value: ' audio ', blur: () => { blurred = true; } };
  const form = { action: 'https://mayami.app/buscar', querySelector: () => field };
  const { useCatalogSubmit } = load('lib/catalog-navigation.ts', {
    react: { useTransition: () => [false, fn => fn()] },
    'next/navigation': { useRouter: () => ({ push: path => pushed.push(path) }) },
  }, { window: win, FormData: class { constructor() { return [['q', field.value]]; } } });
  const submit = useCatalogSubmit().submit;
  let prevented = 0;
  submit({ currentTarget: form, preventDefault: () => prevented++ });
  assert.equal(blurred, true);
  assert.equal(field.value, 'audio');
  form.action = 'https://other.example/';
  submit({ currentTarget: form, preventDefault: () => prevented++ });
  assert.deepEqual(pushed, ['/buscar?q=audio']);
  assert.equal(prevented, 1);
});
test('submitting filters replaces just the open sheet and an equivalent price keeps the scroll position', () => {
  const moves = [];
  const win = {
    location: new URL('https://mayami.app/buscar?min=29.9'),
    scrollTo: () => moves.push('top'),
  };
  const form = { action: 'https://mayami.app/buscar', querySelector: () => null };
  let amount = '29,90';
  const { useCatalogSubmit } = load('lib/catalog-navigation.ts', {
    react: { useTransition: () => [false, fn => fn()] },
    'next/navigation': { useRouter: () => ({ replace: path => moves.push(path) }) },
  }, { window: win, FormData: class { constructor() { return [['min', amount]]; } } });
  const submit = useCatalogSubmit().submit;
  let prevented = 0;
  const event = { currentTarget: form, preventDefault: () => prevented++ };
  assert.equal(submit(event, true), undefined);
  assert.deepEqual(moves, []);
  assert.equal(submit(event), undefined);
  assert.deepEqual(moves, ['top']);
  amount = '41,75';
  assert.equal(submit(event, true), true);
  assert.deepEqual(moves, ['top', '/buscar?min=41.75']);
  assert.equal(prevented, 3);
});
test('a tap on the mobile search tab focuses the visible input and does not discard the current page', () => {
  let selected = false;
  const input = { getClientRects: () => [1], focus: () => { doc.activeElement = input; }, select: () => { selected = true; } };
  const doc = { querySelector: () => input };
  const { MobileNavigation } = load('components/mobile-navigation.tsx', {
    './link-progress': { LinkProgress: () => null },
    'next/link': { default: Link }, 'lucide-react': { House: 'svg', Search: 'svg', ShoppingBag: 'svg', UserRound: 'svg' },
  }, { document: doc });
  const search = MobileNavigation({ pathname: '/buscar', cartUnits: 0, cartKnown: true }).props.children.find(link => link.props.href === '/buscar');
  let prevented = 0;
  search.props.onClick({ button: 0, preventDefault: () => prevented++ });
  assert.equal(selected, true);
  search.props.onClick({ button: 0, ctrlKey: true, preventDefault: () => prevented++ });
  assert.equal(prevented, 1);
});
const taxonomy = load('lib/catalog-taxonomy.ts', {});
test('a slow link signals its own transition and clears on completion or cancellation', () => {
  let pending = false;
  const { LinkProgress } = load('components/link-progress.tsx', { 'next/link': { useLinkStatus: () => ({ pending }) } });
  assert.equal(LinkProgress(), null);
  pending = true;
  assert.equal(LinkProgress().props.className, 'link-progress');
  pending = false;
  assert.equal(LinkProgress(), null);
});
const Search = load('app/buscar/catalog-results.tsx', {
  '@kora/core': require('../../packages/core/src/store-link.ts'),
  './search.css': {}, 'next/link': { default: Link },
  'lucide-react': { ArrowRight: () => null, CheckCircle2: () => null, ChevronDown: () => null, SlidersHorizontal: () => null, X: () => null },
  '@/lib/server': { publicCategories: async () => { if (categoryRows == null) throw Error('Offline'); return categoryRows; },
    publicCollection: async slug => slug === 'vencida' ? null : { slug, title: 'Sonido en casa', subtitle: 'Selección semanal' },
    publicListing: async (category, store, page) => { searchCalls.push({ category, store, offset: (page - 1) * 24, limit: 25 }); return searchRows; },
    publicApi: () => ({ catalog: { categoryCoverage: async store => typeof coveredRows === 'function' ? coveredRows(store) : coveredRows, search: async args => { searchCalls.push(args); return searchRows; }, store: async slug => ({ id: slug, slug, name: slug === 'milyedent' ? 'MilyeDent' : 'Tienda conocida', status: 'active', logo_path: null }) } }), publicCatalogMetadata: async ids => Object.fromEntries(ids.map(id => [id, {}])) },
  '@/components/product-card': { ProductGrid: ({ products }) => React.createElement('div', { 'data-items': products.length }) },
  '@/components/states': { Empty },
  '@/components/catalog-failure': { Failure: () => null },
  '@/components/search-filters': actualFilters,
  '@/components/search-sort': actualSort,
  '@/components/search-retry': load('components/search-retry.tsx', { '@/lib/catalog-navigation': nav }),
  '@/lib/catalog-taxonomy': taxonomy,
  '@/lib/site-index': { siteOrigin: 'https://mayami.app', categoryPath: slug => '/buscar?category=' + encodeURIComponent(slug) },
  '@/lib/structured-data': { jsonLd: v => JSON.stringify(v).replaceAll('<', '\\u003c') },
  '@/lib/search-suggestions': load('lib/search-suggestions.ts', {}),
  '@/lib/store-presentation': require('../../apps/storefront/src/lib/store-presentation.ts'),
  '@/components/store-profile': { StoreProfile: ({ store }) => React.createElement('h1', null, store.name) },
}).default;
async function markup(params) { return renderToStaticMarkup(await Search({ query: params })); }
test('filter choices respect public store coverage, keep ancestors and never strand a legacy selection', async () => {
  categoryRows = [
    { id: 't', slug: 'tec', name: 'Tecnología', parent_id: null, sort: 1 },
    { id: 'u', slug: 'usb', name: 'Cables', parent_id: 't', sort: 2 },
    { id: 'm', slug: 'mascotas', name: 'Mascotas', parent_id: null, sort: 3 },
  ];
  try {
    coveredRows = ['u'];
    const live = await markup({});
    assert.match(live, /value="tec"/);
    assert.match(live, /value="usb"/);
    assert.doesNotMatch(live, /value="mascotas"/);
    const legacy = await markup({ category: 'mascotas' });
    assert.match(legacy, /Aún no hay productos en Mascotas/);
    assert.match(legacy, /href="\/buscar\?category=tec"/);
    assert.doesNotMatch(legacy, /class="(filter-toggle|search-sort|results-count)"|category=mascotas/);
    const filtered = await markup({ category: 'mascotas', min: '10' });
    assert.match(filtered, /value="mascotas"/);
    assert.match(filtered, /Quitar rango de precios/);
    let filteredStore;
    coveredRows = store => { filteredStore = store; return ['m']; };
    const scoped = await markup({ store: 'mayami' });
    assert.equal(filteredStore, 'mayami');
    assert.doesNotMatch(scoped, /value="tec"/);
    coveredRows = () => { throw Error('Incomplete coverage'); };
    assert.match(await markup({}), /value="mascotas"/);
  } finally { categoryRows = []; coveredRows = null; }
});
test('published departments and children are ordinary links and share the visible breadcrumb path', async () => {
  categoryRows = [
    { id: 't', slug: 'tecnologia', name: 'Tecnología', parent_id: null, sort: 0 },
    { id: 'c', slug: 'hubs-y-cables', name: 'Hubs y cables', parent_id: 't', sort: 1 },
    { id: 'e', slug: 'vacia', name: 'Sin resultados', parent_id: 't', sort: 2 },
  ];
  coveredRows = ['c'];
  searchRows = [{ id: 'one' }];
  try {
    const root = await markup({});
    assert.match(root, /Explorar categorías[\s\S]+href="\/buscar\?category=tecnologia"/);
    const parent = await markup({ category: 'tecnologia' });
    assert.match(parent, /Subcategorías de Tecnología[\s\S]+href="\/buscar\?category=hubs-y-cables"/);
    assert.doesNotMatch(parent, /category=vacia/);
    const child = await markup({ category: 'hubs-y-cables' });
    const trail = JSON.parse(child.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
    assert.equal(trail['@type'], 'BreadcrumbList');
    assert.deepEqual(trail.itemListElement.map(x => x.name), ['Inicio', 'Catálogo', 'Tecnología', 'Hubs y cables']);
    assert.equal(trail.itemListElement[3].item, 'https://mayami.app/buscar?category=hubs-y-cables');
    assert.match(child, /href="\/buscar\?category=tecnologia"[^>]*aria-label="Volver a Tecnología"/);
    assert.doesNotMatch(child, /category-rail/);
    for (const scoped of [{ q: 'cable' }, { store:'mayami' }, { min:'1' }, { page:'2' }, { sort:'newest' }]) {
      assert.doesNotMatch(await markup({ category:'tecnologia', ...scoped }), /category-rail|BreadcrumbList/);
    }
  } finally { searchRows = []; categoryRows = []; coveredRows = null; }
});
test('a direct link to an empty category offers a fresh search beyond that category', async () => {
  categoryRows = [{ id: 'pets', slug: 'mascotas', name: 'Mascotas', sort: 1, parent_id: null }];
  try {
    const html = await markup({ category: 'mascotas' });
    assert.match(html, /Aún no hay productos en Mascotas/);
    assert.match(html, /href="\/buscar"[^>]*>Ver todo el catálogo/);
    const form = html.split('class="empty-search"')[1].split('</form>')[0];
    assert.match(form, /Buscar en todo el catálogo/);
    assert.doesNotMatch(form, /name="category"|name="sort"/);
    assert.doesNotMatch(html, /class="empty-departments"|class="filter-toggle"/);
  } finally { categoryRows = []; }
});
test('retry search keeps a native form, shares in-app navigation and announces pending results', async () => {
  function submit() {}
  const { SearchRetry } = load('components/search-retry.tsx', { '@/lib/catalog-navigation': { useCatalogSubmit: () => ({ pending: true, submit }) } });
  const form = SearchRetry({ query: 'café', action: '/tienda/mayami', label: 'Editar búsqueda' });
  assert.equal(form.props.action, '/tienda/mayami');
  assert.equal(form.props.onSubmit, submit);
  const html = renderToStaticMarkup(form);
  assert.match(html, /aria-busy="true"/);
  assert.match(html, /name="q"[^>]*value="café"/);
  assert.match(html, /disabled="">Buscando…/);
  assert.match(html, /role="status">Buscando productos…/);
});
test('empty first page offers catalog reset', async () => {
  const html = await markup({ q: 'nada' });
  assert.match(html, /No encontramos productos/);
  assert.match(html, /<h1>No encontramos productos<\/h1>/);
  assert.match(html, /href="#header-product-query">Editar búsqueda[\s\S]+Ver todo el catálogo/);
  assert.doesNotMatch(html, /nada|filter-toggle|catalog-sort|empty-search-query/);
  assert.match(html, /href="\/buscar"[^>]*>Ver todo el catálogo/);
  assert.doesNotMatch(html, /Volver a la página anterior/);
});
test('editing a missed query selects the actual header field on tap, with a native fallback', () => {
  let selected = false, prevented = false;
  const doc = { activeElement: null, getElementById: id => id === 'header-product-query' && field };
  const field = { focus: () => { doc.activeElement = field; }, select: () => { selected = true; } };
  const { EditHeaderQuery } = load('components/search-retry.tsx', { '@/lib/catalog-navigation': nav }, { document: doc });
  const edit = EditHeaderQuery();
  edit.props.onClick({ preventDefault: () => { prevented = true; } });
  assert.equal(doc.activeElement, field);
  assert.ok(selected && prevented);
  doc.getElementById = () => null;
  edit.props.onClick({ preventDefault: () => assert.fail('fallback must be reachable') });
});
test('small store skips sorting until a filter, query or sorting is explicitly active', async () => {
  try {
    searchRows = [{ id: 'a', availability: 'available' }, { id: 'b' }];
    const store = { store: 'milyedent' };
    const initial = await markup(store);
    assert.match(initial, /<h2>2 productos<\/h2>/);
    assert.doesNotMatch(initial, /catalog-sort|filter-toggle|Mostrar solo productos/);
    for (const filter of [{ availability: 'on_order' }, { sort: 'price_asc' }, { category: 'audio' }, { min: '0' }, { q: 'prueba' }, { collection: 'nueva' }]) {
      assert.match(await markup({ ...store, ...filter }), /catalog-sort/);
    }
    searchRows.push({ id:'c' }, { id:'d' });
    assert.match(await markup(store), /filter-toggle/);
  } finally { searchRows = []; }
});
test('empty later page returns previous page preserving all filters', async () => {
  const params = { q: 'audio & video', page: '3', category: 'audio', store: 'mayami', collection: 'nueva', sort: 'price_asc', availability: 'on_order', min: '15', max: '150' };
  const html = await markup(params);
  assert.match(html, /No hay más productos en esta página/);
  const href = html.match(/href="([^"]+)"[^>]*>Volver a la página anterior/)[1].replaceAll('&amp;', '&');
  const recovered = Object.fromEntries(new URL(href, 'http://localhost').searchParams);
  assert.deepEqual(recovered, { ...params, page: '2' });
});
test('invalid or negative pages use first-page recovery', async () => {
  for (const page of ['0', '-4', 'bad']) assert.doesNotMatch(await markup({ page }), /Volver a la página anterior/);
});
test('page two recovery never yields page zero', async () => {
  assert.match(await markup({ page: '2' }), /href="\/buscar"[^>]*>Volver a la página anterior/);
});

test('typing before hydration survives mount and initial pageshow', () => {
  pathname = '/'; query = ''; HeaderSearchInput();
  fieldRef.current.value = 'audio';
  fieldRef.current.ownerDocument = { activeElement: fieldRef.current };
  browserWindow.location.href = 'http://localhost/';
  const cleanup = restoreEffect();
  eventListeners.get('pageshow')({ persisted: false });
  if (pendingRestore) pendingRestore();
  assert.equal(fieldRef.current.value, 'audio');
  delete fieldRef.current.ownerDocument;
  cleanup();
});
test('history restoration reads destination URL and removes listeners on unmount', () => {
  pathname = '/buscar'; query = 'q=audio'; HeaderSearchInput();
  const cleanup = restoreEffect();
  fieldRef.current.value = 'tablet roja';
  browserWindow.location.href = 'http://localhost/buscar?q=audio&page=2&sort=price_asc';
  eventListeners.get('pageshow')({ persisted: true });
  pendingRestore();
  assert.equal(fieldRef.current.value, 'audio');
  browserWindow.location.href = 'http://localhost/buscar?q=tablet+roja';
  eventListeners.get('popstate')({});
  fieldRef.current.value = 'browser-restored-draft';
  pendingRestore();
  assert.equal(fieldRef.current.value, 'tablet roja');
  browserWindow.location.href = 'http://localhost/carrito';
  eventListeners.get('pageshow')({ persisted: true });
  pendingRestore();
  assert.equal(fieldRef.current.value, '');
  cleanup(); assert.equal(eventListeners.size, 0);
});


test('clearing filters keeps the search, store and collection context', async () => {
  const html = await markup({ q: 'audio & video', store: 'mayami', collection: 'nueva', category: 'audio', availability: 'on_order', min: '15', max: '150', sort: 'price_asc', page: '3' });
  const href = html.match(/href="([^"]+)">Limpiar filtros/)[1].replaceAll('&amp;', '&');
  assert.deepEqual(Object.fromEntries(new URL(href, 'http://localhost').searchParams),
    { q: 'audio & video', store: 'mayami', collection: 'nueva', category: 'audio' });
});

test('removing one active filter preserves the other filters and clears the page', async () => {
  const html = await markup({ q: 'tablet', store: 'mayami', collection: 'nueva', category: 'audio', availability: 'on_order', min: '15', max: '150', sort: 'price_asc', page: '3' });
  const href = html.match(/href="([^"]+)" aria-label="Quitar filtro audio"/)[1].replaceAll('&amp;', '&');
  assert.deepEqual(Object.fromEntries(new URL(href, 'http://localhost').searchParams),
    { q: 'tablet', store: 'mayami', collection: 'nueva', availability: 'on_order', min: '15', max: '150', sort: 'price_asc' });
});

test('Spanish and English decimal keyboards filter the same USD amounts and create a single URL', async () => {
  const { catalogAmount } = load('lib/catalog-price-range.ts', {});
  for (const [s, n] of [['0', 0], [',50', 0.5], ['19,90', 19.9], ['19.90', 19.9], ['1.299,50', 1299.5], ['1,299.50', 1299.5]]) {
    assert.equal(catalogAmount(s), n);
    assert.equal(nav.catalogDestination('/buscar', [['min', s]]), '/buscar?min=' + n);
    searchCalls.length = 0;
    const html = await markup({ min: s, max: s });
    assert.equal(searchCalls[0].minPrice, n);
    assert.equal(searchCalls[0].maxPrice, n);
    assert.match(html, /[Ii]nput[Mm]ode="decimal"/);
  }
});

test('ambiguous or repeated URL amounts never launch an unbounded query', async () => {
  for (const min of ['10,', '-1', '1,999', '0.123', '3e2', 'NaN', '$10', '1,2.3', ['1', '2']]) {
    searchCalls.length = 0;
    const html = await markup({ q: 'audio', min });
    assert.equal(searchCalls.length, 0);
    assert.match(html, /Revisa el rango de precios/);
    assert.doesNotMatch(html, /No encontramos productos/);
  }
});

test('an inverted price range cannot query products', async () => {
  searchCalls.length = 0;
  const html = await markup({ min: '150', max: '15' });
  assert.equal(searchCalls.length, 0);
  assert.match(html, /El precio máximo debe ser igual o mayor al mínimo/);
  assert.match(html, /Revisa el rango de precios/);
  assert.doesNotMatch(html, /No encontramos productos/);
});

test('equal and decimal ranges reach the existing API contract', async () => {
  for (const [min, max] of [['25', '25'], ['0', '15.50']]) {
    searchCalls.length = 0;
    await markup({ q: 'tablet', min, max, page: '2', sort: 'price_desc', store: 'mayami', collection: 'nueva' });
    const args = searchCalls[0];
    assert.equal(args.minPrice, Number(min));
    assert.equal(args.maxPrice, Number(max));
    assert.equal(args.offset, 24);
    assert.equal(args.limit, 25);
    assert.equal(args.sort, 'price_desc');
    assert.equal(args.store, 'mayami');
    assert.equal(args.collection, 'nueva');
  }
});

test('omitted and one-sided prices remain valid open ranges', async () => {
  for (const [params, minimum, maximum] of [
    [{}, undefined, undefined],
    [{ min: '150' }, 150, undefined],
    [{ max: '150' }, undefined, 150],
    [{ min: ' ', max: ' ' }, undefined, undefined],
  ]) {
    searchCalls.length = 0;
    const html = await markup(params);
    assert.equal(searchCalls.length, 1);
    assert.equal(searchCalls[0].minPrice, minimum);
    assert.equal(searchCalls[0].maxPrice, maximum);
    assert.doesNotMatch(html, /Revisa el rango de precios|USD –/);
    if (minimum === undefined && maximum === undefined) assert.doesNotMatch(html, /aria-label="Filtros activos"/);
  }
});


test('known store identity and empty store are distinct from unmatched search', async () => {
  const html = await markup({ store: 'milyedent' });
  assert.match(html, /<h1>MilyeDent<\/h1>/);
  assert.match(html, /MilyeDent aún no tiene productos publicados/);
  assert.doesNotMatch(html, /No encontramos productos|Tienda · milyedent|Editar búsqueda|filter-toggle|catalog-sort/);
  const filtered = await markup({ store: 'milyedent', q: 'nada' });
  assert.match(filtered, /No encontramos productos/);
  assert.match(filtered, /name="store" value="milyedent"/);
});
test('newest and on-order routes have contextual headings and breadcrumbs', async () => {
  assert.match(await markup({ sort: 'newest' }), /<h1>Novedades<\/h1>/);
  assert.match(await markup({ availability: 'on_order' }), /<h1>Por encargo<\/h1>/);
  assert.match(await markup({ sort: 'newest', q: 'audio' }), /Editar búsqueda/);
  try {
    searchRows = [{ id: 'one' }];
    assert.match(await markup({ sort: 'newest', q: 'audio' }), /Resultados<span class="search-query-name"> para “audio”<\/span>/);
  } finally { searchRows = []; }
});
test('mobile catalog keeps complete access to later categories and the main shortcuts from a single disclosure', async () => {
  categoryRows = ['Tecnología', 'Audio', 'Belleza', 'Hogar', 'Moda', 'Deportes'].map((name,i)=>({
    id: 'id-'+i, slug: 'category-'+i, name, parent_id: null, sort:i,
  }));
  coveredRows = categoryRows.map(c => c.id);
  searchRows = [{id: 'card'}];
  try {
    const root = await markup({});
    const nav = root.match(/<nav class="category-rail"[\s\S]*?<\/nav>/)[0];
    assert.equal((nav.match(/class="rail-wide"/g)??[]).length, 2);
    const more = nav.match(/<details class="rail-more"><summary>Más[\s\S]+?<\/details>/)[0];
    assert.match(more, /category-4[\s\S]+category-5/);
    assert.match(more, /Favoritos[\s\S]+Novedades[\s\S]+Por encargo/);
    assert.doesNotMatch(more, /category-[0-3]/);
  } finally { categoryRows = []; coveredRows = null; searchRows = []; }
});
test('lookahead avoids a next-page action for an exact final page', async () => {
  try {
    searchRows = Array.from({ length: 24 }, (_, id) => ({ id: String(id) }));
    let html = await markup({});
    assert.doesNotMatch(html, /Páginas de resultados|Siguiente/);
    searchRows.push({ id: '24' });
    html = await markup({});
    assert.match(html, /24 productos en esta página/);
    assert.match(html, /href="\/buscar\?page=2"/);
    assert.equal(searchCalls.at(-1).limit, 25);
  } finally { searchRows = []; }
});
test('category hierarchy retains children, grandchildren and orphaned records', () => {
  const categories = [
    { id: 'b', parent_id: 'a', name: 'Cargadores', sort: 0 },
    { id: 'a', parent_id: null, name: 'Tecnología', sort: 4 },
    { id: 'c', parent_id: 'b', name: 'USB-C', sort: 0 },
    { id: 'orphan', parent_id: 'missing', name: 'Accesorios', sort: 8 },
    { id: 'cycle1', parent_id: 'cycle2', name: 'Ciclo uno', sort: 9 },
    { id: 'cycle2', parent_id: 'cycle1', name: 'Ciclo dos', sort: 10 },
  ];
  const result = taxonomy.catalogCategories(categories);
  assert.deepEqual(Array.from(result.slice(0, 3), row => [row.category.id, row.depth]), [['a', 0], ['b', 1], ['c', 2]]);
  assert.equal(new Set(result.map(row => row.category.id)).size, categories.length);
});
test('a single modal form retains applied context and offers explicit cancellation', async () => {
  const html = await markup({ q: 'audio', category: 'audio', availability: 'available' });
  assert.match(html, /<dialog[^>]+aria-labelledby="catalog-filter-title"/);
  assert.match(html, /Cerrar filtros sin aplicar/);
  assert.match(html, /Cancelar/);
  const radios = html.match(/<input(?=[^>]*type="radio")(?=[^>]*name="availability")[^>]*>/g) || [];
  assert.equal(radios.length, 5);
  assert.deepEqual(radios.map(field => field.match(/value="([^"]*)"/)?.[1]), ['', 'available', 'on_order', 'in_transit', 'reservable']);
  assert.equal(radios.filter(field => /\bchecked/.test(field)).length, 1);
  assert.match(radios.find(field => /\bchecked/.test(field)), /value="available"/);
  // Sort and query recovery each retain the applied state, independently of the draft.
  const persisted = html.match(/<input(?=[^>]*type="hidden")(?=[^>]*name="availability")[^>]*>/g) || [];
  assert.equal(persisted.length, 2);
  assert.ok(persisted.every(field => field.includes('value="available"')));
  assert.match(html, /Filtros aplicados/);
});

test('departments keep their subcategories together and expand the selected family', async () => {
  categoryRows = [
    { id: 'apple', slug: 'cargadores', name: 'Cargadores', sort: 1, parent_id: 'tech' },
    { id: 'sound', slug: 'audio', name: 'Audio', sort: 2, parent_id: null },
    { id: 'tech', slug: 'tecnologia', name: 'Tecnología', sort: 1, parent_id: null },
  ];
  try {
    searchRows = [{ id: 'charger', availability: 'available', category_slug: 'cargadores' }];
    const html = await markup({ category: 'cargadores' });
    assert.match(html, /<details open=""><summary aria-label="Subcategorías de Tecnología"/);
    assert.match(html, /name="category" checked="" value="cargadores"/);
    assert.ok(html.indexOf('Subcategorías de Tecnología') < html.indexOf('value="audio"'));
  } finally { categoryRows = []; searchRows = []; }
});

test('one direct product offers an edit and its department, while a scoped result retains controls', async () => {
  searchRows = [{ id: 'tablet', availability: 'available', category_slug:'tecnologia' }];
  categoryRows = [{ id:'tech', slug:'tecnologia', name:'Tecnología', sort:1, parent_id:null }];
  try {
    const one = await markup({ q:'yq10s' });
    assert.match(one, /1 resultado[\s\S]*Editar búsqueda/);
    assert.match(one, /href="\/buscar\?category=tecnologia"[^>]*>Explorar Tecnología/);
    assert.doesNotMatch(one, /catalog-sort|filter-toggle|Solo disponibles/);
    const scoped = await markup({ q:'yq10s', min:'0' });
    assert.match(scoped, /catalog-sort/);
    assert.match(scoped, /Quitar filtro Desde USD 0/);
    searchRows.push({id:'tablet-compatible', availability:'available'});
    assert.doesNotMatch(await markup({ q:'tablet' }), /Solo disponibles/);
    searchRows.push({id:'tablet-new', availability:'on_order'});
    assert.match(await markup({ q:'tablet' }), /Solo disponibles/);
  } finally { searchRows = []; categoryRows = []; }
});
test('availability shortcut preserves the search and starts on page one', async () => {
  searchRows = [{ id: '1' }];
  try {
    const query = { q: 'audio pro', category: 'audio', min: '12', sort: 'price_asc', page: '2' };
    const html = await markup(query);
    assert.match(html, /href="\/buscar\?q=audio\+pro&amp;category=audio&amp;min=12&amp;sort=price_asc&amp;availability=available"/);
    const active = await markup({ ...query, availability: 'available' });
    assert.doesNotMatch(active, /Solo disponibles/);
    assert.match(active, /Quitar filtro Disponible/);
    assert.doesNotMatch(await markup({ ...query, availability: 'on_order' }), /Solo disponibles/);
  } finally { searchRows = []; }
});

test('category heading replaces the duplicate chip and preserves sort on exit', async () => {
  categoryRows = [{ id: 'sound', slug: 'audio', name: 'Audio', sort: 2, parent_id: null }];
  try {
    const html = await markup({ category: 'audio', sort: 'price_desc', page: '2' });
    assert.match(html, /<h1>Audio<\/h1>/);
    assert.match(html, /href="\/buscar\?sort=price_desc"[^>]*aria-label="Ver todas las categorías"/);
    assert.doesNotMatch(html, /Quitar filtro Audio/);
    assert.doesNotMatch(html, /class="filter-count"/);
    const available = await markup({ category: 'audio', availability: 'available', page: '2', sort: 'price_desc' });
    assert.match(available, /href="\/buscar\?category=audio&amp;sort=price_desc"[^>]*aria-label="Quitar filtro Disponible"/);
    assert.match(available, /class="filter-count" aria-label="1 filtro activo"/);
    assert.doesNotMatch(available, /class="active-filters"/);
    assert.match(await markup({ category: 'audio', q: 'JBL' }), /Quitar filtro Audio/);
  } finally { categoryRows = []; }
});

test('the on-order section offers a single way back without repeating its heading as a chip', async () => {
  const html = await markup({ availability: 'on_order' });
  assert.match(html, /<h1>Por encargo<\/h1>/);
  assert.match(html, /href="\/buscar"[^>]*aria-label="Ver todos, quitar filtro Por encargo"/);
  assert.doesNotMatch(html, /class="active-filters"|class="filter-count"/);
});
test('sorting alone never prompts shoppers to remove price or availability', async () => {
  const html = await markup({ q: 'auriculares', sort: 'price_desc', category: 'audio' });
  assert.match(html, /href="\/buscar\?q=auriculares&amp;sort=price_desc"[^>]*>Buscar en todas las categorías/);
  assert.doesNotMatch(html, /Prueba sin el rango|Prueba con cualquier disponibilidad|>Limpiar filtros/);
});

test('empty results remove only the restrictive filters and preserve the store, category and order', async () => {
  const html = await markup({ q: 'usb', store: 'milyedent', category: 'audio', sort: 'newest', availability: 'available', max: '10' });
  assert.match(html, /href="\/buscar\?q=usb&amp;store=milyedent&amp;category=audio&amp;sort=newest"[^>]*>Quitar precio y disponibilidad/);
});

test('inverted price range offers a direct correction without claiming zero matches', async () => {
  const html = await markup({ q: 'tablet', min: '250', max: '25', category: 'audio' });
  assert.match(html, /href="\/buscar\?q=tablet&amp;category=audio"[^>]*>Quitar rango de precios/);
  assert.doesNotMatch(html, /0 productos|USD 250–25/);
});

const { suggestionItems } = load('lib/search-suggestions.ts', {});
test('browser history cancels a pending suggestion before leaving the document', () => {
  const navigation = new EventTarget();
  const browser = Object.assign(new EventTarget(), { navigation });
  const form = new EventTarget();
  const changes = [];
  const states = [[true, value => changes.push(value)], ['Audio', () => {}], [-1, () => {}], [undefined, () => {}]];
  let setup;
  let pending;
  let controller;
  const { SearchSuggestions } = load('components/search-suggestions.tsx', {
    react: { useEffect: effect => { setup = effect; }, useRef: () => ({ current: null }), useState: () => states.shift() },
    'next/navigation': { useRouter: () => ({}) },
    'lucide-react': { ArrowUpRight: () => null, Search: () => null, ShoppingBag: () => null },
    '@/lib/env': { configured: true },
    '@kora/core': { presentAvailability: () => ({ label: 'Por encargo' }) },
    '@/lib/search-suggestions': load('lib/search-suggestions.ts', {}),
    './header-search-input': { HeaderSearchInput: () => null },
  }, {
    window: browser, document: { getElementById: () => form },
    AbortController: class extends AbortController { constructor() { super(); controller = this; } },
    setTimeout: callback => { pending = callback; return 1; },
    clearTimeout: () => { pending = undefined; },
  });
  SearchSuggestions();
  const cleanup = setup();
  assert.equal(typeof pending, 'function');
  navigation.dispatchEvent(Object.assign(new Event('navigate'), { navigationType: 'replace' }));
  assert.equal(typeof pending, 'function');
  navigation.dispatchEvent(Object.assign(new Event('navigate'), { navigationType: 'traverse' }));
  assert.equal(pending, undefined);
  assert.equal(controller.signal.aborted, true);
  assert.deepEqual(changes, [false]);
  cleanup();
  navigation.dispatchEvent(Object.assign(new Event('navigate'), { navigationType: 'traverse' }));
  assert.deepEqual(changes, [false]);
});
test('search shortcuts are available without entering text', () => {
  assert.deepEqual(Array.from(suggestionItems('   ', []), item => item.href),
    ['/buscar', '/buscar?sort=newest', '/buscar?availability=available', '/favoritos']);
});
test('search preview retains a full query option, deduplicates products and caps the list', () => {
  const rows = ['uno', 'uno', 'dos', 'tres', 'cuatro', 'cinco'].map(slug => ({ slug, title: 'Artículo ' + slug }));
  const list = suggestionItems('  café & té  ', rows);
  assert.equal(list.length, 5);
  assert.equal(list[0].href, '/buscar?q=caf%C3%A9%20%26%20t%C3%A9');
  assert.equal(list[2].href, '/p/dos');
  assert.equal(list[4].href, '/p/cuatro');
});
test('search preview never treats a slug as an external destination', () => {
  const list = suggestionItems('usb', [{ slug: '//otra.tienda/?a=b', title: 'USB' }, { slug: '', title: 'Sin enlace' }]);
  assert.equal(list.length, 2);
  assert.equal(list[1].href, '/p/%2F%2Fotra.tienda%2F%3Fa%3Db');
  assert.equal(suggestionItems('usb', [])[0].href, '/buscar?q=usb');
});

const endpoints = load('lib/public-endpoints.ts', {
  './store-presentation': load('lib/store-presentation.ts', {}),
  './product-link': require('../../apps/storefront/src/lib/product-link.ts'),
  './search-suggestions': load('lib/search-suggestions.ts', {}),
}, { Response });
function previewRoute(search) {
  return load('app/api/suggestions/route.ts', {
    '@/lib/public-endpoints': endpoints,
    '@/lib/server': { publicApi: () => ({ catalog: { search } }) },
  }).POST;
}
const previewRequest = term => new Request('http://localhost/api/suggestions', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ term }),
});
test('model codes use the same tokens in full results and suggestions, without changing URLs or scoped filters', async () => {
  const { catalogTerms } = load('lib/search-suggestions.ts', {});
  for (const [original, expected] of [
    ['USB-C', 'USB C'], ['WH‑CH720N', 'WH CH720N'], ['wi–fi', 'wi fi'], ['téc_nico', 'téc nico'],
    ['  USB / C   PD', 'USB C PD'], ['café & té', 'café & té'], ['---', '---'], ['mi-correo@prueba.org', 'mi-correo@prueba.org'],
  ]) assert.equal(catalogTerms(original), expected);
  const html = await markup({ q: 'WH-CH720N', category: 'audio', min: '0', sort: 'price_desc' });
  assert.equal(searchCalls.at(-1).query, 'WH CH720N');
  assert.equal(searchCalls.at(-1).category, 'audio');
  assert.equal(searchCalls.at(-1).minPrice, 0);
  assert.match(html, /value="WH-CH720N"/);
  const response = await previewRoute(async ({ query }) => {
    assert.equal(query, 'WH CH720N');
    return [{ title: 'Sony WH-CH720N', slug: 'sony' }];
  })(previewRequest('WH-CH720N'));
  assert.equal((await response.json()).length, 1);
  assert.equal(suggestionItems('WH-CH720N', [])[0].href, '/buscar?q=WH-CH720N');
});
test('similar product names show their public seller and mode, with disabled listings last', async () => {
  const common = { title: 'DJI Osmo', store_name: 'Tienda', price_usd: 5, stock_total: 45, store_id: 'opaque-store-id' };
  const result = await previewRoute(async () => [
    { ...common, slug: 'osmo-1', availability: 'unavailable' },
    { ...common, slug: 'osmo-2', availability: 'on_order' },
    { ...common, slug: 'osmo-3', availability: 'available' },
  ])(previewRequest('Osmo'));
  const rows = await result.json();
  assert.doesNotMatch(JSON.stringify(rows), /stock_total|price_usd|opaque-store-id|store_id/);
  const items = suggestionItems('Osmo', rows);
  assert.equal(items[1].mode, 'on_order');
  assert.equal(items[1].seller, 'Tienda');
  assert.equal(items[2].mode, undefined);
  assert.equal(items[3].mode, 'unavailable');
  assert.equal(items[3].href, '/p/osmo-1');
});
test('anonymous suggestions expose only public titles and links without caching', async () => {
  const post = previewRoute(async ({query, limit}) => {
    assert.equal(query, 'audio');
    assert.equal(limit, 6);
    return [{title: 'Audio', slug: 'audio', id: '0f11e656-1043-4839-81eb-68b57da15666'}, {title: 'Demo', slug: 'demo', is_demo: true}];
  });
  const response = await post(previewRequest(' audio '));
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const rows = await response.json();
  assert.deepEqual(rows, [{title: 'Audio', slug: 'audio', code: 'DxHmVhBDSDmB62i1faFWZg'}]);
  assert.equal(suggestionItems('audio', rows)[1].href, '/p/i/DxHmVhBDSDmB62i1faFWZg');
  assert.equal(suggestionItems('audio', [{ ...rows[0], code: '/otra' }])[1].href, '/p/audio');
});
test('a public category shortcut accepts accents, caps the menu and does not displace the search action', async () => {
  const search = async () => [
    { is_demo: true, category_name: 'Técnica', category_slug: 'dummy' },
    ...Array.from({ length: 5 }, (_, i) => ({ title: 'Pantalla ' + i, slug: 'screen-' + i,
      category_name: 'Tecnología', category_slug: 'tecnologia' })),
  ];
  const response = await previewRoute(search)(previewRequest('Téc'));
  const rows = await response.json();
  const items = suggestionItems('Téc', rows);
  assert.equal(items.length, 5);
  assert.equal(items[0].href, '/buscar?q=T%C3%A9c');
  assert.equal(items[1].href, '/buscar?category=tecnologia');
  assert.equal(items[2].href, '/p/screen-0');
  assert.equal(items.filter(item => item.category).length, 1);
  assert.equal(suggestionItems('abc', rows).filter(item => item.category).length, 0);
});
test('suggestions reject email addresses and invalid terms before searching', async () => {
  const post = previewRoute(() => assert.fail('unexpected search'));
  for (const term of [null, 'a', 'a@b', 'x'.repeat(101)]) assert.equal((await post(previewRequest(term))).status, 400);
});
test('suggestion failures return no internal details', async () => {
  const response = await previewRoute(() => { throw Error('internal'); })(previewRequest('audio'));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), []);
});

test('reference rate exposes only a valid live quote and never caches it', async () => {
  for (const [source, available, rate, expected] of [
    ['live', true, '15.2', 15.2], ['demo', true, 10, null], ['live', false, 10, null],
    ['live', true, -1, null], ['live', true, 'NaN', null],
  ]) {
    const { GET } = load('app/api/reference-rate/route.ts', {
      '@/lib/public-endpoints': endpoints,
      '@/lib/server': { publicApi: () => ({ catalog: { rate: async pair => {
        assert.equal(pair, 'USD/VES');
        return { source, available, rate, extra: 'internal' };
      } } }) },
    }, { Response });
    const response = await GET();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { rate: expected });
  }
});

test('reference-rate queries pause during document navigation and resume after activation', async () => {
  const navigation = new EventTarget();
  const browser = Object.assign(new EventTarget(), { navigation });
  const cancelled = [];
  const requested = [];
  const changes = [];
  let options;
  let setup;
  const client = { cancelQueries: filters => { cancelled.push(filters); } };
  const { CatalogRateProvider } = load('components/catalog-price.tsx', {
    react: {
      createContext: () => ({ Provider: () => null }),
      useContext: () => null,
      useEffect: effect => { setup = effect; },
      useRef: current => ({ current }),
      useState: initial => [initial, value => changes.push(value)],
    },
    '@tanstack/react-query': {
      useQuery: value => { options = value; return { isSuccess: false }; },
      useQueryClient: () => client,
    },
    '@kora/core': {}, '@/lib/env': { configured: true }, '@/lib/format': {},
  }, {
    window: browser, document: { readyState: 'interactive' }, AbortController,
    fetch: async (url, options) => {
      requested.push({ url, cache: options.cache });
      return { ok: true, json: async () => ({ rate: 15 }) };
    },
  });
  CatalogRateProvider({ ready: true, pathname: '/buscar' });
  const cleanup = setup();
  const fetchRate = options.queryFn;
  const context = { signal: new AbortController().signal };
  assert.equal(options.enabled, false);
  assert.deepEqual(changes, [true], 'do not wait for stalled catalog photos');
  browser.dispatchEvent(new Event('pageshow'));
  assert.equal(await fetchRate(context), 15);
  navigation.dispatchEvent(Object.assign(new Event('navigate'), { destination: { sameDocument: true } }));
  assert.equal(await fetchRate(context), 15);
  const departing = new AbortController();
  navigation.dispatchEvent(Object.assign(new Event('navigate'), {
    destination: { sameDocument: false }, signal: departing.signal,
  }));
  assert.equal(await fetchRate(context), null);
  assert.equal(requested.length, 2);
  assert.equal(cancelled.length, 2);
  departing.abort();
  assert.equal(await fetchRate(context), 15);
  browser.dispatchEvent(new Event('pagehide'));
  assert.equal(await fetchRate(context), null);
  browser.dispatchEvent(new Event('pageshow'));
  assert.equal(await fetchRate(context), 15);
  assert.deepEqual(changes, [true, false, true, false, true]);
  assert.ok(requested.every(entry => entry.url === '/api/reference-rate' && entry.cache === 'no-store'));
  cleanup();
});

test('cart reference cannot display a stale or unpriced amount, or change the USD subtotal', () => {
  let rate = 20;
  const { CartReference } = load('components/catalog-price.tsx', {
    react: { createContext: () => ({}), useContext: () => rate },
    '@tanstack/react-query': {}, '@/lib/env': {}, '@/lib/format': {},
    '@kora/core': { convertFromUSD: (usd, value, currency) => {
      assert.equal(currency, 'VES');
      return usd * value;
    }, formatVES: n => 'Bs. ' + n },
  });
  const amount = 39;
  const html = renderToStaticMarkup(React.createElement(CartReference, { usd: amount }));
  assert.match(html, /Referencia<.*Bs\. 780/);
  assert.equal(amount, 39);
  for (const usd of [null, 0, -2, Infinity, NaN]) assert.equal(CartReference({ usd }), null);
  for (rate of [undefined, 0, Infinity, NaN, -3]) assert.equal(CartReference({ usd: amount }), null);
  rate = null;
  assert.equal(CartReference({ usd: null }), null);
  const missing = renderToStaticMarkup(React.createElement(CartReference, { usd: amount }));
  assert.match(missing, /referencia en bolívares no está disponible/);
  assert.doesNotMatch(missing, /Bs\.|780/);
});

test('the guest action on registration and login returns to the intended public page', () => {
  const { GuestReturn } = load('components/buyer-access.tsx', {
    react: React, 'next/link': { default: Link }, './buyer-access.css': {},
    './brand-mark': {}, 'lucide-react': { ShoppingCart: () => null, ArrowRight: () => 'forward', ArrowLeft: () => 'back' },
    '@/lib/auth-return': load('lib/auth-return.ts', {
      '@kora/core': { withPlan: path => path, planFromSearch: () => null },
    }),
  });
  for (const [back, href, title] of [
    ['/checkout', '/carrito', 'Volver al carrito'],
    ['/carrito', '/carrito', 'Volver al carrito'],
    ['/p/ugreen?variant=negro', '/p/ugreen?variant=negro', 'Volver al producto'],
    ['/tienda/mayami', '/tienda/mayami', 'Volver a la tienda'],
    ['/favoritos', '/favoritos', 'Volver a favoritos'],
    ['/buscar?q=USB-C', '/buscar?q=USB-C', 'Volver a los resultados'],
    ['/cuenta', '/buscar', 'Seguir como invitado'],
    ['//example.org', '/buscar', 'Seguir como invitado'],
  ]) {
    const html = renderToStaticMarkup(React.createElement(GuestReturn, { back }));
    assert.ok(html.includes('href="' + href + '"') && html.includes(title), html);
    if (href !== '/carrito') assert.ok(html.includes(title === 'Seguir como invitado' ? 'forward' : 'back'), html);
  }
});

const supportPorts = {
  react: React, 'next/link': { default: Link }, 'next/navigation': { useSearchParams: () => new URLSearchParams() },
  'lucide-react': req('lucide-react'),
  '../../../../config/brand-presentation': { brand: { supportEmail: 'soporte@mayami.app' }, publicBrandLink: path => 'https://mayami.app' + path },
};
test('contextual help only includes the exact public product and variant in an editable mail draft', () => {
  const { SupportOptions } = load('components/support-intro.tsx', supportPorts);
  const product = '/p/i/jOAciyMrS7qg_5THObTTvA?v=8qzQhR3gR-qKB1QIvI4nqA';
  const html = from => renderToStaticMarkup(React.createElement(SupportOptions, { from }));
  const mail = page => new URL(page.match(/href="(mailto:[^"]+)"/)[1].replaceAll('&amp;', '&'));
  const detail = html(product);
  assert.match(detail, /Volver al producto/);
  assert.ok(detail.includes('href="' + product + '"'));
  assert.equal(mail(detail).pathname, 'soporte@mayami.app');
  assert.ok(mail(detail).searchParams.get('body').includes('https://mayami.app' + product));
  assert.match(detail, /Copiar correo de soporte/);
  for (const path of ['/carrito', '/pedidos']) {
    assert.ok(html(path).includes('href="' + path + '"'));
    assert.equal(mail(html(path)).search, '');
  }
  for (const invalid of [null, '//example.org', product + '&otro=1', product + '#fragment',
    '/pedidos/1234', '/carrito?plan=cuotas', '/p/i/retirado', product + '\r\ncc:otro@example.org']) {
    const page = html(invalid);
    assert.match(page, /href="\/"[^>]*>[\s\S]*Volver a MAYAMI/);
    assert.equal(mail(page).search, '');
    assert.doesNotMatch(page, /example\.org|1234|plan=cuotas/);
  }
});
test('support actions are server rendered once before the instructions and retain published policy links', () => {
  const { SupportIntro } = load('components/support-intro.tsx', supportPorts);
  const policy = require('../../apps/storefront/src/data/policies.json');
  const { InformationPage } = load('components/information-page.tsx', { ...supportPorts, '@/data/policies.json': { default: policy } });
  for (const slug of ['contacto', 'devoluciones']) {
    const html = renderToStaticMarkup(React.createElement(InformationPage, { slug, Intro: SupportIntro }));
    const instructions = html.indexOf('<section');
    assert.equal(html.split('<h1>').length, 2);
    for (const href of ['mailto:soporte@mayami.app', '/pedidos']) {
      const link = 'href="' + href + '"';
      assert.equal(html.split(link).length, 2);
      assert.ok(html.indexOf(link) < instructions);
    }
    for (const section of policy.pages.find(p => p.slug === slug).sections) {
      for (const link of section.links ?? []) assert.ok(html.includes('href="' + link.href + '"'));
    }
  }
});

test('Google, email recovery and registration keep the same intent, including a precise question or rating', () => {
  const ports = {
    react: React, 'next/link': { default: Link }, './buyer-access.css': {},
    './brand-mark': { BrandMark: () => null }, 'lucide-react': req('lucide-react'),
    '@/lib/auth-return': load('lib/auth-return.ts', {
      '@kora/core': { withPlan: path => path, planFromSearch: () => null },
    }),
    '@/lib/browser': {}, '@/lib/env': { configured: true }, '@kora/core': {},
    '@/lib/access-attempt': load('lib/access-attempt.ts', { react: React }),
    '@tanstack/react-query': { useMutation: () => ({ isPending: false }) },
    './google-access-button': { GoogleAccessButton: ({ children, returnTo }) =>
      React.createElement('div', { 'data-return': returnTo }, React.createElement('button', null, 'Continuar con Google'), children) },
  };
  const access = ports['./buyer-access'] = load('components/buyer-access.tsx', ports);
  const { BuyerLogin } = load('components/buyer-login.tsx', ports);
  const product = '/p/i/DxHmVhBDSDmB62i1faFWZg?v=yxTsjftYSruZo-kZVraT5g';
  for (const [back, title, exit] of [
    ['/checkout?plan=three_parts', 'Continúa tu compra', '/carrito'],
    ['/pedidos', 'Consulta tus pedidos', '/buscar'],
    ['/pedidos/test-id', 'Consulta tu pedido', '/buscar'],
    ['/direcciones', 'Tus direcciones', '/buscar'],
    ['/notificaciones', 'Tus notificaciones', '/buscar'],
    ['/pagar/test-id', 'Revisa tu pago', '/buscar'],
    ['/favoritos', 'Tus favoritos', '/favoritos'],
    ['/carrito', 'Guarda tu carrito', '/carrito'],
    ['/tienda/mayami', 'Sigue la tienda', '/tienda/mayami'],
    [product + '&section=preguntas', 'Pregunta a la tienda', product + '&section=preguntas'],
    [product + '&section=opiniones', 'Califica tu compra', product + '&section=opiniones'],
    ['/cuenta', 'Entra a tu cuenta', '/buscar'],
  ]) {
    const html = renderToStaticMarkup(React.createElement(BuyerLogin, { back })).replaceAll('&amp;', '&');
    assert.ok(html.includes('<h1>' + title + '</h1>'), html);
    assert.ok(html.includes('data-return="' + back + '"'));
    for (const page of ['/registro', '/recuperar']) assert.ok(html.includes(page + '?volver=' + encodeURIComponent(back)));
    assert.ok(html.includes('href="' + exit + '"'));
    assert.ok(html.indexOf('Continuar con Google') < html.indexOf('Correo electrónico'));
    assert.ok(access.accessContext(back).register.length > 10);
    assert.doesNotMatch(JSON.stringify(access.accessContext(back)), /test-id|yxTsjft/);
    assert.match(html, /autoComplete="current-password"/i);
  }
});

test('community cards keep the same compact layout during guest reads and expose the correct return link', () => {
  let data;
  const props = { productId: 'p', routePath: '/p/i/DxHmVhBDSDmB62i1faFWZg', slug: 'item', seller: 'Mayami', store: { name: 'Mayami' } };
  const ports = {
    react: React, 'next/link': { default: Link }, 'next/navigation': { useSearchParams: () => new URLSearchParams('v=yxTsjftYSruZo-kZVraT5g') },
    './review-safety': {}, '@/lib/review-actions': {}, '@/lib/store-presentation': {},
    './product-reviews.css': {}, './order-opinion': {}, './store-badge': {}, './buyer': {}, '@kora/core': {}, '@kora/api': {},
    'lucide-react': req('lucide-react'), '@/lib/actor-api': {}, '@/lib/env': {},
    '@/lib/providers': { useAccount: () => ({ ready: true, session: null }) },
    '@/lib/auth-return': load('lib/auth-return.ts', { '@kora/core': {} }),
    '@tanstack/react-query': { useQuery: ({ enabled }) => enabled ? data : {}, useInfiniteQuery: () => data, useMutation: () => ({}), useQueryClient: () => ({}) },
  };
  const { ProductReviews } = load('components/product-reviews.tsx', ports);
  const { ProductQuestions } = load('components/product-questions.tsx', ports);
  for (const [Component, section, label, message] of [
    [ProductReviews, 'opiniones', 'Calificar mi compra', 'Aún no hay opiniones'],
    [ProductQuestions, 'preguntas', 'Hacer una pregunta', 'Aún no hay respuestas'],
  ]) {
    const render = () => renderToStaticMarkup(React.createElement(Component, props));
    data = { isPending: true };
    const loading = render();
    assert.match(loading, /data-quiet="true"/);
    assert.equal(loading.split('Cargando ').length, 2);
    assert.doesNotMatch(loading, /Aún no hay/);
    data = { isSuccess: true, data: { items: [], count: 0, pages: [{ items: [], summary: { count: 0 } }] } };
    const html = render();
    assert.match(html, /data-quiet="true"/);
    assert.equal(html.split(message).length, 2);
    if (section === 'opiniones') {
      data = { isSuccess: true, data: { pages: [{ summary: { count: 2, avg: 4.5 }, items: [] }] } };
      const ratings = render();
      assert.match(ratings, /4,5 de 5 estrellas/);
      assert.equal(ratings.split('review-star-part').length, 2);
    }
    assert.ok(html.includes(label));
    assert.ok(html.includes('/cuenta?volver=' + encodeURIComponent(props.routePath + '?v=yxTsjftYSruZo-kZVraT5g&section=' + section)));
  }
});

test('the initial resize delivery never snaps a gallery back during its first swipe', () => {
  const effects = [];
  let observe, disconnected = false;
  const { GalleryViewer } = load('components/gallery-viewer.tsx', {
    react: { useState: value => [value, () => {}], useRef: current => ({ current }), useLayoutEffect: fn => effects.push(fn) },
    'lucide-react': req('lucide-react'), './photo': { ProductPhoto: () => null },
  }, {
    ResizeObserver: class {
      constructor(fn) { observe = fn; }
      observe() {}
      disconnect() { disconnected = true; }
    },
    window: { matchMedia: () => ({ matches: false }) },
  });
  const viewer = GalleryViewer({ id: 'p', title: 'Prueba', initial: 1, photos: [{path:'1'},{path:'2'},{path:'3'}] });
  const track = viewer.props.children.find(node => node.props.className === 'viewer-track');
  const row = { clientWidth: 320, scrollLeft: 0, scrollTo(pos) { this.target = pos.left; } };
  track.props.ref.current = row;
  viewer.props.ref.current = { showModal() { this.open = true; }, close() { this.open = false; } };
  const unmount = effects[0]();
  assert.equal(row.scrollLeft, 320);
  viewer.props.onKeyDown({ key: 'ArrowRight', preventDefault() {} });
  assert.equal(row.target, 640);
  row.scrollLeft = 411;
  observe();
  assert.equal(row.scrollLeft, 411);
  row.scrollLeft = 640;
  track.props.onScroll({ currentTarget: row });
  row.clientWidth = 0;
  observe();
  assert.equal(row.scrollLeft, 640);
  row.clientWidth = 480;
  observe();
  assert.equal(row.scrollLeft, 960);
  unmount();
  assert.ok(disconnected);
  assert.equal(viewer.props.ref.current.open, false);
});

test('highlights literal model terms with accents, preserving punctuation and the exact title', () => {
  const { highlightedParts } = load('lib/search-suggestions.ts', {});
  const title = 'Audífonos USB-C / WH-CH720N con estuche';
  const parts = highlightedParts(title, 'audifonos usb-c wh-ch720n');
  assert.equal(Array.from(parts, part => part.text).join(''), title);
  assert.deepEqual(Array.from(parts.filter(p => p.match), p => p.text), ['Audífonos', 'USB-C', 'WH-CH720N']);
  assert.equal(highlightedParts(title, '.* || [').some(p => p.match), false);
});
test('suggestions omit records marked hidden even if an upstream response contains them', async () => {
  const post = previewRoute(async () => [
    { title:'Revisión', slug:'prueba', moderation_status:'pending' },
    { title:'Tienda suspendida', slug:'parada', store_status:'suspended' },
    { title:'   ', slug:'sin-titulo' },
    { title:'Visible', slug:'vigente', store_status:'active', moderation_status:'published' },
  ]);
  const rows = await (await post(previewRequest('prueba'))).json();
  assert.deepEqual(rows.map(r=>r.title), ['Visible']);
});

test('a missing category menu still allows the same store, product list and filters to be edited or retried', async () => {
  try {
    categoryRows = null;
    searchRows = [{ id:'one', category_name: 'Audio', category_slug: 'audio' }, { id:'two' }];
    const html = await markup({ category: 'audio', min: '15', sort: 'price_desc', store: 'milyedent', page:'2' });
    assert.match(html, /data-items="2"/);
    assert.match(html, /<input[^>]*checked=""[^>]*value="audio"[^>]*\/>Audio/);
    assert.match(html, /Quitar filtro Audio/);
    assert.match(html, /href="\/buscar\?category=audio&amp;min=15&amp;sort=price_desc&amp;store=milyedent&amp;page=2">Volver a intentar/);
    assert.match(html, /name="min"[^>]*value="15"/);
    assert.match(html, /value="price_desc" selected=""/);
    assert.match(await markup({}), /Catálogo/);
    searchRows = [];
    assert.doesNotMatch(await markup({category:'audio'}), /Esta categoría no está disponible/);
  } finally { categoryRows = []; searchRows = []; }
});

test('una oferta reserva exactamente sus dólares sin duplicar texto ni calcular sin referencia', () => {
  let rate;
  const { CatalogPrice } = load('components/catalog-price.tsx', {
    react: { createContext: () => ({}), useContext: () => rate },
    '@tanstack/react-query': {}, '@/lib/env': {},
    '@/lib/format': { money: n => '$' + n + ' USD' },
    '@kora/core': { formatVES: n => 'Bs. ' + n, convertFromUSD: (u, r) => u * r },
  });
  const markup = props => renderToStaticMarkup(React.createElement(CatalogPrice, props));
  for (rate of [undefined, null, 10]) {
    const html = markup({ usd: 343, compareAt: 390 });
    const visible = html.replace(/<[^>]+>/g, '');
    assert.equal((visible.match(/\$343 USD/g) || []).length, 1);
    assert.equal((visible.match(/Antes \$390 USD/g) || []).length, 1);
    assert.equal(html.includes('data-space-for="$343 USD"'), rate == null);
    assert.equal(visible.includes('Bs. 3430'), rate === 10);
    assert.doesNotMatch(markup({ usd: 343 }), /data-space-for|<del>/);
    assert.doesNotMatch(markup({ usd: 343, compareAt: 342 }), /data-space-for|<del>/);
  }
});

test('malformed previews never replace the full search or break the surrounding page', () => {
  const { previewRows } = load('lib/search-suggestions.ts', {});
  assert.equal(previewRows([]).length, 0);
  for (const invalid of [null, false, {}, [null], [{ title: 6, slug: true }], [{ title: 'Oferta', slug: ' .. ' }],
    [{ title: 'Oferta', slug: '\ud800' }]]) {
    assert.throws(() => previewRows(invalid), /suggestions/);
  }
  const result = previewRows([null, { title: 'Cable', slug: 'cable', seller: 9, category: {}, code: 77, mode: 'bad' }]);
  assert.equal(JSON.stringify(result), JSON.stringify([{ title: 'Cable', slug: 'cable' }]));
  assert.equal(suggestionItems('USB', result)[1].href, '/p/cable');
});

test('server renders a retry link and an independent route even without scripts', () => {
  for (const [href, alternative] of [['/', '/buscar'], ['/buscar', '/'], ['/p/ejemplo', '/buscar']]) {
    const html = renderToStaticMarkup(React.createElement(CatalogRecovery, { href, message: 'Prueba' }));
    assert.match(html, /href=""[^>]*>Volver a intentar<\/a>/);
    assert.ok(html.includes('href="' + alternative + '"'));
    assert.ok(!html.includes('href="#"'));
  }
});
