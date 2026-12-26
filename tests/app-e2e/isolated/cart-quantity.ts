import { expect, type Page } from '@playwright/test';

const rpc = 'http://127.0.0.1:54832/rest/v1/rpc/';
export const variantId = 'a0a00000-0000-4000-8000-000000000110';
export const cartCases = [
  'cambio',
  'sin respuesta',
  'sin guardar',
  'límite',
  'sin plan',
  'dos planes',
  'agotado',
  'dos entregas',
] as const;
export async function quantityDemo(page: Page, client: 'mobile' | 'web', scenario: (typeof cartCases)[number]) {
  const headers = {
    'access-control-allow-origin': client === 'web' ? 'http://127.0.0.1:3226' : 'http://127.0.0.1:8089',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'POST,OPTIONS',
  };
  const state = {
    quantity: 1,
    requests: [] as number[],
    readCount: 0,
    offline: scenario === 'sin guardar',
    limit: 3,
    plans: scenario === 'sin plan' ? 0 : scenario === 'dos planes' ? 2 : 1,
  };
  await page.route(rpc + 'cart_summary_reviewed', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    expect(route.request().headers().authorization).toBe('Bearer local-test-buyer');
    const source = await route.fetch();
    expect(source.ok()).toBe(true);
    const json = await source.json();
    state.readCount++;
    const group = json.groups[0];
    const line = group.lines[0];
    expect(line.variant_id).toBe(variantId);
    line.quantity = state.quantity;
    line.max_quantity = state.limit;
    if (scenario === 'agotado') {
      line.issue = 'sold_out';
      line.max_quantity = 0;
      json.issues = state.quantity ? 1 : 0;
    }
    // A distinct test subtotal makes client-side multiplication detectable.
    const amount = state.quantity === 2 ? 59.79 : state.quantity === 1 ? 29.9 : 0;
    line.line_total_usd = group.subtotal_usd = json.total_usd = json.items_usd = amount;
    if (state.plans === 0) json.plans = [];
    if (state.plans === 2)
      json.plans.push({
        ...json.plans[0],
        code: 'three_parts',
        name: 'En cuotas',
        installments: 2,
        interval_days: 15,
        down_payment_pct: 40,
      });
    if (!state.quantity) {
      json.line_count = 0;
      json.groups = [];
      json.plans = [];
    }
    if (scenario === 'dos entregas') {
      const extra = {
        ...group,
        key: 'seller',
        seq: 2,
        store: { ...group.store, name: 'Tienda de accesorios y tecnología para la casa' },
        label: 'Envío de la tienda',
        lines: [
          {
            ...line,
            variant_id: 'a0a00000-0000-4000-8000-000000000111',
            title: 'Audífonos para estudio con estuche y micrófono integrado',
            quantity: 1,
            unit_price_usd: 10001.01,
            line_total_usd: 10001.01,
          },
        ],
      };
      json.groups.push(extra);
      json.line_count = 2;
      json.total_usd = json.items_usd = 10030.91;
    }
    return route.fulfill({ headers, json });
  });
  await page.route(rpc + 'cart_set_quantity', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    expect(req.method()).toBe('POST');
    expect(req.headers().authorization).toBe('Bearer local-test-buyer');
    const { p_variant_id, p_quantity } = req.postDataJSON();
    expect(p_variant_id).toBe(variantId);
    state.requests.push(p_quantity);
    await new Promise((resolve) => setTimeout(resolve, 450));
    if (state.offline) return route.abort('failed');
    if (scenario === 'límite') state.limit = 1;
    state.quantity = Math.min(state.limit, p_quantity);
    if (scenario === 'sin respuesta') return route.abort('failed');
    return route.fulfill({ headers, json: { variant_id: variantId, quantity: state.quantity } });
  });
  return state;
}
