import type { Page } from '@playwright/test';
import { claimKey as id } from './buyer-claim-fixture';

export async function opinionFixture(page: Page) {
  const date = '2026-12-20T15:00:00Z';
  const path = 'http://127.0.0.1:54832/rest/v1/rpc/';
  const other = {
    id: id(3790),
    rating: 4,
    mine: false,
    author: 'Daniela P.',
    body: 'Me gustó el sonido y el pedido llegó en buenas condiciones.',
    created_at: date,
    reply_body: 'Gracias por compartir tu experiencia.',
    reply_at: date,
    variant_title: 'Verde',
  };
  const mine = {
    ...other,
    id: id(3791),
    rating: 5,
    mine: true,
    author: 'Cliente local',
    body: 'Mi comentario de prueba.',
    reply_body: null,
  };
  const state = { enabled: true, miss: false, fail: false, lost: false, changed: false, hideMine: false, slow: 0 };
  const blocks = new Map<string, { id: string; kind: 'store' | 'user'; label: string; created_at: string }>();
  const calls: { method: string; payload: Record<string, unknown> }[] = [];
  const status = () => ({
    version: 'opiniones-1',
    enabled: state.enabled,
    blocks: [...blocks.values()],
    accepted: false,
    policy: { title: 'Normas', paragraphs: ['Protege tus datos.'] },
  });
  const isBlocked = (kind: string) => [...blocks.values()].some((b) => b.kind === kind);
  const reviews = () => [
    ...(isBlocked('user') ? [] : [{ ...other, reply_body: isBlocked('store') ? null : other.reply_body }]),
    ...(state.hideMine ? [] : [mine]),
  ];
  await page.route(path + '*', async (r) => {
    const request = r.request(),
      method = new URL(request.url()).pathname.split('/').at(-1)!;
    if (method === 'product_reviews')
      return r.fulfill({
        json: {
          summary: { count: state.hideMine ? 1 : 2, avg: state.hideMine ? 4 : 4.5, distribution: { '5': 1, '4': 1 } },
          items: reviews(),
        },
      });
    if (method === 'ugc_status') {
      if (state.fail) return r.abort();
      return r.fulfill({ json: status() });
    }
    if (!['ugc_report', 'ugc_block', 'ugc_unblock'].includes(method)) return r.fallback();
    const payload = request.postDataJSON();
    calls.push({ method, payload });
    if (!state.enabled)
      return r.fulfill({ status: 400, json: { code: 'P0001', hint: 'ugc_not_enabled', message: 'NOT AVAILABLE' } });
    if (state.slow) await new Promise((resolve) => setTimeout(resolve, state.slow));
    if (method === 'ugc_report') {
      if (state.miss) {
        state.miss = false;
        return r.abort();
      }
      return r.fulfill({ json: { id: id(9842), status: 'open' } });
    }
    if (method === 'ugc_block') {
      const store = payload.p_target === 'store_author',
        key = id(store ? 3261 : 3260),
        kind = store ? 'store' : 'user';
      blocks.set(key, { id: key, kind, label: store ? 'Tienda de prueba' : other.author, created_at: date });
      if (state.lost) {
        state.lost = false;
        return r.abort();
      }
      return r.fulfill({ json: { id: key, kind, blocked: true } });
    }
    blocks.delete(payload.p_block_id);
    return r.fulfill({ json: { id: payload.p_block_id, blocked: false } });
  });
  return { state, calls, blocks, other, mine, reviewList: reviews };
}
