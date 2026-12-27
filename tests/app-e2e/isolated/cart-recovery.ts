import { expect, type Page } from '@playwright/test';

const rpc = 'http://127.0.0.1:54832/rest/v1/rpc/';
const uuid = (n: number) => 'a0a00000-0000-4000-8000-' + String(n).padStart(12, '0');
const owner = uuid(990),
  variantId = uuid(110);
const storageKey = (actor: string) => 'mayami.intent.v1:' + actor + ':cart.add:' + variantId;
export const interruptions = [
  'ya guardado',
  'sin guardar',
  'respuesta incompleta',
  'retiro posterior',
  'otra cuenta',
  'acceso directo',
  'relectura interrumpida',
] as const;

export async function verifyInterruption(
  page: Page,
  client: 'web' | 'app',
  scenario: (typeof interruptions)[number],
  signIn: (page: Page) => Promise<void>,
  fits: (page: Page) => Promise<void>,
) {
  const app = client === 'app',
    origin = app ? 'http://127.0.0.1:8089' : 'http://127.0.0.1:3226';
  const headers = {
    'access-control-allow-origin': origin,
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'POST,OPTIONS',
  };
  const confirmed = scenario !== 'sin guardar';
  const absent = scenario === 'retiro posterior' || scenario === 'sin guardar';
  const sent: unknown[] = [],
    writes: string[] = [];
  const key = (app ? 'cart-' : '') + uuid(210);
  const expected = { p_operation: 'add', p_payload: { variant_id: variantId, quantity: 2 }, p_idempotency_key: key };
  const url = app ? '/cart' : '/carrito';
  const journal = (actorId: string) => ({
    version: 1,
    actorId,
    ...(scenario === 'sin guardar' ? { productId: uuid(1) } : {}),
    operation: 'cart.add',
    slot: variantId,
    key,
    payloadJson: JSON.stringify({ quantity: 2, variantId }),
    createdAt: Date.now(),
  });
  const own = storageKey(owner),
    foreign = storageKey(uuid(991));
  const stored = () => page.evaluate((k) => localStorage.getItem(k), own);
  await page.route(rpc + 'cart_summary_reviewed', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    if (scenario === 'relectura interrumpida' && sent.length === 1)
      return route.fulfill({ headers, json: { groups: [] } });
    const response = await route.fetch();
    const json = await response.json();
    if (absent)
      Object.assign(json, {
        groups: [],
        line_count: 0,
        issues: 0,
        items_usd: 0,
        can_place: false,
        plans: [],
        plan: null,
      });
    else json.groups[0].lines[0].quantity = 1;
    return route.fulfill({ headers, json });
  });
  page.on('request', (r) => {
    if (
      r.method() === 'POST' &&
      r.url().startsWith(rpc) &&
      /^cart_(add|merge|set|remove)|^checkout_place/.test(r.url().slice(rpc.length))
    )
      writes.push(r.url().slice(rpc.length));
  });
  await page.route(rpc + 'cart_cancel_intent', async (route) => {
    const r = route.request();
    if (r.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    expect(r.headers().authorization).toBe('Bearer local-test-buyer');
    sent.push(r.postDataJSON());
    if (scenario === 'respuesta incompleta' && sent.length === 1)
      return route.fulfill({ headers, json: { state: 'completed', operation: 'add', replayed: true } });
    return route.fulfill({
      headers,
      json: confirmed
        ? { state: 'completed', operation: 'add', replayed: true, result: { variant_id: variantId, quantity: 3 } }
        : { state: 'cancelled', operation: 'add', replayed: false },
    });
  });
  await signIn(page);
  const other = JSON.stringify(journal(uuid(991)));
  await page.evaluate(
    ({ own, foreign, other, mine }) => {
      localStorage.setItem(foreign, other);
      if (mine) localStorage.setItem(own, mine);
    },
    { own, foreign, other, mine: scenario === 'otra cuenta' ? '' : JSON.stringify(journal(owner)) },
  );
  if (scenario === 'acceso directo') {
    await page.goto('/checkout?plan=full');
    const block = page.getByTestId('checkout-add-pending');
    await expect(block).toBeVisible();
    await fits(page);
    expect(sent).toEqual([]);
    await block.getByText('Volver al carrito', { exact: true }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(url);
  } else await page.goto(url);
  const review = page.getByTestId('cart-add-recovery').first();
  const submit = page.getByTestId('cart-check-add').first();
  const next = page.getByTestId(app ? 'cart-continue' : 'cart-checkout').first();
  if (scenario === 'otra cuenta') {
    await expect(next).toBeEnabled();
    await expect(review).toHaveCount(0);
    expect(await page.evaluate((k) => localStorage.getItem(k), foreign)).toBe(other);
    expect(sent).toEqual([]);
    return;
  }
  await expect(submit).toBeEnabled();
  await expect(review).toContainText('2 unidades');
  await page.waitForLoadState('networkidle');
  await fits(page);
  expect(sent).toEqual([]);
  if (!absent) {
    if (app) await expect(next).toHaveCount(0);
    else {
      await expect(next).toBeDisabled();
      expect(await next.getAttribute('href')).toBeNull();
    }
  }
  await submit.click();
  if (scenario === 'respuesta incompleta' || scenario === 'relectura interrumpida') {
    await expect(review).toContainText('No pudimos confirmar');
    expect(sent).toEqual([expected]);
    expect(await stored()).not.toBeNull();
    await expect(submit).toBeEnabled();
    await submit.click();
  }
  await expect(review).toContainText(
    confirmed ? (absent ? 'ya no está en tu carrito' : 'Ahora tienes 1 unidad') : 'no se guardó',
  );
  await expect(submit).toHaveCount(0);
  if (!absent) {
    await expect(next).toBeEnabled();
    await expect(next).toContainText('Continuar');
  }
  expect(await stored()).toBeNull();
  expect(await page.evaluate((k) => localStorage.getItem(k), foreign)).toBe(other);
  expect(sent).toEqual(
    scenario === 'respuesta incompleta' || scenario === 'relectura interrumpida' ? [expected, expected] : [expected],
  );
  if (scenario === 'sin guardar') {
    const revisit = page.getByTestId('cart-revisit-product').first();
    await expect(revisit).toBeVisible();
    await revisit.click();
    await expect(page).toHaveURL(
      app
        ? /\/product\/a0a00000-0000-4000-8000-000000000001\?variant=a0a00000-0000-4000-8000-000000000110/
        : /\/p\/i\/oKAAAAAAQACAAAAAAAAAAQ\?v=/,
    );
  }
  expect(writes).toEqual([]);
  await fits(page);
}
