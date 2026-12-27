const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../apps/storefront');
const req = require('node:module').createRequire(root + '/package.json');
const ts = req('typescript');
const React = req('react');
const { renderToStaticMarkup } = req('react-dom/server');

function render(file, name, result, buyer = false, props = {}) {
  const source = ts.transpileModule(fs.readFileSync(root + '/src/' + file + '.tsx', 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const mocks = {
    react: React,
    'lucide-react': req('lucide-react'),
    'next/navigation': { useRouter: () => ({}), useSearchParams: () => new URLSearchParams() },
    '@/lib/env': { configured: true, env: { url: 'https://example.invalid' } },
    '@/lib/browser': { browser: () => ({ runtime: { enabled: true } }) },
    '@/lib/access-attempt': { useAccessAttempt: () => ({ options: {}, notice: '' }) },
    '@/lib/auth-return': { safeReturnPath: value => value, authHref: (path, back) => path + '?volver=' + encodeURIComponent(back) },
    '@/components/store-account-links': { StoreAccountLinks: () => 'Gestión de tiendas' },
    '@kora/core': { addressDraft: () => ({}), deliveryPhone: value=>value, cityOptions:()=>[], addressSchema: { safeParse: () => ({ success: true }) }, publicStoreSlug: store => store.slug },
    '@/lib/store-presentation': {
      storeDisplayName: store => store.name, hasOfficialSeal: () => false, isLegacyOfficialCover: () => false,
    },
    './store-account-links': { ManageStoreLink: () => null },
    './store-avatar': { StoreAvatar: () => null },
    './store-cover': { StoreCover: () => null },
    './store-badge': { StoreIdentity: ({ store }) => React.createElement('h1', null, store.name) },
    './store-follow': { StoreFollow: () => null },
    './product-share': { ShareLink: () => null },
    '@/data/policies.json': { default: require(root + '/src/data/policies.json') },
    'react/jsx-runtime': req('react/jsx-runtime'),
    'next/link': { default: ({ children, prefetch, ...props }) => React.createElement('a', props, children) },
    '@tanstack/react-query': {
      useQuery: ({ queryKey }) => queryKey[0].startsWith('pending-') ? {} :
        queryKey[0] === 'notifications' ? { data: 1 } :
        queryKey[0] === 'favorites' && result.data ? {...result,data:result.entries ?? result.data.products?.map(p=>({product_id:p.id}))} : result,
      useInfiniteQuery: () => result,
      useMutation: () => ({}),
      useMutationState: ()=>[],
      useQueryClient: () => ({}),
    },
    '@/lib/providers': { useAccount: () => ({ ready: true, session: buyer ? { user: { id: 'buyer' } } : null }) },
    '@/lib/guest-hooks': { useGuestFavoritesState: () => ({ ready: true, data: result.guest ?? [{ product_id: 'one' }] }) },
    '@/components/guest-sync': { FavoritesSyncNotice: () => null },
    './list':{RemovalFeedback:({children})=>children,SavedCards:()=> 'Productos guardados'},
    '@/components/favorite-feedback':{RemovedFavorite:React.createContext(null)},
    '@/components/product-card': { ProductGrid: () => 'Productos guardados' },
    '@/components/states': { Empty: ({ href, children }) => React.createElement('section', null, 'Lista vacía', children, React.createElement('a', { href })) },
    './states': { Empty: () => 'Lista vacía' },
  };
  const components = {};
  new Function('exports', 'require', 'window', source)(components, key => mocks[key] ?? {}, file === 'components/google-access-button' ? {} : undefined);
  return renderToStaticMarkup(React.createElement(components[name], { buyerId: 'buyer', id: 'order', ...props }));
}

const favorites = (result, buyer) => render('app/favoritos/page', 'default', result, buyer);
const paused = { fetchStatus: 'paused', isPending: true };
test('guests with no favorites can explore or sign in and return to their list', () => {
  const empty = favorites({ guest: [] });
  assert.match(empty, /href="\/buscar"[\s\S]+href="\/cuenta\?volver=%2Ffavoritos"/);
  assert.doesNotMatch(empty, /0 productos/);
  const signedIn = favorites({ data: { products: [], metadata: {} } }, true);
  assert.match(signedIn, /Lista vacía/);
  assert.doesNotMatch(signedIn, /0 productos|volver=%2Ffavoritos/);
});
test('unverified favorites do not offer removal or a false empty state', () => {
  for (const result of [paused, { isError: true }, { isSuccess: true, fetchStatus: 'fetching' }]) {
    assert.doesNotMatch(favorites(result), /Quitar producto|Lista vacía|ya no están disponibles/);
  }
});
test('partial metadata offers a refresh without classifying a saved product as removed', () => {
  const html = favorites({ isSuccess: true, fetchStatus: 'idle', data: { products: [{ id: 'one' }], metadata: {} } });
  assert.match(html, /Actualizar lista/);
  assert.doesNotMatch(html, /Quitar producto/);
});
test('confirmed unlisted products can still be removed', () => {
  assert.match(favorites({ isSuccess: true, fetchStatus: 'idle', data: { products: [], metadata: {} } }), /Quitar producto/);
});
test('buyer favorites and orders announce paused reads instead of indefinite loading', () => {
  for (const html of [favorites(paused, true), render('components/orders', 'Orders', paused), render('components/orders', 'Order', paused)]) {
    assert.match(html, /Sin conexión/);
    assert.doesNotMatch(html, /Cargando|Lista vacía/);
  }
});
test('cached buyer favorites remain visible when a refresh pauses', () => {
  const html = favorites({ fetchStatus: 'paused', data: { products: [{ id: 'one' }], metadata: {one:{}} } }, true);
  assert.match(html, /Productos guardados/);
  assert.match(html, /Sin conexión/);
});

test('buyer dashboard keeps purchase shortcuts before store management and exposes help', () => {
  const html = render('app/cuenta/page', 'default', {}, true);
  for (const path of ['pedidos', 'direcciones', 'notificaciones', 'favoritos', 'carrito', 'contacto', 'eliminar-cuenta']) {
    assert.ok(html.includes('href="/' + path + '"'));
  }
  assert.ok(html.indexOf('Mis pedidos') < html.indexOf('Gestión de tiendas'));
  assert.match(html, /Cerrar sesión/);
});

const profile = (shipping_info, showAbout) => render('components/store-profile', 'StoreProfile', {}, false, {
  store: { name: 'Tienda local', slug: 'local', shipping_info },
  catalogHref: '/tienda/local?category=audio', aboutHref: '/tienda/local?vista=tienda', showAbout,
});
test('lengthy dispatch information remains available once and preserves the filtered return path', () => {
  const dispatch = 'Lunes a viernes. '.repeat(8).trim();
  const catalog = profile(dispatch, false);
  assert.match(catalog, /Ver información de despacho/);
  assert.ok(!catalog.includes(dispatch));
  const about = profile(dispatch, true);
  assert.equal(about.split(dispatch).length, 2);
  assert.match(about, /href="\/tienda\/local\?category=audio">Ver productos de Tienda local/);
});
test('short dispatch stays visible and blank descriptions use the fallback', () => {
  assert.match(profile('Entrega local', false), /Entrega local/);
  assert.doesNotMatch(profile('   ', false), /Sobre la tienda|store-profile-tabs/);
  assert.match(profile('Entrega local', false), /Sobre la tienda/);
  assert.match(profile('   ', true), /Consulta la disponibilidad[\s\S]+Ver productos de Tienda local/);
});
test('paused following is announced separately from an active store subscription', () => {
  const html = render('components/store-follow', 'StoreFollow', paused, true);
  assert.match(html, /Sin conexión/);
  assert.match(html, /disabled/);
  assert.doesNotMatch(html, /Siguiendo/);
});

test('address editor matches the accepted lengths and distinguishes optional fields', () => {
  const html = render('components/addresses', 'AddressEditor', { isSuccess: true, data: [] });
  for (const [name, limit] of Object.entries({ label: 40, city: 80, municipality: 80, line1: 200 })) {
    const input = html.match(/<(?:input|textarea)[^>]+>/g).find(tag => tag.includes('name="' + name + '"'));
    if(name==='line1')assert.match(input,/^<textarea.*autocomplete="street-address"/i);
    assert.match(input, new RegExp('maxlength="' + limit + '"', 'i'));
  }
  assert.match(html, /Municipio \(opcional\)/);
  assert.match(html, /0412 123 4567/);
});
test('paused address and notification queries do not report empty lists', () => {
  for (const [file, name] of [['addresses', 'Addresses'], ['notifications', 'Notifications']]) {
    const html = render('components/' + file, name, paused, true);
    assert.match(html, /Sin conexión/);
    assert.doesNotMatch(html, /Cargando|Lista vacía/);
    assert.match(html, /href="\/cuenta"/);
  }
});
test('inbox counts distinct unread notices across overlapping pages and keeps store orders private', () => {
  const n = { id: 'one', title: 'Nuevo aviso', body: 'Texto', created_at: '2026-12-11', kind: 'order',
    data: { audience: 'store', order_id: '00000000-0000-0000-0000-000000000001' } };
  const html = render('components/notifications', 'Notifications', {
    data: { pages: [{ items: [n] }, { items: [n, { ...n, id: 'two', read_at: '2026-12-12' }] }] },
  }, true);
  assert.match(html, /<nav [^>]*class="inbox-nav"[^>]*>.*href="\/pedidos".*Mis pedidos<\/a><\/nav>/);
  assert.equal(html.split('Mis pedidos').length, 2);
  assert.match(html, /Sin leer \(1\)/);
  assert.equal(html.split('Nuevo aviso').length, 3);
  assert.doesNotMatch(html, /Ver pedido/);
});

test('storefront navigation uses aligned icons instead of inline arrow characters', () => {
  const source = path.join(root, 'src');
  const offenders = [];
  for (const name of fs.readdirSync(source, { recursive: true })) {
    if (!name.endsWith('.tsx')) continue;
    const lines = fs.readFileSync(path.join(source, name), 'utf8').split('\n');
    lines.forEach((line, index) => {
      if (/[←→↑↗]/u.test(line) && !line.trimStart().startsWith('//')) offenders.push(name + ':' + (index + 1));
    });
  }
  assert.deepEqual(offenders, []);
});

test('recovery and signup share a single heading and accessible verification input', () => {
  for (const type of ['signup', 'recovery']) {
    const html = render('components/verify-code', 'VerifyCode', {}, false, { type, email: 'prueba@example.com' });
    assert.match(html, /class="buyer-access-form access-verification"/);
    assert.match(html, /<h1>Revisa tu correo<\/h1>/);
    assert.match(html, /one-time-code/);
    assert.doesNotMatch(html, /login-form/);
  }
});

test('support pages retain all published links and group related actions', () => {
  for (const page of require(root + '/src/data/policies.json').pages) {
    const html = render('components/information-page', 'InformationPage', {}, false, { slug: page.slug });
    assert.equal(html.split('<h1>').length, 2);
    for (const section of page.sections) {
      for (const link of section.links ?? []) {
        assert.ok(html.includes('href="' + link.href.replaceAll('&', '&amp;') + '"'));
        assert.match(html, /class="information-actions"/);
      }
    }
  }
});

for (const purpose of ['login', 'register']) {
  const methods = result => render('components/google-access-button', 'GoogleAccessButton', result, false, {
    purpose, returnTo: '/checkout', children: 'Formulario de correo',
  });
  test(purpose + ' prioritizes Google and collapses credentials', () => {
    const html = methods({ data: true });
    assert.match(html, /Continuar con Google.*aria-expanded="false".*Continuar con correo/);
    assert.match(html, /hidden="">Formulario de correo/);
  });
  test(purpose + ' keeps email accessible when Google is disabled or unreachable', () => {
    for (const result of [{ data: false }, { isError: true, fetchStatus: 'idle' }, { fetchStatus: 'paused' }]) {
      const html = methods(result);
      assert.match(html, /Formulario de correo/);
      assert.doesNotMatch(html, /Continuar con Google|hidden="">Formulario/);
      if (result.isError) assert.match(html, /Reintentar/);
    }
  });
}

test('each policy topic has a stable readable destination with a keyboard path back', () => {
  for(const page of require(root+'/src/data/policies.json').pages) {
    const html = render('components/information-page','InformationPage',{},false,{slug:page.slug});
    assert.ok(html.includes(page.updatedAt ?? require(root+'/src/data/policies.json').updatedAt));
    if(page.sections.length<=3) {
      assert.ok(!html.includes('id="temas"'));
      continue;
    }
    assert.ok(html.includes('id="temas"'));
    const anchors = [...html.matchAll(/<section id="([a-z0-9-]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(anchors).size,page.sections.length);
    for(const anchor of anchors)assert.ok(html.includes('href="#'+anchor+'"'));
    assert.ok(html.includes('href="#temas"'));
  }
});

test('a saved product that disappeared is not an empty list, nor is missing metadata',()=>{
 const entries=[{product_id:'one'}];
 for(const data of [{products:[],metadata:{}},{products:[{id:'one'}],metadata:{}}]){
   const html=favorites({fetchStatus:'idle',entries,data,isSuccess:true},true);
   assert.match(html,/Actualizar lista/);
   assert.doesNotMatch(html,/Lista vacía|Quitar producto/);
 }
});
