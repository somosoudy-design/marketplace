// Only in-memory sample catalog and local authenticated reads. This never forwards requests.
// The sample images come from the repository, served at their fake storage names on loopback.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const base = new URL('../../../apps/storefront/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('src/data/commercial-catalog.json', base), 'utf8'));
const photos = new Map();
const id = (n) => 'a0a00000-0000-4000-8000-' + String(n).padStart(12, '0');
const now = new Date().toISOString();
const user = {
  id: id(990),
  email: 'buyer@example.com',
  aud: 'authenticated',
  role: 'authenticated',
  created_at: now,
  user_metadata: { full_name: 'Cliente de prueba' },
  app_metadata: {},
};
const seller = {
  ...user,
  id: id(991),
  email: 'seller@example.com',
  user_metadata: { full_name: 'Vendedor de prueba' },
};
const vendor = {
  id: id(950),
  kind: 'seller',
  name: 'Tienda de prueba',
  slug: 'tienda-de-prueba',
  status: 'active',
  is_demo: false,
  rating_avg: null,
  rating_count: 0,
  accent: '#7242ef',
  logo_path: null,
  cover_path: null,
  tagline: 'Tecnología y artículos para tu casa',
  description: 'Catálogo de prueba local.',
  shipping_info: 'Envíos nacionales.',
  policies: {},
  since: now,
  created_at: now,
};
const categories = ['Tecnología', 'Audio', 'Belleza', 'Hogar', 'Accesorios', 'Mascotas', 'Odontología'].map(
  (name, i) => ({
    id: id(970 + i),
    name,
    slug: name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, ''),
    parent_id: null,
    sort: i + 1,
    active: true,
    icon: name === 'Belleza' ? 'brush' : name === 'Audio' ? 'headphones' : null,
    tone: 'lilac',
    image_path: null,
  }),
);
const samples = [
  ['audifonos-anc-over-ear', 'Audífonos inalámbricos con cancelación de ruido', 1, 29.9],
  ['audifonos-in-ear-estuche', 'Audífonos Bluetooth con estuche de carga USB-C', 1, 21.5, 'on_order'],
  ['parlante-portatil', 'Parlante portátil resistente al agua', 1, 33],
  ['ugreen-cable-usb-c-100w', 'Cable USB-C de carga rápida de 100 W', 4, 8],
  ['ugreen-revodok-hub-6-en-1', 'Hub USB-C 6 en 1 con HDMI', 0, 59, 'on_order'],
  ['ugreen-nexode-65w', 'Cargador compacto de pared USB-C 65 W', 0, 31],
  ['sheglam-rubor-liquido', 'Rubor líquido de acabado natural', 2, 12],
  ['lampara-mesa-lino', 'Lámpara de mesa con pantalla de lino', 3, 25],
  ['reloj-inteligente-deportivo', 'Reloj inteligente deportivo', 0, 51.45],
  ['esponjas-maquillaje-x4', 'Set de esponjas de maquillaje', 2, 4.25],
  ['cama-ovalada-mascotas', 'Cama acolchada para mascotas', 5, 12.99],
  ['espejos-bucales-x12', 'Espejos dentales de acero', 6, 22.5],
  ['teclado-mecanico-compacto', 'Teclado mecánico compacto con USB-C', 0, 69.95, 'sold_out'],
  ['organizador-bambu', 'Organizador de bambú para escritorio', 3, 23.95],
  ['audifonos-deportivos', 'Audífonos deportivos Bluetooth', 1, 10.95, 'in_transit'],
  ['guantes-nitrilo-x100', 'Guantes de nitrilo sin látex', 6, 12.5, 'unavailable'],
  ['vela-aromatica-vaso', 'Vela aromática en vaso de vidrio', 3, 18, 'reservable'],
  ['sin-foto', 'Adaptador de audio sin foto', 1, 6],
];
function photoFor(slug) {
  const photo = manifest.photos.find((p) => p.originalPath === 'demo/' + slug + '-1.webp' && !p.variantId);
  return photo && /^\/catalog\/[\da-f]+\.(webp|jpg|png)$/.test(photo.source) ? photo : undefined;
}
const cards = samples.map(([slug, title, c, price, availability = 'available'], i) => {
  const category = categories[c],
    photo = photoFor(slug);
  const path = photo ? 'prueba/' + photo.source.split('/').pop() : null;
  if (path) photos.set('/storage/v1/object/public/catalog/' + path, photo.source);
  return {
    id: id(i + 1),
    slug,
    title,
    subtitle: null,
    image_path: path,
    store_id: vendor.id,
    store_name: vendor.name,
    store_slug: vendor.slug,
    store_kind: vendor.kind,
    store_status: 'active',
    category_name: category.name,
    category_id: category.id,
    category_slug: category.slug,
    tone: category.tone,
    brand_name: null,
    condition: 'new',
    availability,
    origin: 'local',
    price_usd: price,
    compare_at_usd: null,
    stock_total: availability === 'available' ? 3 : availability === 'sold_out' ? 0 : null,
    lead_min_days: availability === 'available' ? 0 : 3,
    lead_max_days: availability === 'available' ? 1 : 6,
    popularity: 100 - i,
    published_at: now,
    is_demo: false,
    moderation_status: 'published',
    rating_avg: null,
    rating_count: 0,
  };
});
// Legacy slugs are only unique within a seller's catalog. Keep these offers outside fixture totals.
const soundVendor = { ...vendor, id: id(948), slug: 'la-casa-del-sonido', name: 'La Casa del Sonido' };
const twins = [
  { ...cards[0], id: id(941), slug: 'sonido-inalambrico' },
  {
    ...cards[1],
    id: id(942),
    slug: 'sonido-inalambrico',
    store_id: soundVendor.id,
    store_slug: soundVendor.slug,
    store_name: soundVendor.name,
  },
];
// Direct links only. These choices must never change pagination or catalog totals.
const examples = [
  { ...cards[0], id: id(961), slug: 'tallas', title: 'Franelas en tres colores',
    labels: ['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((size) => 'Mix negro/gris/blanco / Talla ' + size) },
  { ...cards[0], id: id(962), slug: 'modelos', title: 'Forro para celular',
    labels: [11, 12, 13, 14, 15, 16].flatMap((n) => ['', ' Pro', ' Pro Max'].map((suffix) => 'iPhone ' + n + suffix)) },
  { ...cards[0], id: id(963), slug: 'iniciales', title: 'Cadena con inicial',
    labels: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((value) => 'Letra ' + value) },
];
const samplesById = [...cards, ...twins, ...examples];
function detail(card) {
  if (!card) return null;
  const num = samplesById.indexOf(card) + 1;
  const images = card.image_path
    ? [{ id: id(400 + num), path: card.image_path, width: 1024, height: 1024, sort: 0, alt: card.title }]
    : [];
  const colors = num === 1 || card.id === twins[0].id ? ['Verde', 'Blanco', 'Azul'] : [];
  const variants = (card.labels?.map(() => null) ?? (colors.length ? colors : [null])).map((color, i) => ({
    id: id((card.labels ? num * 100 : num * 10) + i + 100),
    variant_id: id((card.labels ? num * 100 : num * 10) + i + 100),
    sku: 'TEST-' + num + '-' + i,
    title: card.labels?.[i] ?? color ?? 'Única',
    options: color ? { Color: color } : {},
    price_usd: i === 1 ? 37.5 : card.price_usd,
    stock: i === 2 ? 0 : card.stock_total,
    active: true,
    updated_at: now,
    color,
    media_classified: true,
    media_state: !i && images.length ? 'mapped' : 'none',
    images: i === 0 ? images : [],
  }));
  return {
    ...card,
    images,
    variants,
    general_images: [],
    variant_image_links: images.map((image) => ({ image_id: image.id, variant_id: variants[0].id, sort: 0 })),
    installment_options: [],
    store: card.store_id === soundVendor.id ? soundVendor : vendor,
    catalog_metadata: {
      product_id: card.id,
      condition: card.condition,
      updated_at: now,
      colors,
      variants,
      general_images: [],
    },
    description: 'Información de ejemplo para revisar la ficha en el teléfono y la computadora.',
    highlights: num === 1 ? ['Conexión Bluetooth', 'Carga por USB-C', 'Almohadillas ajustables'] : null,
    option_names: colors.length ? ['Color'] : [],
    max_per_order: 6,
    weight_kg: 0.35,
    is_favorite: false,
    alert_requested: false,
    related: cards.filter((item) => item !== card && item.category_id === card.category_id).slice(0, 4),
  };
}
const profile = {
  ...vendor,
  product_count: cards.length,
  reviews: [],
  categories: categories.map(({ slug, name }) => ({
    slug,
    name,
    count: cards.filter((c) => c.category_slug === slug).length,
  })),
};
const normalize = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[-_/]/g, ' ')
    .trim();
const editorial = [
  ['sonido', 'Sonido en casa', 'Audífonos y parlantes para trabajar, jugar o escuchar música.', [2, 0, 1]],
  ['escritorio', 'Un escritorio más cómodo', 'Luz, conexiones y orden para tu espacio.', [7, 4, 13]],
  ['cuidado', 'Cuidado personal', null, [6, 9]],
  ['conecta', 'Accesorios para llevar contigo todos los días', 'Conecta tu teléfono donde estés.', [5, 3, 4]],
  ['vacia', 'Sin artículos', null, []],
  ['agotada', 'Últimas unidades agotadas', null, [12, 15]],
  ['proxima', 'Selección sin estrenar', null, [1], '2099-01-01T00:00:00Z'],
  ['finalizada', 'Selección pasada', null, [2], null, '2001-01-01T00:00:00Z'],
  ['oculta', 'Selección oculta', null, [1], null, null, false],
].map(([slug, title, subtitle, indices, starts_at = null, ends_at = null, active = true], i) => ({
  id: id(640 + i),
  slug,
  title,
  subtitle,
  tone: 'mint',
  layout: 'rail',
  starts_at,
  ends_at,
  active,
  products: indices.map((i) => cards[i]),
}));
const curated = editorial.filter((c) => c.active && !c.starts_at && !c.ends_at);
const links = curated.flatMap((block) =>
  block.products.map((product, sort) => ({
    product_id: product.id,
    collection_id: block.id,
    sort,
    'collections.slug': block.slug,
    'collections.active': block.active,
    'products.moderation_status': product.moderation_status,
    'products.is_demo': product.is_demo,
    'products.stores.status': product.store_status,
    collections: { slug: block.slug, active: block.active, starts_at: block.starts_at, ends_at: block.ends_at },
  })),
);
function search(p) {
  const words = normalize(p.p_query).split(/\s+/);
  const matches = cards.filter(
    (c) =>
      (!p.p_collection || curated.find((b) => b.slug === p.p_collection)?.products.includes(c)) &&
      (!p.p_category || p.p_category === c.category_slug) &&
      (!p.p_store || p.p_store === c.store_slug) &&
      (!p.p_availability || p.p_availability.includes(c.availability)) &&
      (p.p_min_price == null || c.price_usd >= p.p_min_price) &&
      (p.p_max_price == null || c.price_usd <= p.p_max_price) &&
      words.every((word) => normalize([c.title, c.category_name, c.store_name].join(' ')).includes(word)),
  );
  if (p.p_sort === 'price_asc') matches.sort((a, b) => a.price_usd - b.price_usd);
  if (p.p_sort === 'price_desc') matches.sort((a, b) => b.price_usd - a.price_usd);
  const start = Number(p.p_offset ?? 0);
  return matches.slice(start, start + Number(p.p_limit ?? 24));
}
const rate = { available: true, rate: 10, source: 'manual', observed_at: now, is_manual: true };
const publicData = {
  home_feed: () => ({
    stores: [vendor],
    categories,
    collections: curated,
    recommended: cards.slice(0, 4),
    recently_viewed: [],
    personalized: false,
  }),
  search_products: search,
  product_detail_commercial: (p) => detail(samplesById.find((item) => item.id === p.p_id)),
  product_detail: (p) => detail(samplesById.find((item) => item.id === p.p_id)),
  catalog_metadata: (p) => samplesById.filter((c) => p.p_ids?.includes(c.id)).map((c) => detail(c).catalog_metadata),
  recommended_products: (p) => cards.filter((c) => !p.p_exclude?.includes(c.id)).slice(0, p.p_limit ?? 4),
  product_questions: () => ({ items: [], count: 0, can_ask: false, can_answer: false, can_moderate: false }),
  product_reviews: () => ({
    items: [],
    summary: { count: 0, avg: null, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } },
  }),
  rate_status: () => rate,
  pricing_today: () => ({ available: false, reason: 'no_snapshot' }),
  store_profile: (p) => (p.p_slug === vendor.slug ? profile : null),
  recently_viewed: () => [],
  track_event: () => null,
  track_recommendation: () => null,
};
const deliverySteps = [
  ['received', 'Pedido recibido', 'Pedido recibido', null],
  ['confirmed', 'Confirmado', 'Confirmado por la tienda', 'full'],
  ['preparing', 'Preparando', 'Preparando tu pedido', 'full'],
  ['dispatched', 'Despachado', 'Despachado', 'full'],
  ['in_transit', 'En tránsito', 'En tránsito', 'full'],
  ['delivered', 'Entregado', 'Entregado', 'full'],
  ['cancelled', 'Cancelado', 'Entrega cancelada', null],
].map(([code, label, buyer_label, requires_payment], n) => ({
  flow: 'seller_shipping',
  seq: n + 1,
  code,
  label,
  buyer_label,
  requires_payment,
  is_terminal: ['delivered', 'cancelled'].includes(code),
  seller_can_set: n > 0 && code !== 'cancelled',
  notify_buyer: n > 0,
}));
const buyerAddress = {
  id: id(770),
  user_id: user.id,
  label: 'Casa de prueba',
  recipient: user.user_metadata.full_name,
  phone: '0412 000 0000',
  region_code: 'VE-G',
  city: 'Valencia',
  line1: 'Calle de ejemplo, edificio de prueba',
  reference: null,
  municipality: 'Valencia',
  country_code: 'VE',
  is_default: true,
  id_document: null,
  updated_at: now,
  created_at: now,
};
const sampleLine = {
  id: id(780),
  order_id: id(801),
  fulfillment_id: id(782),
  product_id: cards[0].id,
  variant_id: id(110),
  title: cards[0].title,
  variant_title: 'Verde',
  quantity: 1,
  unit_price_usd: 29.9,
  line_total_usd: 29.9,
  image_path: cards[0].image_path,
  availability: 'available',
  max_quantity: 3,
  issue: null,
  image_scope: 'variant',
  sku: 'PRUEBA-1',
  product_condition: 'new',
};
const onDate = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const shipping = [
  {
    method_id: id(701),
    kind: 'home_delivery',
    code: 'home',
    name: 'Entrega a domicilio',
    carrier: 'Transporte local',
    is_demo: true,
    cost_usd: 4,
    min_days: 1,
    max_days: 3,
    eta_min_date: onDate(1),
    eta_max_date: onDate(3),
  },
  {
    method_id: id(702),
    kind: 'store_pickup',
    code: 'pickup',
    name: 'Retiro en tienda',
    carrier: 'Tienda de prueba',
    is_demo: true,
    cost_usd: 0,
    min_days: 0,
    max_days: 1,
    eta_min_date: onDate(0),
    eta_max_date: onDate(1),
  },
];
const order = {
  id: id(801),
  number: 'PR-1024',
  buyer_id: user.id,
  status: 'placed',
  payment_status: 'unpaid',
  placed_at: now,
  created_at: now,
  plan_code: 'full',
  items_usd: 29.9,
  shipping_usd: 4,
  financing_usd: 0,
  total_usd: 33.9,
  paid_usd: 0,
  refunded_usd: 0,
  ship_to: buyerAddress,
  order_items: [sampleLine],
  payments: [],
  is_demo: true,
  fulfillments: [
    {
      id: id(782),
      seq: 1,
      status: 'pending',
      store_id: vendor.id,
      stores: { name: vendor.name },
      flow: 'local_stock',
      store_name: vendor.name,
      shipping_method_name: shipping[0].name,
      carrier_name: shipping[0].carrier,
      fulfillment_events: [],
    },
  ],
  payment_obligations: [
    { id: id(805), seq: 1, amount_usd: 33.9, paid_usd: 0, waived_usd: 0, status: 'pending', kind: 'full', due_at: now },
  ],
};
const plan = {
  code: 'full',
  name: 'Pago completo',
  description: null,
  installments: 1,
  interval_days: 0,
  surcharge_pct: 0,
  down_payment_pct: 100,
  allowed_flows: ['local_stock'],
};
function cart(p) {
  const address = p.p_address_id === buyerAddress.id ? buyerAddress : null;
  const selected = address
    ? (shipping.find((option) => option.method_id === p.p_shipping?.local) ?? shipping[0])
    : null;
  const group = {
    key: 'local',
    seq: 1,
    flow: 'local_stock',
    label: 'Entrega local',
    lines: [sampleLine],
    store: vendor,
    weight_kg: 0.35,
    subtotal_usd: 29.9,
    ready_min_days: 0,
    ready_max_days: 1,
    shipping_options: address ? shipping : null,
    selected_shipping: selected,
  };
  const total = selected?.cost_usd ? 33.9 : 29.9;
  return {
    review_token: 'local-' + total,
    plan,
    plans: [plan],
    groups: [group],
    issues: 0,
    address,
    schedule: [{ seq: 1, kind: 'full', amount_usd: total, due_in_days: 0 }],
    can_place: !!selected,
    needs_address: !address,
    needs_shipping: !selected,
    items_usd: 29.9,
    shipping_usd: selected?.cost_usd ?? 0,
    financing_usd: 0,
    total_usd: total,
    line_count: 1,
  };
}
// Orders with a completed delivery for the private support flow. These do not
// alter the order used by the cart, payments or the normal history fixture.
const supportOrder = (n, f) => ({
  ...order,
  id: id(n),
  number: 'PR-' + n,
  status: 'completed',
  payment_status: 'paid',
  paid_usd: 33.9,
  payment_obligations: [{ ...order.payment_obligations[0], status: 'paid', paid_usd: 33.9 }],
  order_items: [
    { ...sampleLine, id: id(n === 802 ? 778 : 779), order_id: id(n), fulfillment_id: id(f), store_id: vendor.id },
  ],
  fulfillments: [
    {
      ...order.fulfillments[0],
      order_id: id(n),
      id: id(f),
      store_id: vendor.id,
      stores: { name: vendor.name },
      status: 'delivered',
    },
  ],
});
const supportOrders = [supportOrder(802, 786), supportOrder(803, 787)];
const exampleCase = {
  id: id(830),
  number: 'R-2026',
  order_id: id(803),
  buyer_id: user.id,
  fulfillment_id: id(787),
  store_id: vendor.id,
  status: 'seller_responded',
  reason: 'missing_parts',
  resolution: null,
  created_at: now,
  updated_at: now,
};
const exampleChat = [
  { id: 1, author_role: 'buyer', body: 'Al pedido le falta el cable para cargar los audífonos.' },
  { id: 2, author_role: 'seller', body: 'Estamos revisando el empaque con el equipo de despacho.' },
].map((msg) => ({
  ...msg,
  claim_id: exampleCase.id,
  created_at: now,
  hidden: false,
  content_version: 1,
  audience: 'participants',
}));
const privateData = {
  ugc_status: () => ({
    enabled: true,
    accepted: true,
    version: 'local',
    blocks: [],
    policy: { title: 'Normas de la comunidad', paragraphs: ['Usa un lenguaje respetuoso y protege tus datos.'] },
  }),
  claim_ugc_status: () => ({ actor_role: 'buyer', enabled: true, blocked: false, own_block: false }),

  cart_summary_reviewed: cart,
  cart_summary: cart,
  checkout_preview_reviewed: cart,
  my_google_link_recovery_status: () => null,
};
const tables = {
  collections: editorial.map(({ products, ...data }) => data),
  collection_products: links,
  product_cards: cards,
  product_variants: samplesById.flatMap((card) =>
    detail(card).variants.map((v) => ({ id: v.id, product_id: card.id })),
  ),
  products: cards,
  stores: [vendor],
  categories: [...categories, { ...categories[0], id: id(978), name: 'Descanso', slug: 'descanso', sort: 9 }],
  payment_methods: [],
  fulfillment_steps: deliverySteps,
  regions: [
    { code: 'VE-G', name: 'Carabobo', country_code: 'VE' },
    { code: 'VE-L', name: 'Mérida', country_code: 'VE' },
  ],
  cities: [
    { id: id(700), country_code: 'VE', region_code: 'VE-G', name: 'Valencia', is_capital: true },
    { id: id(701), country_code: 'VE', region_code: 'VE-G', name: 'Puerto Cabello', is_capital: false },
    { id: id(702), country_code: 'VE', region_code: 'VE-L', name: 'Mérida', is_capital: true },
  ],
  app_settings: [{ key: 'support', value: {} }],
};
const account = {
  profiles: [
    {
      updated_at: '2026-11-22T12:00:00.000Z',
      marketing_opt_in: false,
      personalization_enabled: true,
      preferences: { notifications: { push: true }, theme: 'auto' },
      id: user.id,
      full_name: 'Cliente de prueba',
      email: user.email,
      phone: null,
    },
  ],
  orders: [order],
  order_items: [],
  addresses: [buyerAddress],
  favorites: [{ user_id: user.id, product_id: cards[0].id, created_at: now }],
  cart_items: [],
  notifications: [],
  store_members: [],
  user_roles: [],
  store_follows: [],
  stock_alerts: [],
  reviews: [],
  claims: [exampleCase],
  claim_messages: exampleChat,
  account_deletion_requests: [],
};

