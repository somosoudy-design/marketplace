import type { Page } from '@playwright/test';
import { claimKey as id } from './buyer-claim-fixture';
const rest = 'http://127.0.0.1:54832/rest/v1/';
type Opinion = {
  id: string;
  user_id: string;
  order_item_id: string;
  rating: number;
  body: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};
export async function simulateRatings(page: Page) {
  const owner = id(990),
    product = id(1),
    order = id(802),
    item = id(778),
    delivery = id(786);
  const when = new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString();
  const original: Opinion = {
    id: id(8016),
    user_id: owner,
    order_item_id: item,
    rating: 2,
    body: 'Una opinión inicial.',
    status: 'published',
    created_at: when,
    updated_at: when,
  };
  const state = {
    version: 'op-1',
    accepted: false,
    fail: '',
    review: undefined as Opinion | undefined,
    total: 1,
    delivery: 'delivered',
    owner,
    attempts: 0,
    itemReads: 0,
    failRead: false,
  };
  const calls: { method: string; payload: Record<string, unknown> }[] = [];
  const heads = (count: number) => ({
    'Content-Range': '*/' + count,
    'Access-Control-Expose-Headers': 'Content-Range',
  });
  await page.route(rest + 'order_items?**', (r) => {
    const q = new URL(r.request().url()).searchParams;
    state.itemReads++;
    if (state.failRead) return r.abort();
    if (q.get('orders.buyer_id') !== 'eq.' + owner || q.get('fulfillments.status') !== 'eq.delivered')
      return r.fulfill({ status: 403, json: {} });
    const items = Array.from({ length: state.total }, (_, i) => ({
      id: i ? id(2100 + i) : item,
      product_id: product,
      order_id: i ? id(3100 + i) : order,
      variant_id: id(110),
      title: 'Audífonos inalámbricos con cancelación de ruido',
      variant_title: i ? 'Azul' : 'Verde',
      store_id: id(950),
      fulfillment_id: i ? id(4100 + i) : delivery,
      quantity: 1,
      orders: {
        buyer_id: state.owner,
        number: 'PR-' + String(802 + i),
        placed_at: new Date(Date.parse(when) + i * 10000).toISOString(),
      },
      fulfillments: { status: state.delivery },
    }));
    const offset = Number(q.get('offset') || 0);
    const rows = items.filter(
      (e) =>
        state.delivery === 'delivered' &&
        (!q.has('id') || q.get('id') === 'eq.' + e.id) &&
        (!q.has('order_id') || q.get('order_id') === 'eq.' + e.order_id),
    );
    return r.fulfill({ json: rows.slice(offset, offset + Number(q.get('limit') || 50)), headers: heads(rows.length) });
  });
  await page.route(rest + 'reviews?**', (r) => {
    const q = new URL(r.request().url()).searchParams;
    if (q.get('user_id') !== 'eq.' + owner) return r.fulfill({ status: 403, json: {} });
    const entries = state.review && q.get('order_item_id')?.includes(state.review.order_item_id) ? [state.review] : [];
    return r.fulfill({ json: entries, headers: heads(entries.length) });
  });
  await page.route(rest + 'rpc/*', (r) => {
    const method = new URL(r.request().url()).pathname.split('/').pop()!;
    if (method === 'ugc_status')
      return r.fulfill({
        json: {
          version: state.version,
          enabled: true,
          accepted: state.accepted,
          blocks: [],
          policy: { title: 'Normas de la comunidad', paragraphs: ['Evita publicar datos personales.'] },
        },
      });
    if (!['ugc_accept_policy', 'submit_review'].includes(method)) return r.fallback();
    const payload = r.request().postDataJSON();
    calls.push({ method, payload });
    if (method === 'ugc_accept_policy') {
      state.accepted = payload.p_version === state.version;
      return r.fulfill({ json: { version: state.version, accepted_at: when } });
    }
    if (!state.accepted) return r.abort();
    state.attempts++;
    if (state.fail !== 'before')
      state.review = {
        ...(state.review ?? original),
        order_item_id: payload.p_order_item_id,
        rating: payload.p_rating,
        body: payload.p_body,
        updated_at: new Date().toISOString(),
      };
    return state.fail ? r.abort() : r.fulfill({ json: state.review });
  });
  return { state, original, calls, owner, product, order, item, delivery };
}
