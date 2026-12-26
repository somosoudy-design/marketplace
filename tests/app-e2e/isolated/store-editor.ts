import { expect, type Page } from '@playwright/test';
import { PNG } from './avatar-fixture';
const api = 'http://127.0.0.1:54832';
const owner = 'a0a00000-0000-4000-8000-000000000991';
const store = 'a0a00000-0000-4000-8000-000000000950';
const headers = {
  'access-control-allow-origin': 'http://127.0.0.1:8089',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS',
};
export async function sellerCatalog(page: Page) {
  const requests: { term: string; status: string; offset: number }[] = [];
  const items = Array.from({ length: 60 }, (_, index) => ({
    id: 'c0011000-0000-4000-8000-' + String(index + 1).padStart(12, '0'),
    store_id: store,
    base_price_usd: 22.5,
    is_demo: false,
    availability: 'available',
    title:
      index === 59
        ? 'Cable USB-C 100%_cobre'
        : index === 1
          ? 'Cable USB-C de repuesto'
          : 'Producto de prueba ' + (index + 1),
    moderation_status: index === 59 ? 'rejected' : 'published',
    moderation_note: index === 59 ? 'Falta la foto del conector' : null,
    product_images: [],
  }));
  await page.route(api + '/rest/v1/products?**', async (route) => {
    const req = route.request(),
      params = new URL(req.url()).searchParams;
    if (req.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    expect(req.method()).toBe('GET');
    expect(req.headers().authorization).toBe('Bearer local-test-seller');
    expect(params.get('store_id')).toBe('eq.' + store);
    expect(params.get('limit')).toBe('31');
    expect(params.get('order')).toBe('created_at.desc,id.asc');
    const offset = Number(params.get('offset') || 0),
      status = (params.get('moderation_status') || '').replace(/^eq\./, '');
    const term = (params.get('title') || '').replace(/^ilike\.%|%$/g, '');
    requests.push({ term, status, offset });
    const raw = term.replace(/\\/g, '').toLowerCase();
    const results = items.filter(
      (item) => (!status || item.moderation_status === status) && item.title.toLowerCase().includes(raw),
    );
    return route.fulfill({ headers, json: results.slice(offset, offset + 31) });
  });
  return requests;
}

export async function storeEditor(page: Page) {
  const state = {
    row: {
      id: store,
      slug: 'tienda-de-prueba',
      status: 'active',
      kind: 'seller',
      name: 'Mundo de prueba',
      description: 'Tienda de prueba',
      tagline: 'Frase comercial',
      logo_path: null,
      cover_path: null,
      contact_email: 'negocio@example.com',
      accent: 'jade',
      policies: { returns: 'Por correo', warranty: 'Garantía especial', custom: { visible: true } },
      shipping_info: 'Horario flexible',
      updated_at: '2026-12-12T13:20:11.321Z',
    },
    allowed: true,
    late: false,
    loss: false,
    down: false,
    uploads: [] as string[],
    views: [] as string[],
    attempts: [] as Record<string, unknown>[],
  };
  await page.route(api + '/rest/v1/store_members?**', async (route) => {
    const r = route.request();
    if (r.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    expect(r.method()).toBe('GET');
    expect(r.headers().authorization).toBe('Bearer local-test-seller');
    expect(new URL(r.url()).searchParams.get('user_id')).toBe('eq.' + owner);
    return route.fulfill({ headers, json: state.allowed ? [{ role: 'owner', stores: state.row }] : [] });
  });
  await page.route(api + '/rest/v1/stores?**', async (route) => {
    const r = route.request();
    if (r.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    expect(r.method()).toBe('PATCH');
    expect(r.headers().authorization).toBe('Bearer local-test-seller');
    const params = new URL(r.url()).searchParams;
    expect(params.get('id')).toBe('eq.' + store);
    expect(params.get('updated_at')).toBe('eq.' + state.row.updated_at);
    const fields = r.postDataJSON();
    state.attempts.push(fields);
    if (state.down) return route.abort('failed');
    if (state.late) {
      state.late = false;
      state.row.name = 'Cambio durante el envío';
      state.row.updated_at = '2026-12-12T13:20:12.421Z';
      return route.fulfill({ headers, json: [] });
    }
    Object.assign(state.row, fields, { updated_at: '2026-12-12T13:20:15.431Z' });
    if (state.loss) return route.abort('failed');
    return route.fulfill({ headers, json: [state.row] });
  });
  await page.route(api + '/storage/v1/object/stores/**', async (route) => {
    const r = route.request();
    if (r.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    expect(r.headers().authorization).toBe('Bearer local-test-seller');
    expect(r.method()).toBe('POST');
    const path = new URL(r.url()).pathname;
    expect(path).toContain('/stores/' + store + '/');
    state.uploads.push(path);
    return route.fulfill({ headers, json: { Key: path } });
  });
  await page.route(api + '/storage/v1/object/public/stores/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    expect(route.request().method()).toBe('GET');
    expect(state.uploads).toContain(path.replace('/public/', '/'));
    state.views.push(path);
    return route.fulfill({ headers, contentType: 'image/png', body: PNG });
  });
  return state;
}
