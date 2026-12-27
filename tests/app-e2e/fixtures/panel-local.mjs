// Loopback-only simulator for reviewing an exported panel without touching customer data.
// No upstream service, production key, saved accounts or write operations.
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

const id = '10000000-0000-4000-8000-000000000001';
const now = new Date().toISOString();
// Keep a stable price snapshot across preview and confirmation. A reused
// fixture server may run all day. Expiry scenarios provide their own clock.
let simulatedRateAt = Date.now();
function activeSnapshotTime() {
  if (Date.now() - simulatedRateAt > 3600_000) simulatedRateAt = Date.now();
  return {
    taken_at: new Date(simulatedRateAt).toISOString(),
    valid_until: new Date(simulatedRateAt + 7200_000).toISOString(),
  };
}
const samplePayments = ['pending_verification', 'processing', 'pending_verification', 'confirmed', 'rejected'].map(
  (status, i) => ({
    id: '10000000-0000-4000-8000-00000000005' + i,
    number: 'PG-200' + i,
    order_id: id,
    buyer_id: id,
    quote_id: id,
    status,
    method_code: i === 1 ? 'pasarela' : 'pago_movil',
    currency: i === 1 ? 'USD' : 'VES',
    amount: i === 1 ? '42.00' : '2490.90',
    amount_received: i === 3 ? '1000.00' : null,
    rate_applied: i === 1 ? '1' : '50',
    base_usd: i === 1 ? '42.00' : '49.82',
    fee_usd: '0',
    usd_recognized: i === 3 ? '20.00' : null,
    reference:
      i === 1 ? null : i === 2 ? 'PRUEBA-REFERENCIA-SIN-ESPACIOS-123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ' : 'REF-109' + i,
    proof_path: null,
    payer_name: i === 1 ? null : 'María de prueba',
    payer_bank: 'Banco de prueba',
    payer_phone: null,
    declared_paid_at: now,
    provider: i === 1 ? 'pasarela' : null,
    verified_at: i > 2 ? now : null,
    rejection_reason: i === 4 ? 'Revisa la referencia de prueba' : null,
    created_at: now,
    updated_at: now,
    orders: { number: 'P-10038', total_usd: '69.90', paid_usd: '20' },
    payment_methods:
      i === 1 ? { name: 'Pasarela de prueba', kind: 'automated' } : { name: 'Pago móvil', kind: 'manual' },
    payment_quotes: { rate_source: 'manual', rate_observed_at: now, issued_at: now, expires_at: now },
  }),
);
const second = '10000000-0000-4000-8000-000000000002';
const lines = [
  {
    id,
    order_id: id,
    store_id: id,
    fulfillment_id: id,
    variant_id: id,
    title: 'Lámpara de escritorio regulable para lectura',
    variant_title: 'Verde oliva',
    image_path: null,
    quantity: 3,
    unit_price_usd: '20.00',
    line_total_usd: '60.00',
    commission_usd: '6.00',
    refunded_qty: 1,
    refunded_usd: '20.00',
  },
  {
    id: second,
    order_id: id,
    store_id: id,
    fulfillment_id: id,
    variant_id: second,
    title: 'Audífonos inalámbricos con estuche',
    variant_title: 'Blanco',
    image_path: null,
    quantity: 1,
    unit_price_usd: '29.90',
    line_total_usd: '29.90',
    commission_usd: '2.99',
    refunded_qty: 0,
    refunded_usd: '0',
  },
];
const obligation = {
  id,
  order_id: id,
  orders: { buyer_id: id, number: 'P-10038', status: 'in_progress' },
  kind: 'full',
  seq: 1,
  status: 'partially_paid',
  due_date: '2026-01-02',
  amount_usd: '89.90',
  paid_usd: '20.00',
  waived_usd: '20.00',
};
const upcoming = {
  ...obligation,
  orders: { ...obligation.orders, number: 'P-10042' },
  id: second,
  order_id: second,
  due_date: '2034-01-02',
  amount_usd: '25',
  paid_usd: '0',
  waived_usd: '0',
  status: 'pending',
  kind: 'installment',
};
const upcomingOrder = {
  id: second,
  number: 'P-10042',
  buyer_id: id,
  order_items: [{ ...lines[1], order_id: second, unit_price_usd: 25, line_total_usd: 25 }],
  updated_at: now,
  fulfillments: [],
  payment_obligations: [upcoming],
  payments: [],
  refunds: [],
  placed_at: now,
  status: 'placed',
  payment_status: 'unpaid',
  items_usd: 25,
  total_usd: 25,
  paid_usd: 0,
  refunded_usd: 0,
  discount_usd: 0,
  financing_usd: 0,
  shipping_usd: 0,
  plan_code: 'installment',
  ship_to: { city: 'Valencia' },
  is_demo: true,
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
const cargoSteps = [
  ['confirmed', 'Encargo confirmado'],
  ['purchased', 'Comprado'],
  ['to_locker', 'En camino al casillero'],
  ['customs', 'En aduana'],
  ['out_for_delivery', 'En reparto'],
  ['delivered', 'Entregado'],
  ['cancelled', 'Cancelado'],
].map(([code, label], i) => ({
  flow: 'import_order',
  code,
  label,
  buyer_label: label,
  seq: i + 1,
  requires_payment: i === 0 || i === 6 ? null : i >= 4 ? 'full' : 'down_payment',
  seller_can_set: false,
  notify_buyer: i > 0,
  is_terminal: i >= 5,
}));
const cargoBatch = {
  id,
  code: 'MIA-26-A',
  step_code: 'purchased',
  description: 'Accesorios para el hogar',
  carrier: 'Transporte de prueba',
  tracking_number: 'LOCAL-5050',
  created_at: now,
  updated_at: now,
  fulfillments: [{ count: 2 }],
};
const cargoRows = Array.from({ length: 4 }, (_, i) => ({
  id: '20000000-0000-4000-8000-00000000000' + (i + 1),
  order_id: i % 2 ? second : id,
  store_id: id,
  flow: 'import_order',
  seq: i < 2 ? 1 : 2,
  status: i < 2 ? 'purchased' : 'confirmed',
  cargo_batch_id: i < 2 ? id : null,
  created_at: now,
  eta_max_date: i % 2 ? null : '2034-01-24',
  orders:
    i % 2
      ? {
          id: second,
          number: upcomingOrder.number,
          status: 'placed',
          payment_status: 'unpaid',
          paid_usd: 0,
          total_usd: 25,
          payment_obligations: [{ seq: 1, status: 'pending' }],
        }
      : {
          id,
          number: 'P-10038',
          status: 'in_progress',
          payment_status: 'partially_paid',
          paid_usd: 20,
          total_usd: 69.9,
          payment_obligations: [{ seq: 1, status: 'paid' }],
        },
}));
const delivery = {
  id,
  order_id: id,
  order_number: 'P-10038',
  order_status: 'in_progress',
  seq: 1,
  store_id: id,
  flow: 'seller_shipping',
  status: 'received',
  shipping_method_name: 'Envío a domicilio',
  shipping_kind: 'home_delivery',
  shipping_usd: 0,
  tracking_number: null,
  carrier_name: null,
  cargo_batch_id: null,
  delivered_at: null,
  placed_at: now,
  created_at: now,
  eta_min_date: '2026-12-28',
  eta_max_date: '2026-12-30',
  ship_to: {
    recipient: 'Ana de prueba',
    city: 'Valencia',
    line1: 'Avenida de ejemplo, casa 9',
    region_name: 'Carabobo',
  },
  payment_level: 'none',
  items: lines,
  fulfillment_events: [
    { id: 1, step_code: 'received', note: null, source: 'system', visible_to_buyer: true, created_at: now },
  ],
};
const paidDelivery = {
  ...delivery,
  id: second,
  order_id: second,
  order_number: 'P-10044',
  payment_level: 'full',
  items: [
    {
      ...lines[1],
      fulfillment_id: second,
      order_id: second,
      title: 'Cable de carga USB-C de dos metros',
      variant_title: 'Gris',
    },
  ],
};
const doneDelivery = {
  ...delivery,
  id: '10000000-0000-4000-8000-000000000003',
  order_number: 'P-11059',
  order_status: 'cancelled',
  status: 'cancelled',
  items: [{ ...lines[0], refunded_qty: 3 }],
  ship_to: { anonymized: true, city: 'Valencia' },
  tracking_number: 'VERIFICACION-MUY-LARGA-123456789012345678901234567890',
};
const store = {
  id,
  name: 'Tienda de prueba',
  slug: 'tienda-local',
  kind: 'seller',
  status: 'active',
  contact_email: 'tienda@example.com',
  is_demo: true,
  rating_avg: 3.67,
  rating_count: 3,
  policies: {},
  created_at: now,
  updated_at: now,
  accent: 'jade',
  store_members: [],
  products: [{ count: 1 }],
};
const category = {
  id,
  risk_level: 'low',
  requires_review: false,
  name: 'Audio',
  slug: 'audio',
  active: true,
  sort: 1,
  icon: 'headphones',
  tone: 'lilac',
  parent_id: null,
  created_at: now,
};
const sampleCategories = [
  category,
  {
    ...category,
    id: '10000000-0000-4000-8000-000000000071',
    name: 'Audífonos',
    slug: 'audifonos',
    icon: 'headphones',
    tone: 'mist',
    parent_id: id,
  },
  {
    ...category,
    id: '10000000-0000-4000-8000-000000000072',
    name: 'Odontología',
    slug: 'odontologia',
    icon: 'toothbrush',
    tone: 'sage',
    risk_level: 'restricted',
    sort: 2,
  },
  {
    ...category,
    id: '10000000-0000-4000-8000-000000000073',
    name: 'Accesorios',
    slug: 'accesorios',
    icon: 'shirt',
    tone: 'sand',
    sort: 3,
    active: false,
  },
];
const product = {
  id,
  slug: 'producto-de-prueba',
  title: 'Audífonos inalámbricos con cancelación de ruido',
  origin: 'local',
  availability: 'available',
  base_price_usd: 29.9,
  compare_at_usd: null,
  is_demo: true,
  moderation_status: 'pending',
  description: 'Artículo de prueba para la revisión local.',
  updated_at: now,
  created_at: now,
  highlights: [],
  moderation_events: [],
  weight_kg: 1,
  max_per_order: 10,
  option_names: [],
  store_id: id,
  category_id: id,
  product_images: [],
  product_variants: [
    {
      id,
      sku: 'AUDIO-TEST',
      title: 'Negro',
      stock: 5,
      active: true,
      price_usd: '29.90',
      updated_at: now,
      sort: 0,
      options: { Color: 'Negro' },
    },
  ],
};
const rate = { available: true, rate: 10, source: 'manual', observed_at: now, is_manual: true };
const summary = {
  rate,
  payments_pending: 3,
  products_pending: 1,
  claims_open: 0,
  claims_escalated: 0,
  overdue_installments: 1,
  stores_pending: 0,
  deletion_requests: 0,
  orders_today: 5,
  orders_open: 7,
  gmv_30d_usd: 1240,
  collected_30d_usd: 950,
  platform_revenue_usd: 55,
  seller_payable_usd: 295,
  refunds_due_usd: 0,
};
const seller = {
  balance: { available_usd: 220.3, pending_usd: 10, scheduled_usd: 20.2, paid_out_usd: 79.99, commissions_usd: 5.4 },
  to_prepare: 3,
  in_transit: 1,
  sales_30d_usd: 870,
  units_30d: 12,
  products: { published: 4, pending: 1 },
  low_stock: 0,
  claims_open: 0,
};
const sampleReviews = [5, 2, 4, 3].map((rating, i) => ({
  id: '10000000-0000-4000-8000-00000000009' + i,
  order_item_id: id,
  product_id: id,
  store_id: id,
  user_id: id,
  rating,
  body: [
    'Buena calidad. Llegó bien protegido.',
    'El color se ve distinto al de la foto.',
    'El tamaño está perfecto.',
    'Consulta retirada de prueba.',
  ][i],
  status: i === 3 ? 'hidden' : 'published',
  hidden_reason: i === 3 ? 'Incluye datos personales' : null,
  reply_body:
    i === 1 ? 'Gracias por avisarnos. Estamos revisando las fotos.' : i === 2 ? 'Gracias por el comentario.' : null,
  reply_at: i === 1 || i === 2 ? now : null,
  reply_status: i === 2 ? 'hidden' : 'published',
  reply_hidden_reason: i === 2 ? 'Motivo privado de prueba' : null,
  created_at: now,
  products: { title: 'Organizador de escritorio con bandeja y compartimientos', slug: 'organizador-de-muestra' },
  stores: { name: 'Tienda de prueba' },
  order_items: { variant_title: i === 1 ? 'Gris claro' : 'Única' },
}));

const rpc = {
  ugc_status: {
    version: 'local',
    enabled: true,
    accepted: true,
    blocks: [],
    policy: { title: 'Reglas de prueba', paragraphs: [] },
  },
  claim_ugc_reports: { items: [], total: 0 },
  ugc_reports: [],
  catalog_metadata: [
    {
      product_id: id,
      updated_at: now,
      condition: null,
      colors: [],
      general_images: [],
      variants: [
        { ...product.product_variants[0], variant_id: id, media_classified: false, price_usd: 29.9, images: [] },
      ],
    },
  ],
  seller_product_editor_reviewed: {
    product,
    revision: 'v1-local',
    pricing: { product_id: id, weight_kg: 1, costs: null, rule: {}, snapshot: null, variants: [] },
  },
  recommendation_metrics: { from: now, ranking: {}, events: 0, demo_events: 0, slots: [], top_clicked: [] },
  seller_balance: seller.balance,
  seller_sales: ['delivered', 'in_transit', 'cancelled', 'delivered'].map((step, i) => ({
    id: '10000000-0000-4000-8000-00000000007' + i,
    order_number: 'V-100' + i,
    placed_at: now,
    order_status: i === 2 ? 'cancelled' : 'in_progress',
    payment_status: i === 2 ? 'refunded' : i === 1 ? 'partially_paid' : 'paid',
    fulfillment_status: step,
    flow: 'seller_shipping',
    title: [
      'Maceta pintada a mano',
      'Audífonos de prueba de edición limitada',
      'Pedido cancelado de prueba',
      'Producto devuelto',
    ][i],
    variant_title: i === 1 ? 'Blanco' : 'Única',
    quantity: 2,
    refunded_qty: i === 3 ? 1 : 0,
    unit_price_usd: 25,
    line_total_usd: 50,
    refunded_usd: i === 3 ? 25 : 0,
    commission_pct: 10,
    commission_usd: 5,
    net_usd: i === 3 ? 20 : 45,
  })),
  admin_users: [],
  rate_status: rate,
  seller_orders_ready: true,
  account_closure_capabilities: false,
  admin_dashboard: summary,
  seller_dashboard: seller,
  push_health: { devices: 1, sent_24h: 0, confirmed_24h: 0, failed_24h: 0, stuck: 0 },
};
export function fixture() {
  return createServer(async (req, res) => {
    if (req.url === '/health' && req.method === 'GET') return res.writeHead(200).end('local panel');
    const origin = req.headers.origin;
    if (!origin || !/^http:\/\/127\.0\.0\.1:(?:31[0-9]{2}|3226|8089)$/.test(origin)) return res.writeHead(403).end();
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS, POST, PATCH');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] ?? 'content-type');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Range');
    res.setHeader('Cache-Control', 'no-store');
    const reply = (data, status = 200) => {
      if (Array.isArray(data)) res.setHeader('Content-Range', '*/' + data.length);
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
    };
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    const url = new URL(req.url, 'http://127.0.0.1');
    const path = url.pathname;
    if (path === '/auth/v1/token' && req.method === 'POST') {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4096) return reply({}, 413);
      }
      let data;
      try {
        data = JSON.parse(body);
      } catch {
        return reply({}, 400);
      }
      const name = /^(admin|vendedor|tiendas|seller|both|buyer|multi)@example\.com$/.exec(data.email)?.[1];
      const role = name === 'vendedor' || name === 'tiendas' ? 'seller' : name;
      if (!role || !['LocalFixture-26', 'Demo-1234'].includes(data.password))
        return reply({ message: 'Invalid login credentials' }, 400);
      return reply({
        user: { id, email: data.email, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: now },
        access_token: 'local-test-' + role,
        refresh_token: 'local-only',
        token_type: 'bearer',
        expires_in: 7200,
      });
    }
    if (path === '/auth/v1/logout') return reply({});
    const role = /^Bearer local-test-(admin|seller|both|buyer|multi)$/.exec(req.headers.authorization ?? '')?.[1];
    if (!role) return reply({}, 401);
    if (path.startsWith('/rest/v1/rpc/')) {
      const method = path.slice('/rest/v1/rpc/'.length);
      if (['seller_fulfillments', 'seller_fulfillment_detail'].includes(method) && req.method === 'POST') {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 2048) return reply({}, 413);
        }
        let args;
        try {
          args = JSON.parse(body);
        } catch {
          return reply({}, 400);
        }
        const available = args.p_store_id === id ? [delivery, paidDelivery, doneDelivery] : [];
        if (method === 'seller_fulfillment_detail')
          return reply(available.find((row) => row.id === args.p_fulfillment_id) ?? null);
        return reply(available.filter((row) => (args.p_scope === 'done') === (row.status === 'cancelled')));
      }
      if (method === 'ugc_staff_reviews_page') {
        let text = '';
        for await (const chunk of req) {
          text += chunk;
          if (text.length > 2048) return reply({}, 413);
        }
        let args;
        try {
          args = JSON.parse(text);
        } catch {
          return reply({}, 400);
        }
        const rows = sampleReviews.filter(
          (row) =>
            (!args.p_store_id || row.store_id === args.p_store_id) &&
            (!args.p_status || row.status === args.p_status) &&
            (!args.p_max_rating || row.rating <= args.p_max_rating) &&
            (!args.p_review_id || row.id === args.p_review_id) &&
            (!args.p_pending || row.reply_body === null),
        );
        return reply({ items: rows.slice(args.p_offset, args.p_offset + args.p_limit), total: rows.length });
      }
      if (method === 'claim_ugc_status')
        return reply({
          enabled: true,
          actor_role: role === 'admin' || role === 'both' ? 'admin' : 'seller',
          blocked: false,
          own_block: false,
        });
      if (method === 'rate_status' && req.method === 'POST') {
        let text = '';
        for await (const chunk of req) {
          text += chunk;
          if (text.length > 1024) return reply({}, 413);
        }
        let pair;
        try {
          pair = JSON.parse(text).p_pair ?? 'USD/VES';
        } catch {
          return reply({}, 400);
        }
        const item = {
          'USD/VES': { ...rate, pair },
          'USDT/VES': { ...rate, pair, rate: 10.15, source: 'binance_p2p', is_manual: false },
          'USD/USDT': { ...rate, pair, rate: 1.0001, source: 'kraken_usdt', is_manual: false },
        }[pair];
        return reply(item ?? { available: false });
      }
      return Object.hasOwn(rpc, method) ? reply(rpc[method]) : reply({ message: 'Solo lectura local' }, 403);
    }
    if (!path.startsWith('/rest/v1/') || !['GET', 'HEAD'].includes(req.method)) return reply({}, 405);
    const table = path.slice('/rest/v1/'.length);
    const accessible =
      role === 'multi'
        ? [
            store,
            { ...store, id: '10000000-0000-4000-8000-000000000002', name: 'Tienda del centro', slug: 'centro-local' },
          ]
        : [store];
    const rows = {
      collections: [
        {
          id,
          slug: 'sonido-en-casa',
          title: 'Sonido en casa',
          subtitle: 'Ideas para escuchar música',
          tone: 'lilac',
          sort: 1,
          active: true,
          starts_at: '2026-09-10T15:45:31.008Z',
          ends_at: null,
          collection_products: [{ count: 2 }],
        },
        {
          id: second,
          slug: 'regalos-de-temporada',
          title: 'Regalos de temporada',
          subtitle: null,
          tone: 'mist',
          sort: 3,
          active: false,
          starts_at: null,
          ends_at: null,
          collection_products: [{ count: 0 }],
        },
      ],
      collection_products: [
        { collection_id: id, product_id: id, sort: 0 },
        { collection_id: id, product_id: second, sort: 4 },
      ],
      product_cards: [
        {
          id,
          store_name: store.name,
          title: product.title,
          image_path: null,
          price_usd: 29.9,
          store_status: 'active',
          moderation_status: 'published',
          popularity: 15,
        },
        {
          id: second,
          store_name: store.name,
          title: 'Altavoz estéreo portátil de prueba',
          image_path: null,
          price_usd: 20,
          store_status: 'active',
          moderation_status: 'pending',
          popularity: 9,
        },
        {
          id: '10000000-0000-4000-8000-000000000079',
          store_name: store.name,
          title: 'Altavoz mini recargable',
          image_path: null,
          price_usd: 18,
          store_status: 'active',
          moderation_status: 'published',
          popularity: 7,
        },
      ],
      url_imports: [
        {
          id,
          url: 'https://example.com/catalogo/audifonos-de-prueba',
          provider: 'generic',
          status: 'extracted',
          extracted: {
            title: 'Audífonos inalámbricos de prueba',
            currency: 'USD',
            price: 15.5,
            description: 'Datos del fabricante de muestra.',
            brand: 'Ejemplo',
            sku: null,
            variants: [
              { title: 'Negro', price: null, sku: 'AUD-01' },
              { title: 'Azul', price: null, sku: 'AUD-02' },
            ],
            images: [],
          },
          message: null,
          product_id: null,
          created_at: now,
        },
        {
          id: '10000000-0000-4000-8000-000000000021',
          url: 'https://example.com/accesorios/iluminacion',
          provider: 'generic',
          status: 'manual_required',
          extracted: null,
          message: 'Completa los datos de esta ficha.',
          product_id: null,
          created_at: now,
        },
        {
          id: '10000000-0000-4000-8000-000000000022',
          url: 'https://example.com/catalogo/ejemplo',
          provider: 'generic',
          status: 'published',
          extracted: null,
          message: null,
          product_id: id,
          created_at: now,
        },
      ],
      audit_log: [
        {
          id: 704,
          actor_id: id,
          actor_role: 'admin',
          action: 'update',
          entity: 'payment_methods',
          entity_id: 'prueba',
          created_at: now,
          data: {
            enabled: { from: false, to: true },
            instructions: {
              from: { Titular: 'Referencia privada de ejemplo' },
              to: { Titular: 'Cambio oculto del ejemplo' },
            },
            fee_pct: { from: 0, to: 1.25 },
          },
        },
        {
          id: 703,
          actor_id: id,
          actor_role: 'admin',
          action: 'moderate',
          entity: 'product',
          entity_id: id,
          created_at: now,
          data: { status: 'published', note: 'Texto de moderación local' },
        },
        {
          id: 702,
          actor_id: null,
          actor_role: null,
          action: 'batch_step',
          entity: 'cargo_batch',
          entity_id: id,
          created_at: now,
          data: { step: 'dispatched', updated: 12, skipped: 3 },
        },
        {
          id: 701,
          actor_id: null,
          actor_role: 'buyer',
          action: 'place',
          entity: 'order',
          entity_id: id,
          created_at: now,
          data: { total: 50, plan: 'full' },
        },
      ],
      user_roles: ['admin', 'both'].includes(role) ? [{ role: 'admin', user_id: id }] : [],
      store_members: ['seller', 'both', 'multi'].includes(role)
        ? accessible.map((s) => ({ user_id: id, store_id: s.id, stores: s, role: 'owner' }))
        : [],
      regions: [
        { code: 'A', name: 'Distrito Capital', country_code: 'VE', sort: 0 },
        { code: 'G', name: 'Carabobo', country_code: 'VE', sort: 1 },
      ],
      carriers: [
        {
          id,
          name: 'Mensajería de prueba',
          code: 'prueba',
          tracking_url_template: 'https://example.com/guia/{tracking}',
          active: true,
          is_demo: false,
        },
      ],
      shipping_methods: [
        {
          id,
          code: 'domicilio',
          name: 'Entrega a domicilio',
          kind: 'home_delivery',
          carrier_id: id,
          description: 'En la dirección elegida',
          active: true,
          sort: 1,
        },
      ],
      shipping_zones: [{ id, code: 'centro', name: 'Zona central', region_codes: ['A', 'G'] }],
      shipping_rates: [
        {
          id,
          method_id: id,
          zone_id: id,
          store_id: id,
          flows: ['seller_shipping'],
          base_usd: 3.5,
          per_kg_usd: 1.1,
          free_over_usd: 50,
          min_days: 2,
          max_days: 5,
          max_weight_kg: null,
          active: true,
          is_demo: false,
        },
      ],
      pickup_points: [
        {
          id,
          carrier_id: id,
          region_code: 'G',
          city: 'Valencia',
          name: 'Punto de prueba',
          address: 'Avenida de muestra',
          active: true,
          is_demo: false,
        },
      ],
      lead_time_rules: [
        {
          id,
          availability: 'on_order',
          origin: null,
          store_id: id,
          category_id: null,
          min_days: 2,
          max_days: 3,
          label: 'Preparación local',
          active: true,
        },
      ],
      installment_plans: [
        {
          code: 'full',
          name: 'Pago completo',
          description: null,
          down_payment_pct: 100,
          installments: 0,
          interval_days: 30,
          surcharge_pct: 0,
          min_order_usd: 0,
          allowed_flows: ['local_stock', 'import_order', 'seller_shipping'],
          active: true,
          sort: 1,
        },
      ],
      commission_rules: [
        { id, store_id: id, category_id: null, rate_pct: 4.75, active: true, note: 'Acuerdo del catálogo local' },
      ],
      payment_methods: [
        {
          code: 'local',
          name: 'Pago de ejemplo',
          rail: 'manual',
          currency: 'VES',
          kind: 'manual',
          integration_status: 'live',
          enabled: true,
          fee_pct: 0,
          fee_fixed_usd: 0,
          price_basis: 'bcv',
          basis_adjust_pct: 0,
          min_usd: 1.5,
          max_usd: 1400,
          quote_ttl_minutes: 125,
          requires_reference: true,
          requires_proof: true,
          reference_pattern: null,
          instructions: { Titular: 'Tienda de prueba', Banco: 'Ejemplo local' },
          description: 'Pago manual de prueba',
          sort: 0,
        },
        {
          code: 'provider',
          name: 'Pasarela de prueba',
          rail: 'test',
          currency: 'USD',
          kind: 'automated',
          integration_status: 'pending_credentials',
          enabled: false,
          fee_pct: 1.5,
          fee_fixed_usd: 0.3,
          price_basis: 'divisas',
          basis_adjust_pct: 0,
          min_usd: 1,
          max_usd: null,
          quote_ttl_minutes: 30,
          requires_reference: false,
          requires_proof: false,
          reference_pattern: null,
          instructions: {},
          description: null,
          sort: 2,
        },
      ],
      app_settings: [
        { key: 'orders.number_prefix', value: 'P', updated_at: now },
        { key: 'orders.unpaid_expiry_hours', value: 24, updated_at: now },
        { key: 'payments.provider_expiry_minutes', value: 60, updated_at: now },
        { key: 'payments.reminder_days_before', value: 1, updated_at: now },
        { key: 'claims.seller_response_hours', value: 48, updated_at: now },
        { key: 'privacy.event_retention_days', value: 45, updated_at: now },
        {
          key: 'support',
          value: { email: 'support@example.com', hours: 'Lunes a viernes de 9 a 18', existing: 'local' },
          updated_at: now,
        },
        {
          key: 'pricing.import',
          value: { markup_pct: 30, per_kg_usd: 10, fixed_usd: 2, round_to: 0.99, configured: false },
          updated_at: now,
        },
        {
          key: 'pricing.gap',
          value: { divisas_prices: true, refresh_hours: 24, valid_hours: 48, max_gap_pct: 35 },
          updated_at: now,
        },
        { key: 'commission.default_pct', value: 0, updated_at: now },
        { key: 'ranking', value: {}, updated_at: now },
      ],
      rate_policies: ['USD/VES', 'USDT/VES', 'USD/USDT'].map((pair, i) => ({
        pair,
        primary_source: ['bcv_official', 'binance_p2p', 'kraken_usdt'][i],
        fallback_sources: i ? [] : ['dolarapi_oficial'],
        margin_pct: 0,
        max_age_minutes: 120,
        rounding_decimals: i === 2 ? 4 : 2,
        manual_rate: i ? null : 10,
        manual_valid_until: i ? null : new Date(Date.now() + 2700_000).toISOString(),
        manual_note: i ? null : 'Ejemplo local',
        enabled: true,
        updated_at: now,
      })),
      exchange_rate_sources: [
        ['bcv_official', 'BCV', 'USD/VES', 'official'],
        ['dolarapi_oficial', 'Dólar de prueba', 'USD/VES', 'official'],
        ['local', 'Respaldo local', 'USD/VES', 'official'],
        ['binance_p2p', 'P2P de prueba', 'USDT/VES', 'market_reference'],
        ['kraken_usdt', 'Kraken de prueba', 'USD/USDT', 'market_reference'],
        ['manual', 'Manual', '*', 'manual'],
      ].map(([code, name, pair, kind]) => ({ code, name, pair, kind, adapter: code, enabled: true, notes: null })),
      exchange_rates: [{ id: 1, source_code: 'manual', rate: 10, observed_at: now, pair: 'USD/VES' }],
      pricing_snapshots: [
        {
          id: 101,
          bcv_rate: 10,
          usdt_ves_rate: 10.15,
          usd_usdt_rate: 1,
          bcv_source: 'bcv_official',
          usdt_source: 'binance_p2p',
          ...activeSnapshotTime(),
          gap_pct: 1.5,
        },
      ],
      payments: samplePayments,
      fulfillment_steps: [...deliverySteps, ...cargoSteps],
      cargo_batches: [
        cargoBatch,
        {
          ...cargoBatch,
          id: second,
          code: 'MAR-25',
          description: 'Lote en preparación',
          tracking_number: null,
          fulfillments: [{ count: 0 }],
        },
      ],
      fulfillments: cargoRows,
      order_items: lines,
      payment_obligations: [obligation, upcoming],
      ledger_entries: [
        {
          id: 4,
          order_id: id,
          account: 'cash_clearing',
          amount_usd: 20,
          event: 'payment_confirmed',
          memo: 'Pago móvil',
          created_at: now,
        },
        {
          id: 3,
          order_id: id,
          account: 'buyer_receivable',
          amount_usd: -20,
          event: 'payment_confirmed',
          memo: 'Pago móvil',
          created_at: now,
        },
        {
          id: 2,
          order_id: id,
          account: 'buyer_receivable',
          amount_usd: -20,
          event: 'refund',
          memo: 'Un producto dañado',
          created_at: now,
        },
        {
          id: 1,
          order_id: id,
          account: 'deferred_revenue',
          amount_usd: 20,
          event: 'refund',
          memo: 'Un producto dañado',
          created_at: now,
        },
      ],
      payouts: ['draft', 'paid', 'cancelled'].map((status, i) => ({
        id: '10000000-0000-4000-8000-00000000006' + i,
        store_id: id,
        amount_usd: i === 1 ? 79.99 : 20.2,
        status,
        method: i === 1 ? 'pago_movil' : null,
        reference: i === 1 ? 'REF-LQ-1000000000000000000123' : null,
        notes: i === 0 ? 'Corte semanal' : null,
        created_at: now,
        paid_at: i === 1 ? now : null,
      })),
      claims: ['escalated', 'open', 'seller_responded', 'resolved', 'rejected'].map((status, i) => ({
        id: '10000000-0000-4000-8000-00000000008' + i,
        number: 'R-920' + i,
        order_id: id,
        fulfillment_id: id,
        store_id: id,
        buyer_id: id,
        orders: { number: 'P-10038' },
        reason: ['damaged', 'missing_parts', 'not_received', 'wrong_item', 'other'][i],
        description: 'El empaque llegó en buen estado, pero falta la tapa del frasco. ¿Me ayudan a resolverlo?',
        status,
        resolution: i >= 3 ? 'Se revisaron las fotos y el estado de la entrega.' : null,
        created_at: new Date(Date.now() - (54 - i * 4) * 3600000).toISOString(),
        updated_at: now,
      })),
      claim_messages: [
        ...[0, 1, 2, 3, 4].map((i) => ({
          id: 31 + i,
          claim_id: '10000000-0000-4000-8000-00000000008' + i,
          author_id: id,
          author_role: 'buyer',
          body: 'El empaque llegó en buen estado, pero falta la tapa del frasco. ¿Me ayudan a resolverlo?',
          created_at: new Date(Date.now() - (54 - i * 4) * 3600_000).toISOString(),
          audience: 'participants',
          hidden: false,
          content_version: 1,
        })),
        {
          id: 41,
          claim_id: '10000000-0000-4000-8000-000000000080',
          author_id: id,
          author_role: 'buyer',
          body: 'Puedo enviar una foto del empaque si la necesitan.',
          created_at: now,
          audience: 'participants',
          hidden: false,
          content_version: 1,
        },
        {
          id: 42,
          claim_id: '10000000-0000-4000-8000-000000000080',
          author_id: id,
          author_role: 'seller',
          body: 'Estamos revisando la entrega con el almacén.',
          created_at: now,
          audience: 'participants',
          hidden: false,
          content_version: 1,
        },
      ],
      profiles: [{ id, full_name: 'Prueba local' }],
      orders: [
        {
          id,
          order_items: lines,
          updated_at: now,
          fulfillments: [delivery],
          payment_obligations: [obligation],
          payments: [samplePayments[3]],
          refunds: [
            { id, amount_usd: '20', quantity: 1, reason: 'Un producto dañado', restock: false, created_at: now },
          ],
          number: 'P-10038',
          buyer_id: id,
          placed_at: now,
          status: 'in_progress',
          payment_status: 'partially_paid',
          items_usd: '89.90',
          shipping_usd: '0',
          financing_usd: '0',
          total_usd: '69.90',
          paid_usd: '20.00',
          refunded_usd: '20.00',
          plan_code: 'full',
          ship_to: { city: 'Valencia' },
          is_demo: true,
        },
        upcomingOrder,
      ],
      stores: accessible,
      categories: sampleCategories,
      products: [product],
      product_variants: [
        { ...product.product_variants[0], price_usd: '29.90', stock: 2, product_id: id, products: product },
      ],
    };
    let out = Object.hasOwn(rows, table) ? rows[table] : [];
    for (const [field, value] of url.searchParams) {
      if (value.startsWith('eq.'))
        out = out.filter(
          (row) => String(field.split('.').reduce((data, name) => data?.[name], row)) === value.slice(3),
        );
      if ((table === 'fulfillments' || table === 'product_cards') && field === 'id' && value.startsWith('in.('))
        out = out.filter((r) => value.slice(4, -1).split(',').includes(r.id));
      if (table === 'fulfillments' && field === 'cargo_batch_id' && value === 'is.null')
        out = out.filter((r) => r.cargo_batch_id === null);
      if ((table === 'fulfillments' || table === 'cargo_batches') && value.startsWith('not.in.('))
        out = out.filter((r) => !value.slice(8, -1).split(',').includes(r[field]));
      if (field === 'status' && value.startsWith('in.('))
        out = out.filter((row) => value.slice(4, -1).split(',').includes(row.status));
      if (field === 'due_date' && value.startsWith('lt.')) out = out.filter((row) => row.due_date < value.slice(3));
      if (field === 'due_date' && value.startsWith('gte.')) out = out.filter((row) => row.due_date >= value.slice(4));
      if (value.startsWith('ilike.'))
        out = out.filter((row) =>
          String(field.split('.').reduce((data, name) => data?.[name], row))
            .toLowerCase()
            .includes(value.slice(6).replaceAll('%', '').toLowerCase()),
        );
    }
    if (table === 'collections' && url.searchParams.get('select')?.includes('collection_products(product_id')) {
      out = out.map((c) => ({
        ...c,
        collection_products: rows.collection_products.filter((p) => p.collection_id === c.id),
      }));
    } else if (table === 'collections' || table === 'collection_products' || table === 'product_cards') {
      const fieldNames = url.searchParams
        .get('select')
        ?.split(',')
        .map((s) => s.trim().replace(/\(.*/, ''));
      if (fieldNames && !fieldNames.includes('*'))
        out = out.map((row) => Object.fromEntries(fieldNames.map((k) => [k, row[k]])));
    }
    if (table === 'audit_log') {
      for (const [field, value] of url.searchParams) {
        if (field === 'entity' && value.startsWith('in.('))
          out = out.filter((r) => value.slice(4, -1).split(',').includes(r.entity));
        if (field === 'created_at' && value.startsWith('gte.'))
          out = out.filter((r) => new Date(r.created_at) >= new Date(value.slice(4)));
        if (field === 'created_at' && value.startsWith('lt.'))
          out = out.filter((r) => new Date(r.created_at) < new Date(value.slice(3)));
        if (field === 'id' && value.startsWith('lt.')) out = out.filter((r) => r.id < Number(value.slice(3)));
      }
      const select = url.searchParams.get('select') ?? '*';
      if (select !== '*') out = out.map((row) => Object.fromEntries(select.split(',').map((key) => [key, row[key]])));
    }
    if (req.headers.accept?.includes('vnd.pgrst.object'))
      return out.length
        ? reply(out[0])
        : reply({ code: 'PGRST116', message: 'No rows', details: 'The result contains 0 rows' }, 406);
    if (table === 'claims' || table === 'claim_messages') {
      const from = Number(url.searchParams.get('offset') ?? 0);
      const size = Number(url.searchParams.get('limit') ?? out.length);
      return reply(out.slice(from, from + size));
    }
    return reply(out);
  });
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) fixture().listen(54831, '127.0.0.1');
