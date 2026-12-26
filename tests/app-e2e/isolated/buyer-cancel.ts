import { expect, type Page } from '@playwright/test';
const api = 'http://127.0.0.1:54832/rest/v1/';
const id = 'a0a00000-0000-4000-8000-000000000801';
export const cancellationCases = [
  'conservar',
  'confirmar',
  'recuperar',
  'sin respuesta',
  'pago reportado',
  'otro comprador',
  'monto cambiado',
] as const;
export async function observeCancel(
  page: Page,
  mobile: boolean,
  scenario: (typeof cancellationCases)[number],
  fits: (page: Page) => Promise<void>,
) {
  let sent = 0,
    check = false,
    reads = 0;
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(api + 'orders?*', async (r) => {
    const filter = new URL(r.request().url()).searchParams;
    if (!filter.has('id') || !filter.get('select')?.includes('payment_obligations')) return r.continue();
    expect(filter.get('buyer_id')).toBe('eq.a0a00000-0000-4000-8000-000000000990');
    const response = await r.fetch({ maxRedirects: 0 });
    const data = await response.json();
    const o = { ...(Array.isArray(data) ? data[0] : data) };
    if (check) {
      reads++;
      if (scenario === 'pago reportado')
        o.payments = [
          {
            id: 'sample',
            number: 'PG-1001',
            amount: 33.9,
            currency: 'USD',
            status: 'pending_verification',
            created_at: o.created_at,
          },
        ];
      if (scenario === 'monto cambiado') o.total_usd = 39.5;
      if (scenario === 'otro comprador') {
        o.buyer_id = 'foreign';
        o.number = 'OTRO-PRIVADO';
      }
      if (sent && ['recuperar', 'confirmar'].includes(scenario)) {
        o.status = 'cancelled';
        o.total_usd = 0;
        o.refunded_usd = 33.9;
        o.fulfillments = o.fulfillments.map((f: object) => ({ ...f, status: 'cancelled' }));
        o.payment_obligations = o.payment_obligations.map((p: object) => ({ ...p, status: 'cancelled' }));
      }
    }
    return r.fulfill({ response, json: Array.isArray(data) ? [o] : o });
  });
  await page.route(api + 'rpc/cancel_order', async (r) => {
    sent++;
    expect(r.request().postDataJSON().p_order_id).toBe(id);
    await held;
    if (scenario !== 'confirmar') return r.abort();
    return r.fulfill({ status: 204, body: '' });
  });
  await page.goto((mobile ? '/orders/' : '/pedidos/') + id);
  const trigger = mobile
    ? page.getByTestId('order-cancel')
    : page.getByRole('button', { name: 'Cancelar pedido', exact: true });
  const box = mobile ? page.getByTestId('order-cancel-sheet') : page.getByRole('dialog');
  const pay = mobile ? page.getByTestId('order-pay') : page.locator('.order-payment');
  const action = mobile
    ? page.getByTestId('order-cancel-sheet-confirm')
    : box.getByRole('button', { name: 'Sí, cancelar pedido' });
  const keep = box.getByRole('button', { name: 'Conservar el pedido' });
  await expect(trigger).toBeEnabled();
  await trigger.click();
  await expect(box).toContainText('PR-1024');
  await expect(box).toContainText('33,90');
  await fits(page);
  if (scenario === 'conservar') {
    await keep.click();
    await expect(box).toBeHidden();
    await expect(pay).toBeEnabled();
    expect(sent).toBe(0);
    if (!mobile) await expect(trigger).toBeFocused();
    return;
  }
  check = true;
  const willSend = ['confirmar', 'recuperar', 'sin respuesta'].includes(scenario);
  try {
    await action.click();
    if (willSend) {
      await expect.poll(() => sent).toBe(1);
      await expect(keep).toBeDisabled();
      await page.keyboard.press('Escape');
      await expect(box).toBeVisible();
    }
  } finally {
    release();
  }
  if (scenario === 'otro comprador') {
    await expect(
      page.getByRole('heading', { name: mobile ? 'No encontramos este pedido' : 'Este pedido no está disponible' }),
    ).toBeVisible();
    await expect(box).toBeHidden();
    await expect(page.getByText(/OTRO-PRIVADO/)).toHaveCount(0);
    await expect(trigger).toHaveCount(0);
    await expect(pay).toHaveCount(0);
    expect(sent).toBe(0);
    expect(reads).toBeGreaterThan(0);
    await fits(page);
    return;
  }
  await expect(box).toContainText(
    !willSend
      ? 'El pedido cambió'
      : scenario === 'sin respuesta'
        ? 'No pudimos confirmar la cancelación'
        : 'Pedido cancelado',
  );
  expect(reads).toBeGreaterThanOrEqual(willSend ? 2 : 1);
  expect(sent).toBe(Number(willSend));
  await expect(action).toHaveCount(0);
  await box.getByRole('button', { name: 'Ver pedido' }).click();
  await expect(box).toBeHidden();
  if (willSend || scenario === 'pago reportado') await expect(trigger).toHaveCount(0);
  if (willSend) await expect(pay).toHaveCount(0);
  if (scenario === 'sin respuesta') {
    await page.getByRole('button', { name: 'Actualizar pedido', exact: true }).click();
    await expect(trigger).toBeEnabled();
    expect(sent).toBe(1);
  }
  await fits(page);
}
