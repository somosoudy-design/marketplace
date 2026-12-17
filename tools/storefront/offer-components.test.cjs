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
const coreCache = new Map();
function load(relative, ports = {}) {
  const filepath = path.join(root, relative);
  const out = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(filepath, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  vm.runInNewContext(source, { module: out, exports: out.exports, require: name => {
    if (name in ports) return ports[name];
    if (name.startsWith('.')) {
      const dependency = path.relative(root, path.resolve(path.dirname(filepath), name)) + '.ts';
      if (!coreCache.has(dependency)) coreCache.set(dependency, load(dependency));
      return coreCache.get(dependency);
    }
    return createRequire(filepath)(name);
  }});
  return out.exports;
}
const core = Object.assign({}, ...['store-link', 'money', 'availability', 'product-selection', 'eta', 'catalog-presentation', 'option-swatch', 'commerce-presentation', 'payment-presentation'].map(name => load('packages/core/src/' + name + '.ts')));
const selection = load('apps/storefront/src/lib/catalog-selection.ts');
const Link = ({ children, prefetch, ...props }) => React.createElement('a', props, children);
const icons = new Proxy({}, { get: () => () => null });
const basePorts = {
  '@/lib/store-presentation': require('../../apps/storefront/src/lib/store-presentation.ts'),
 'react/jsx-runtime': req('react/jsx-runtime'), react: React, '@kora/core': core, 'next/link': { default: Link }, 'lucide-react': icons };
basePorts['./store-avatar'] = load('apps/storefront/src/components/store-avatar.tsx', {
  ...basePorts, '@kora/api': { publicImageUrl: (_base, _bucket, path) => path }, '@/lib/env': { env: { url: '' } },
});
basePorts['./store-seal'] = load('apps/storefront/src/components/store-seal.tsx', basePorts);
basePorts['./store-badge'] = load('apps/storefront/src/components/store-badge.tsx', { ...basePorts, './store-badge.css': {} });
basePorts['@/lib/dispatch'] = load('apps/storefront/src/lib/dispatch.ts', basePorts);
const offers = load('apps/storefront/src/components/offer.tsx', basePorts);
const quantities = load('apps/storefront/src/components/quantity-control.tsx', basePorts);
const detailPorts = {
 './gallery-viewer': { EnlargePhoto: () => null, GalleryViewer: () => null },
 './link-progress': { LinkProgress: () => null },
 ...basePorts,
 'next/navigation': { useSearchParams: () => null, useRouter: () => ({ push() {} }) },
 '@tanstack/react-query': { useQueryClient: () => ({}), useMutation: () => ({ reset() {}, isPending: false }) },
 './photo': { ProductPhoto: () => null }, './color-dot': { ColorDot: () => null, optionColorLabel: core.variantSwatchLabel }, './favorite': { Favorite: () => null },
 './product-share': { ProductShare: props => React.createElement('span', {'data-shared-variant':props.variantId}) },
 './product-reviews': { ProductReviews: () => null }, './product-questions': { ProductQuestions: () => null }, './product-questions.css': {},
 './quantity-control': quantities, './offer': offers, './product-card': { ProductGrid: () => null },
 '@/lib/providers': { useAccount: () => ({ session: null, ready: true }) },
 '@/lib/format': { money: core.formatOfferPrice }, '@/lib/photos': { catalogText: x => x, catalogSample: () => false, photo: () => null },
  '@/lib/product-link': require('../../apps/storefront/src/lib/product-link.ts'),
  '@/lib/catalog-copy': require('../../apps/storefront/src/lib/catalog-copy.ts'),
  './catalog-price': { CatalogPrice: ({ usd, compareAt }) => React.createElement('strong', null,
    usd == null ? 'Precio no disponible' : core.formatOfferPrice(usd),
    compareAt == null ? null : React.createElement('del', null, core.formatOfferPrice(compareAt))) },
 '@/lib/catalog-selection': selection, '@/lib/cart-intents': {}, '@/lib/guest-storage': {}, '@/lib/guest-errors': {},
 '@/lib/guest-hooks': { useGuestCartState: () => ({ ready: true }) },
};
const { ProductDetail } = load('apps/storefront/src/components/product-detail.tsx', detailPorts);
const { ProductCard } = load('apps/storefront/src/components/product-card.tsx', detailPorts);
function productProps({availability = 'on_order', stock = null, active = true, variantId} = {}) {
 return { product: { id:'product', slug:'prueba', title:'Producto real', store_id:'shop', store_name:'Mayami', store:{id:'5afbabbf-0678-40ee-a5d8-540f53efe114',name:'Mayami',slug:'kora',kind:'platform',status:'active'}, category_slug:'audio', category_name:'Audio', availability, max_per_order:10, lead_min_days:5, lead_max_days:10, related:[], description:'Qué incluye la caja\n• Trípode con pinza\nProducto nuevo. Entrega estimada: 15 a 23 días.' }, metadata: { condition:null,variants:[{variant_id:'variant',sku:'SKU',title:'Única',options:{},active,stock,price_usd:38.6,images:[]}],general_images:[] },relatedMetadata:{},initialVariantId:variantId };
}
const render = element => renderToStaticMarkup(element);
test('seller link exposes the official name and canonical path', () => {
 const html=render(React.createElement(offers.SellerLink,{id:'5afbabbf-0678-40ee-a5d8-540f53efe114',name:'Mayami',slug:'kora',kind:'platform',status:'active'}));
 assert.match(html, /href="\/tienda\/mayami"/); assert.match(html, /MAYAMI/); assert.doesNotMatch(html,/Vendido por/);
 assert.match(html, /class="sr-only">Ver tienda /);
 assert.match(html, /data-tier="official"[^>]+aria-controls="[^"]+"/i);
 assert.match(html, /<dialog/);
});
test('published content preserves attribution and escapes seller HTML', () => {
 const html=render(React.createElement(offers.ProductContent,{seller:'Mayami',description:'Qué incluye la caja\n• Trípode con pinza\n<script>bad()</script>\nEntrega estimada: 15 a 23 días.'}));
 assert.match(html,/Información publicada por Mayami/); assert.match(html,/Trípode con pinza/); assert.match(html,/15 a 23 días/); assert.match(html,/&lt;script&gt;bad\(\)&lt;\/script&gt;/); assert.doesNotMatch(html,/<script>/);
});
test('preparation labels never promise delivery or show a zero-day range', () => {
  const { storefrontDispatch } = basePorts['@/lib/dispatch'];
  assert.equal(storefrontDispatch('available', 0, 0), 'Preparación estimada para el mismo día');
  assert.equal(storefrontDispatch('available', 0, 1), 'Preparación estimada de hasta 1 día');
  assert.equal(storefrontDispatch('available', 1, 1), 'Preparación estimada de 1 día');
  assert.equal(storefrontDispatch('on_order', 5, 10), 'Preparación estimada de 5 a 10 días');
  for (const pair of [[1,0],[-1,2],[NaN,3],[2,2.5],[null,1]]) assert.equal(storefrontDispatch('available', ...pair), null);
  for (const type of ['in_transit', 'reservable', 'unavailable']) {
    assert.equal(storefrontDispatch(type, 0, 1), core.describeDispatchStage(type, 0, 1));
  }
});
test('dispatch component is absent for unavailable or incomplete estimates', () => {
 assert.equal(render(React.createElement(offers.DeliveryStage,{availability:'unavailable',minimum:5,maximum:10})), '');
 assert.equal(render(React.createElement(offers.DeliveryStage,{availability:'on_order',minimum:5})), '');
});
test('detail preserves USD, modality, seller source and technical variant identity', () => {
 const html=render(React.createElement(ProductDetail,productProps()));
 assert.match(html,/\$38,60 USD/); assert.match(html,/Por encargo/); assert.match(html,/Preparación estimada de 5 a 10 días/); assert.match(html,/Entrega estimada: 15 a 23 días/);
 assert.doesNotMatch(html,/data-shared-variant=/); assert.doesNotMatch(html,/>Única</); assert.doesNotMatch(html,/Condición: Nuevo/);
});
test('a single matching offer keeps its published comparison on the card, detail and pinned price', () => {
  const props = productProps();
  Object.assign(props.product, { price_usd: 23, compare_at_usd: 30, is_demo: false });
  props.metadata.product_id = props.product.id;
  const option = props.metadata.variants[0];
  Object.assign(option, { price_usd: 23, compare_at_usd: null });
  const count = (Component, expected) => {
    const card = render(React.createElement(Component, props));
    assert.equal(card.split('<del>$' + expected + ',00 USD</del>').length - 1, Component === ProductCard ? 1 : 2);
  };
  count(ProductCard, 30);
  count(ProductDetail, 30);
  option.compare_at_usd = 29;
  count(ProductCard, 29);
  count(ProductDetail, 29);
  delete option.compare_at_usd;
  assert.equal(selection.previousPrice(props.product, props.metadata, 'variant', 23), 30);
  props.metadata.variants.push({ ...option, variant_id: 'alt', price_usd: 24, compare_at_usd: 42 });
  assert.equal(selection.previousPrice(props.product, props.metadata, 'alt', 24), 42);
  assert.equal(selection.previousPrice(props.product, props.metadata, 'variant', 23), null);
  assert.doesNotMatch(render(React.createElement(ProductDetail,props)), /<del>/);
});
test('a stale, ambiguous, demo or invalid comparison never invents a discount', () => {
  const actual = ({ product, metadata, option, id='v', usd=23 } = {}) => selection.previousPrice(
    { id: 'p', price_usd: 23, compare_at_usd: 30, ...product },
    { product_id: 'p', variants: [{variant_id:'v', active:true, price_usd:23, ...option}], ...metadata },
    id, usd);
  for (const args of [
    { product: { is_demo: true } }, { product: {price_usd:24} }, {metadata: {product_id:'other'}},
    { id: 'missing' }, {option: {active: false}}, { usd: 24 }, { usd: null }, {usd: NaN},
    { usd:0, option:{price_usd:0,compare_at_usd:30} },
  ]) assert.equal(actual(args), null);
  for (const invalid of [NaN, Infinity, 23, 22, '30', -10, 0]) {
    assert.equal(actual({option:{compare_at_usd:invalid}}), null);
    assert.equal(actual({product:{compare_at_usd:invalid}}), null);
  }
});
test('unavailable product with positive variant stock keeps purchase disabled', () => {
 const html=render(React.createElement(ProductDetail,productProps({availability:'unavailable',stock:1})));
 assert.match(html,/aria-label="Aumentar cantidad de Producto real" disabled=""/);
 assert.match(html,/class="button"[^>]*disabled=""[^>]*>No disponible<\/button>/);
 assert.doesNotMatch(html,/Listo para despacho|Preparación estimada/);
});
test('an invalid requested variant cannot display a purchasable status', () => {
 const html=render(React.createElement(ProductDetail,productProps({variantId:'retirada'})));
 assert.match(html,/Esta opción ya no está disponible/);
 assert.match(html,/data-testid="product-availability">No disponible/);
 assert.doesNotMatch(html,/data-testid="product-availability">Por encargo/);
});
test('a catalog card with no active variant cannot advertise availability', () => {
 const html=render(React.createElement(ProductCard,productProps({availability:'available',active:false})));
 assert.match(html,/Precio no disponible/);
 assert.match(html,/data-testid="product-availability">No disponible/);
});
test('the quantity component allows reducing an excess and prevents increases', () => {
 const calls=[];
 const tree=quantities.QuantityControl({quantity:5,maximum:2,label:'Trípode',onChange:n=>calls.push(n)});
 const children=tree.props.children;
 assert.equal(children[0].props.disabled,false); assert.equal(children[2].props.disabled,true);
 children[0].props.onClick(); assert.deepEqual(calls,[4]);
});

test('current unknown condition takes precedence over a saved condition in guest cart', () => {
  const { guestCartView } = load('apps/storefront/src/lib/guest-cart-view.ts', {
    '@kora/core': core, '@/lib/dispatch': basePorts['@/lib/dispatch'], './catalog-selection': selection,
  });
  const props = productProps();
  const product = { ...props.product, catalog_metadata: props.metadata };
  const saved = [{ product_id: product.id, variant_id: 'variant', quantity: 1, title: product.title, price_usd: 38.6, product_condition: 'new' }];
  const view = guestCartView(saved, { products: new Map([[product.id, product]]), metadata: new Map() });
  assert.equal(view.lines[0].product_condition, null);
  assert.equal(view.lines[0].quantity, 1);
});


test('guest quantity limits preserve zero stock without inventing an available unit', () => {
  const { guestCartView } = load('apps/storefront/src/lib/guest-cart-view.ts', {
    '@kora/core': core, '@/lib/dispatch': basePorts['@/lib/dispatch'], './catalog-selection': selection,
  });
  const props = productProps({ stock: 0 });
  const product = { ...props.product, catalog_metadata: props.metadata };
  const saved = [{ product_id: product.id, variant_id: 'variant', quantity: 2, title: product.title, price_usd: 38.6 }];
  const view = guestCartView(saved, { products: new Map([[product.id, product]]), metadata: new Map() });
  assert.equal(view.lines[0].max_quantity, 0);
  assert.equal(view.lines[0].quantity, 2);
  assert.equal(view.lines[0].issue, 'sold_out');
});


test('a technical variant name shows its declared attributes inside the selector', () => {
  const props = productProps();
  props.metadata.variants[0].options = { capacity: '128 GB' };
  const html = render(React.createElement(ProductDetail, props));
  assert.match(html, /128 GB/);
  assert.doesNotMatch(html, />Única</);
});

test('a detail puts price first and gives one clear route to the store, questions and real ratings', () => {
  const props = productProps();
  props.product.store.logo_path = 'demo/kora-logo.webp';
  props.product.store_status = 'active';
  props.product.brand_name = 'Producto';
  props.product.subtitle = 'El detalle más útil';
  props.product.related = [{ ...props.product, id: 'related' }];
  const html = render(React.createElement(ProductDetail, props));
  assert.equal(html.includes('href="#opiniones"'), false);
  assert.match(html, /<h1>Producto real<\/h1>.*\$38,60 USD.*El detalle más útil.*\/icon.svg.*Vendido por.*href="#preguntas".*Preguntar/);
  assert.match(html, /Más de MAYAMI.*href="\/tienda\/mayami"/);
  assert.doesNotMatch(html, />Producto<\/span>/);
  Object.assign(props.product, { rating_count: 8, rating_avg: 4.5, related: [{ store_id: 'other' }] });
  const rated = render(React.createElement(ProductDetail, props));
  assert.match(rated, /href="#opiniones".*4,5.*\(8\)/);
  assert.match(rated, /Más en Audio.*href="\/buscar\?category=audio"/);
});
test('detail sections preserve short text, unique seller details, negations, lists and specifications', () => {
  const content = props => render(React.createElement(offers.ProductContent, { seller: 'Tienda', ...props }));
  assert.equal(content({ intro: 'Verde y crema.', description:'Verde y crema', highlights: ['  Verde y crema  '] }), '');
  const title = 'Polvo Salomé Natural Finishing';
  assert.equal(content({ title, intro:'Descripción breve.', description:'Polvo Salomé – Natural Finishing\nDescripción breve.' }), '');
  assert.match(content({ title, description:'Polvo Salomé Natural Finishing + extra\n• Contenido de 10 g' }), /Finishing \+ extra/);
  const short = content({ description: 'Texto breve del vendedor.' });
  assert.match(short, /<p>Texto breve del vendedor\.<\/p>/);
  assert.doesNotMatch(short, /<details/);
  const long = content({
    intro: 'Tamaño mediano.', highlights: ['Tamaño mediano', 'Tallos verdes.', 'Con maceta', 'Sin luz', 'No necesita riego', 'Lavable'],
    description: 'Más información.\nCaracterísticas principales\n• Tallos verdes\n• Incluye la tapa\n• No incluye la tapa\nEspecificaciones\n• Altura: 26 cm\n• Color: verde\nQué incluye la caja\n• Con maceta',
  });
  assert.equal(long.split('Tallos verdes').length - 1, 1);
  assert.equal(long.split('Con maceta').length - 1, 2);
  assert.match(long, /<summary>Descripción completa<\/summary>.*Lavable.*Incluye la tapa.*No incluye la tapa/);
  assert.match(long, /<summary>Especificaciones<\/summary>.*<dt>Altura<\/dt><dd>26 cm<\/dd>/);
  assert.match(long, /<summary>Qué incluye la caja<\/summary>/);
});
