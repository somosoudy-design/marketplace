import { expect, type Page } from '@playwright/test';
const rpc = 'http://127.0.0.1:54832/rest/v1/rpc/';
const uuid = (n: number) => 'a0a00000-0000-4000-8000-' + String(n).padStart(12, '0');
const owner = uuid(990);
const first = uuid(110);
const second = uuid(111);
export const transfers = [
  'Reintentar carrito',
  'Conservar ambos',
  'Ya confirmado',
  'Cambiar la lista',
  'Reintentar favoritos',
] as const;
type Transfer = (typeof transfers)[number];
type Line = { quantity: number; variant_id: string };
type Payload = {
  p_idempotency_key: string;
  p_lines?: Line[];
  p_product_ids?: string[];
  p_operation?: string;
  p_payload?: Line[];
};

export async function verifyTransfer(
  page: Page,
  client: 'web' | 'app',
  which: Transfer,
  signIn: (page: Page) => Promise<void>,
  check: (page: Page) => Promise<void>,
) {
  const app = client === 'app';
  const origin = app ? 'http://127.0.0.1:8089' : 'http://127.0.0.1:3226';
  const isFav = which === 'Reintentar favoritos';
  const headers = {
    'access-control-allow-origin': origin,
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'POST,OPTIONS',
  };
  const lines = [
    { quantity: 1, variant_id: first },
    { quantity: 2, variant_id: second },
  ];
  const sent: Payload[] = [],
    cancellations: Payload[] = [];
  let accept = false,
    allowCancel = false;
  const journal = async () =>
    await page.evaluate(
      ({ isFav, owner }) => {
        const value = JSON.parse(
          localStorage.getItem(isFav ? 'mayami.guest-favorites.v1' : 'mayami.guest-merge-reservations.v2') ?? '{}',
        );
        const held = (isFav ? value.pending : value.reservations) ?? [];
        return held.filter((i: { actorId: string }) => i.actorId === owner).map((i: { key: string }) => i.key);
      },
      { isFav, owner },
    );
  await page.addInitScript(
    ({ origin, isFav }) => {
      if (location.origin !== origin || sessionStorage.getItem('prepared-transfer')) return;
      sessionStorage.setItem('prepared-transfer', '1');
      const id = (n: number) => 'a0a00000-0000-4000-8000-' + String(n).padStart(12, '0');
      const rows = [
        'Audífonos inalámbricos con cancelación de ruido',
        'Cable de carga USB-C de dos metros de longitud',
      ].map((title, i) => ({
        product_id: id(i + 1),
        variant_id: id(110 + i),
        quantity: i + 1,
        title,
        variant_title: i === 1 ? 'Blanco' : 'Negro',
        image_path: null,
        price_usd: 115,
        availability: 'in_stock',
      }));
      if (!isFav) localStorage.setItem('kora.guest-cart.v1', JSON.stringify(rows));
      else
        localStorage.setItem(
          'mayami.guest-favorites.v1',
          JSON.stringify({
            version: 1,
            entries: rows.map((x) => ({ product_id: x.product_id, created_at: new Date().toISOString() })),
            pending: [],
          }),
        );
    },
    { origin, isFav },
  );
  await page.route(rpc + (isFav ? 'favorites' : 'cart') + '_merge_intent', async (route) => {
    const r = route.request();
    if (r.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    expect(r.headers().authorization).toBe('Bearer local-test-buyer');
    const payload = r.postDataJSON() as Payload;
    sent.push(payload);
    const json = isFav
      ? { accepted: 2, inserted: 1, replayed: true, product_ids: [uuid(2), uuid(accept ? 1 : 4)] }
      : { accepted: accept ? payload.p_lines?.length : 0, replayed: true };
    return route.fulfill({ headers, json });
  });
  await page.route(rpc + 'cart_cancel_intent', async (route) => {
    const r = route.request();
    if (r.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    expect(r.headers().authorization).toBe('Bearer local-test-buyer');
    cancellations.push(r.postDataJSON() as Payload);
    return route.fulfill({
      headers,
      json: !allowCancel
        ? { operation: 'add', replayed: false, state: 'cancelled' }
        : which === 'Ya confirmado'
          ? { operation: 'merge', state: 'completed', replayed: true, result: { accepted: 2 } }
          : { operation: 'merge', replayed: false, state: 'cancelled' },
    });
  });
  await signIn(page);
  await page.goto(isFav ? (app ? '/favorites' : '/favoritos') : app ? '/cart' : '/carrito');
  const pending = page.getByTestId(isFav ? 'favorites-sync-pending' : 'cart-sync-pending').first();
  await expect(pending).toBeVisible();
  await page.waitForLoadState('networkidle');
  await check(page);
  const original = sent[0]!;
  expect(original.p_idempotency_key.length).toBeGreaterThanOrEqual(8);
  expect(await journal()).toEqual([original.p_idempotency_key]);
  expect(sent.every((r) => r.p_idempotency_key === original.p_idempotency_key)).toBe(true);
  if (isFav) expect(original.p_product_ids).toEqual([uuid(1), uuid(2)]);
  else {
    expect(original.p_lines).toEqual(lines);
    await expect(pending.getByText('2 productos pendientes')).toBeVisible();
    await expect(pending.getByText(/Cable de carga/)).not.toBeVisible();
  }
  if (isFav || which === 'Reintentar carrito') {
    const count = sent.length;
    accept = true;
    await pending.getByRole('button', { name: 'Reintentar', exact: true }).click();
    await expect(pending).toHaveCount(0);
    await expect.poll(journal).toEqual([]);
    expect(sent).toHaveLength(count + 1);
    expect(sent.at(-1)).toEqual(original);
    expect(cancellations).toHaveLength(0);
  } else {
    await pending.getByRole('button', { name: 'Ver productos' }).click();
    await expect(pending.getByText(/Cable de carga/)).toBeVisible();
    await expect(pending.getByText(/2 unidades/)).toBeVisible();
    await check(page);
    const remove = pending.getByRole('button', { name: /Quitar de pendientes Cable/ });
    await remove.click();
    const confirm = page.getByTestId(app ? 'cart-sync-decision-confirm' : 'cart-sync-confirm');
    await expect(confirm).toBeVisible();
    if (which === 'Conservar ambos') {
      await page.getByRole('button', { name: 'Conservar', exact: true }).click();
      await expect(confirm).not.toBeVisible();
      expect(cancellations).toHaveLength(0);
      expect(await journal()).toEqual([original.p_idempotency_key]);
      return;
    }
    await confirm.click();
    await expect.poll(() => cancellations.length).toBe(1);
    const dialog = app
      ? page.getByTestId('cart-sync-decision')
      : page.getByRole('group', { name: 'Quitar de pendientes' });
    await expect(dialog.getByText(/No pudimos confirmar el cambio/)).toBeVisible();
    expect(cancellations).toEqual([
      { p_operation: 'merge', p_payload: lines, p_idempotency_key: original.p_idempotency_key },
    ]);
    expect(await journal()).toEqual([original.p_idempotency_key]);
    const count = sent.length;
    allowCancel = true;
    accept = true;
    await confirm.click();
    await expect(pending).toHaveCount(0);
    await expect.poll(journal).toEqual([]);
    expect(cancellations).toHaveLength(2);
    expect(cancellations[1]).toEqual(cancellations[0]);
    if (which === 'Ya confirmado') expect(sent).toHaveLength(count);
    else {
      expect(sent).toHaveLength(count + 1);
      expect(sent.at(-1)!.p_idempotency_key).not.toBe(original.p_idempotency_key);
      expect(sent.at(-1)!.p_lines).toEqual(lines.slice(0, 1));
    }
  }
  await check(page);
}