const sampleDetail = detail(cards[0]);
const sellerDelivery = {
  ...order.fulfillments[0],
  store_id: vendor.id,
  order_id: order.id,
  order_number: order.number,
  placed_at: now,
  order_status: order.status,
  payment_level: 'none',
  status: 'received',
  flow: 'seller_shipping',
  carrier_name: null,
  tracking_number: null,
  shipping_kind: 'home_delivery',
  ship_to: buyerAddress,
  items: [{ ...sampleLine, refunded_qty: 0 }],
};
const sellerProduct = {
  ...cards[0],
  base_price_usd: cards[0].price_usd,
  weight_kg: 0.35,
  max_per_order: 6,
  option_names: ['Color'],
  updated_at: now,
  created_at: now,
  description: sampleDetail.description,
  highlights: sampleDetail.highlights,
  product_images: sampleDetail.images.map((im, sort) => ({ ...im, sort })),
  product_variants: sampleDetail.variants.map((v, sort) => ({ ...v, sort })),
  moderation_events: [],
};
const sellerTables = {
  profiles: [
    {
      updated_at: '2026-11-22T12:20:00.000Z',
      marketing_opt_in: false,
      personalization_enabled: false,
      preferences: { notifications: { push: false } },
      id: seller.id,
      full_name: seller.user_metadata.full_name,
      email: seller.email,
      phone: null,
    },
  ],
  store_members: [
    {
      user_id: seller.id,
      role: 'owner',
      store_id: vendor.id,
      stores: { ...vendor, updated_at: now, accent: 'jade', contact_email: 'seller@example.com' },
    },
  ],
  user_roles: [],
  products: [sellerProduct],
  orders: [],
  favorites: [],
  notifications: [],
  reviews: [],
  store_follows: [],
  cart_items: [],
  stock_alerts: [],
  account_deletion_requests: [],
};
const sellerData = {
  seller_dashboard: () => ({ products: { published: 1 }, to_prepare: 0, in_transit: 0, claims_open: 0, low_stock: 1 }),
  seller_fulfillments: (p) => (p.p_scope === 'open' ? [sellerDelivery] : []),
  seller_orders_ready: () => true,
  seller_editor_ready: () => true,
  seller_fulfillment_detail: (p) => (p.p_fulfillment_id === sellerDelivery.id ? sellerDelivery : null),
  seller_product_editor_reviewed: (p) =>
    p.p_product_id === sellerProduct.id
      ? {
          revision: 'review-local',
          product: sellerProduct,
          pricing: {
            product_id: sellerProduct.id,
            weight_kg: 0.35,
            costs: null,
            rule: {},
            snapshot: null,
            variants: [],
          },
        }
      : null,
  my_google_link_recovery_status: () => null,
  cart_summary: () => ({ items: [], line_count: 0, total_usd: 0 }),
  cart_summary_reviewed: () => ({ ...cart({}), groups: [], line_count: 0, issues: 0, plans: [], plan: null, items_usd: 0, total_usd: 0, can_place: false }),
};

export function storefrontFixture() {
  return createServer(async (req, res) => {
    const reply = (value, status = 200) => {
      if (Array.isArray(value)) res.setHeader('Content-Range', '*/' + value.length);
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(value));
    };
    const origin = req.headers.origin;
    if (origin && !['http://127.0.0.1:3226', 'http://127.0.0.1:8089'].includes(origin)) return reply({}, 403);
    if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'OPTIONS, GET, HEAD, POST');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] ?? 'content-type');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Range');
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    try {
      const url = new URL(req.url, 'http://127.0.0.1:54832'),
        path = url.pathname;
      if (path === '/health') return res.writeHead(200).end('local storefront');
      if (photos.has(path) && req.method === 'GET') {
        const photo = photos.get(path);
        const bytes = readFileSync(new URL('public' + photo, base));
        return res
          .writeHead(200, { 'Content-Type': photo.endsWith('jpg') ? 'image/jpeg' : 'image/' + photo.split('.').pop() })
          .end(bytes);
      }
      if (!['GET', 'HEAD', 'POST'].includes(req.method)) return reply({}, 405);
      const isSeller = req.headers.authorization === 'Bearer local-test-seller';
      const signedIn = req.headers.authorization === 'Bearer local-test-buyer';
      if (req.headers.apikey !== 'local-test-only') return reply({}, 403);
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 32768) return reply({}, 413);
      }
      const data = body ? JSON.parse(body) : {};
      if (path === '/auth/v1/health' && req.method === 'GET') return reply({ status: 'ok' });
      if (path === '/auth/v1/settings' && req.method === 'GET') return reply({ external: { google: true } });
      if (path === '/auth/v1/token' && req.method === 'POST') {
        const actor = data.email === seller.email ? seller : user;
        if (data.email !== actor.email || data.password !== 'LocalFixture-26')
          return reply({ message: 'Invalid login credentials' }, 400);
        return reply({
          user: actor,
          access_token: actor === seller ? 'local-test-seller' : 'local-test-buyer',
          refresh_token: 'local-only',
          token_type: 'bearer',
          expires_in: 7200,
        });
      }
      if (path === '/auth/v1/user' && (signedIn || isSeller) && req.method === 'GET')
        return reply(isSeller ? seller : user);
      if (path === '/auth/v1/logout') return reply({});
      if (path.startsWith('/rest/v1/rpc/')) {
        const key = path.split('/').pop();
        if (isSeller && Object.hasOwn(sellerData, key)) {
          if (data.p_store_id && data.p_store_id !== vendor.id) return reply({}, 403);
          return reply(sellerData[key](data));
        }
        const read = Object.hasOwn(publicData, key)
          ? publicData[key]
          : signedIn && Object.hasOwn(privateData, key)
            ? privateData[key]
            : null;
        if (read) return reply(read(data));
      } else if (path.startsWith('/rest/v1/') && ['GET', 'HEAD'].includes(req.method)) {
        const key = path.split('/').pop();
        const rows =
          isSeller && Object.hasOwn(sellerTables, key)
            ? sellerTables[key]
            : Object.hasOwn(tables, key)
              ? tables[key]
              : signedIn && Object.hasOwn(account, key)
                ? account[key]
                : null;
        if (rows) {
          let out = rows;
          if (key === 'product_cards' && url.searchParams.get('slug') === 'eq.sonido-inalambrico') out = twins;
          if (key === 'product_cards' && url.searchParams.get('slug') === 'eq.incompleto')
            out = [
              { ...twins[0], slug: 'incompleto' },
              { ...twins[1], slug: 'incompleto', store_id: null },
            ];
          if (signedIn && key === 'orders' && (url.searchParams.has('fulfillments.id') || url.searchParams.has('id')))
            out = [order, ...supportOrders];
          if (
            signedIn &&
            key === 'order_items' &&
            url.searchParams.get('orders.buyer_id') === 'eq.' + user.id &&
            url.searchParams.get('fulfillments.status') === 'eq.delivered'
          ) {
            out = supportOrders.map((o) => ({
              ...o.order_items[0],
              orders: { buyer_id: user.id, number: o.number, placed_at: o.placed_at },
              fulfillments: { status: 'delivered' },
            }));
          }
          for (const [key, filter] of url.searchParams) {
            if (key === 'orders.buyer_id' || key === 'fulfillments.status') continue;
            if (key === 'fulfillments.id' && filter.startsWith('eq.'))
              out = out.filter((row) => row.fulfillments.some((f) => f.id === filter.slice(3)));
            else if (filter.startsWith('eq.')) out = out.filter((row) => String(row[key]) === filter.slice(3));
            if (filter.startsWith('in.('))
              out = out.filter((row) => filter.slice(4, -1).split(',').includes(String(row[key])));
          }
          if (['collection_products', 'product_cards'].includes(key) && url.searchParams.has('offset'))
            out = out.slice(Number(url.searchParams.get('offset')));
          if (url.searchParams.has('limit')) out = out.slice(0, Number(url.searchParams.get('limit')));
          return reply(req.headers.accept?.includes('vnd.pgrst.object') ? (out[0] ?? null) : out);
        }
      }
      if (/^\/(?:auth|rest)\/v1\/(?:rpc\/)?[a-z_]+$/.test(path))
        console.warn('Lectura sin implementar o cambio bloqueado', req.method, path);
      return reply({ message: 'Operación no habilitada en la prueba local' }, 403);
    } catch {
      return reply({}, 400);
    }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  storefrontFixture().listen(54832, '127.0.0.1', () => console.log('Solo lectura en 127.0.0.1:54832'));
}
