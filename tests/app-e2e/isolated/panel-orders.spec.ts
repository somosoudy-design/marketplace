import { expect, test, type Page } from '@playwright/test';
import { localPanelOnly, start, fits, id } from './panel-local';
localPanelOnly();
const api = 'http://127.0.0.1:54831/rest/v1/';
const url = '/admin/pedidos/ver?id=' + id;
const exact = (name: string) => ({ name, exact: true });

for (const width of [320, 1280]) {
  test('pedido, devolución descontada una sola vez y enlace al pago preciso a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 790 });
    await start(page, '/admin/pedidos', 'admin');
    const row = page.getByRole('row', { name: /P-10038/ });
    await expect(row).toContainText('49,90');
    await page.getByRole('link', exact('P-10038')).click();
    await expect(page.locator('#saldo')).toContainText(/20,00.*69,90.*20,00.*49,90/);
    await expect(page.locator('#movimientos')).toContainText('Pago confirmado');
    await expect(page.locator('#pagos')).toContainText(/Recibido.*1\.?000,00.*Reportado.*2\.?490,90/);
    await expect(page.locator('main')).not.toContainText('plan full');
    await fits(page);
    await page.getByRole('link', exact('PG-2003')).click();
    await expect(page).toHaveURL(/\/admin\/pagos\?id=10000000-0000-4000-8000-000000000053$/);
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('PG-2003');
    await expect(dialog).toContainText(/Monto recibido.*1\.?000,00.*Monto reportado.*2\.?490,90/);
    await expect(dialog).toContainText(/Cotización original/);
    await expect(dialog.getByRole('button', exact('Aprobar'))).toHaveCount(0);
    await fits(page);
    await dialog.getByRole('button', exact('Cerrar')).first().click();
    await expect(page.getByRole('heading', exact('Pedido P-10038'))).toBeVisible();
    await expect(page).toHaveURL(/#pagos$/);
    await expect(page.locator('#pagos')).toBeInViewport({ ratio: 0.7 });
    await fits(page);
  });
}

test('reembolso con unidades enteras, nueva confirmación y limpieza por producto', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 670 });
  const operations: unknown[] = [];
  await page.route(api + 'rpc/refund_item', (route) => {
    operations.push(route.request().postDataJSON());
    return route.fulfill({ json: { refunded_usd: 20, refund_due_usd: 0 } });
  });
  await start(page, url, 'admin');
  const items = page.getByRole('button', exact('Reembolsar'));
  await items.first().click();
  const dialog = page.getByRole('dialog');
  const submit = dialog.getByRole('button', exact('Registrar reembolso'));
  const units = dialog.getByLabel('Unidades');
  const reason = dialog.getByLabel('Motivo del reembolso');
  await expect(dialog).toContainText('Verde oliva');
  await reason.fill('No funciona');
  for (const value of ['0', '-1', '1e0', '1.5', '1,5', '3', ' ']) {
    await units.fill(value);
    await expect(units).toHaveAttribute('aria-invalid', 'true');
    await expect(submit).toBeDisabled();
  }
  await units.fill('2');
  await expect(dialog).toContainText(/Reembolso.*40,00.*29,90/);
  await dialog.getByRole('checkbox').check();
  await expect(submit).toBeEnabled();
  await dialog.getByLabel('Devolver al inventario').click();
  await expect(submit).toBeDisabled();
  await dialog.getByRole('button', exact('Cancelar')).click();
  await items.nth(1).click();
  await expect(reason).toHaveValue('');
  await expect(units).toHaveValue('1');
  await expect(dialog).toContainText('Blanco');
  await expect(dialog.getByRole('checkbox')).not.toBeChecked();
  await dialog.getByRole('button', exact('Cancelar')).click();
  await items.first().click();
  await reason.fill(' Un producto dañado ');
  await dialog.getByRole('checkbox').check();
  expect(operations).toEqual([]);
  await fits(page);
  await submit.click();
  await expect(dialog).toHaveCount(0);
  expect(operations).toEqual([
    { p_order_item_id: id, p_quantity: 1, p_reason: 'Un producto dañado', p_restock: false },
  ]);
});

test('reembolso detenido si otra persona cambió la cantidad antes de confirmar', async ({ page }) => {
  const writes: string[] = [];
  await page.route(api + 'rpc/refund_item', (r) => {
    writes.push(r.request().url());
    return r.abort();
  });
  await page.route(api + 'order_items?*', async (route) => {
    const res = await route.fetch();
    const rows = await res.json();
    return route.fulfill({ response: res, json: rows.map((i: object) => ({ ...i, refunded_qty: 2 })) });
  });
  await start(page, url, 'admin');
  await page.getByRole('button', exact('Reembolsar')).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Motivo del reembolso').fill('Aviso de la tienda');
  await dialog.getByRole('checkbox').check();
  await dialog.getByRole('button', exact('Registrar reembolso')).click();
  await expect(dialog.getByRole('alert')).toContainText('No se envió el reembolso');
  await expect(dialog.getByRole('button', exact('Registrar reembolso'))).toHaveCount(0);
  expect(writes).toEqual([]);
});

async function refundFixture(page: Page, mode: 'ok' | 'stale' | 'incomplete' | 'unknown') {
  const writes: unknown[] = [];
  let reads = 0;
  await page.route(api + 'orders?*', async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    const order = {
      ...(Array.isArray(body) ? body[0] : body),
      payment_status: 'refund_due',
      total_usd: '0',
      paid_usd: 17.55,
      refunded_usd: 89.9,
    };
    return route.fulfill({ response: res, json: Array.isArray(body) ? [order] : order });
  });
  await page.route(api + 'ledger_entries?*', async (route) => {
    if (!new URL(route.request().url()).searchParams.has('account')) return route.fallback();
    const res = await route.fetch();
    const legs = [
      { id: 1, account: 'buyer_refund_payable', amount_usd: -20 },
      { id: 2, account: 'buyer_refund_payable', amount_usd: 2.45 },
    ];
    if (++reads > 1 && mode === 'stale') legs.push({ id: 3, account: 'buyer_refund_payable', amount_usd: 1 });
    return route.fulfill({
      response: res,
      json: legs,
      headers: {
        ...res.headers(),
        'content-range': '0-' + (legs.length - 1) + '/' + (mode === 'incomplete' ? 5 : legs.length),
      },
    });
  });
  await page.route(api + 'rpc/record_refund_payout', (route) => {
    writes.push(route.request().postDataJSON());
    return mode === 'unknown' ? route.abort() : route.fulfill({ status: 204 });
  });
  return writes;
}
for (const mode of ['ok', 'stale', 'incomplete', 'unknown'] as const) {
  test('registro de transferencia con devolución previa · ' + mode, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 720 });
    const writes = await refundFixture(page, mode);
    await start(page, url, 'admin');
    const open = page.getByRole('button', exact('Registrar devolución'));
    if (mode === 'incomplete') {
      await expect(page.getByText(/No pudimos comprobar el saldo completo/)).toBeVisible();
      await expect(open).toHaveCount(0);
      expect(writes).toEqual([]);
      return;
    }
    await expect(page.getByRole('heading', { name: /Por devolver al cliente.*17,55/ })).toBeVisible();
    await open.click();
    const dialog = page.getByRole('dialog');
    const submit = dialog.getByRole('button', exact('Registrar devolución'));
    const amount = dialog.getByLabel('Monto devuelto en USD');
    const method = dialog.getByLabel('Medio utilizado');
    const ref = dialog.getByLabel('Referencia de la transferencia');
    await expect(method).toHaveValue('');
    await method.selectOption('zelle');
    await ref.fill('REF-110');
    for (const value of ['0', '-2', '1.111', 'abc', '17.56', '1e1']) {
      await amount.fill(value);
      await expect(amount).toHaveAttribute('aria-invalid', 'true');
      await expect(submit).toBeDisabled();
    }
    await amount.fill('17,55');
    await dialog.getByRole('checkbox').check();
    await expect(submit).toBeEnabled();
    await amount.fill('5,25');
    await expect(submit).toBeDisabled();
    await expect(dialog).toContainText(/Quedará por devolver.*12,30/);
    await dialog.getByRole('checkbox').check();
    await fits(page);
    await submit.click();
    if (mode === 'ok') await expect(dialog).toHaveCount(0);
    if (mode === 'stale') await expect(dialog.getByRole('alert')).toContainText('El saldo o el pedido cambió');
    if (mode === 'unknown') await expect(dialog.getByRole('alert')).toContainText('No pudimos comprobar el resultado');
    expect(writes).toEqual(
      mode === 'stale' ? [] : [{ p_order_id: id, p_amount: 5.25, p_method: 'zelle', p_reference: 'REF-110' }],
    );
    if (mode !== 'ok') await expect(submit).toHaveCount(0);
  });
}

test('cuotas, vencida con saldo neto y búsqueda por pedido sin exponerla en el enlace', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 730 });
  await start(page, '/admin/cuotas', 'admin');
  await expect(page.getByRole('row', { name: /P-10038/ })).toContainText(/89,90.*20,00.*49,90/);
  const query = page.getByRole('searchbox', { name: 'Buscar cuotas por pedido' });
  await query.fill('99999');
  await expect(page.getByText('No hay cuotas para ese pedido')).toBeVisible();
  await query.fill('10038');
  await expect(page.getByRole('link', exact('P-10038'))).toBeVisible();
  await expect(page).not.toHaveURL(/10038/);
  await fits(page);
  await page.getByRole('tab', { name: 'Por vencer' }).click();
  await expect(query).toHaveValue('');
  await expect(page.getByRole('link', exact('P-10042'))).toBeVisible();
  await expect(page).toHaveURL(/tab=upcoming/);
  await page.getByRole('tab', { name: 'Pagadas' }).click();
  await expect(page.getByText('Sin cuotas')).toBeVisible();
  await fits(page);
});

test('el enlace de Cuotas baja al saldo al terminar la lectura', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 710 });
  await start(page, '/admin/cuotas', 'admin');
  await page.getByRole('link', exact('P-10038')).click();
  await expect(page.locator('#saldo')).toBeInViewport({ ratio: 0.9 });
  await expect(page.locator('#saldo')).toContainText('49,90');
  await fits(page);
});
for (const [resource, limit, path] of [
  ['orders', 100, '/admin/pedidos'],
  ['payment_obligations', 80, '/admin/cuotas'],
] as const) {
  test('siguiente página y regreso al inicio en ' + resource, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 730 });
    const offsets: number[] = [];
    await page.route(api + resource + '?*', async (route) => {
      const request = new URL(route.request().url());
      const offset = Number(request.searchParams.get('offset'));
      expect(request.searchParams.get('limit')).toBe(String(limit + 1));
      offsets.push(offset);
      const res = await route.fetch();
      const original = (await res.json())[0];
      const rows = Array.from({ length: Math.min(limit + 1, limit * 2 + 1 - offset) }, (_, i) => {
        const number = 'T-' + (offset + i);
        return {
          ...original,
          id: id.slice(0, -3) + String(offset + i).padStart(3, '0'),
          number,
          orders: { ...original.orders, number },
        };
      });
      await route.fulfill({ response: res, json: rows });
    });
    await start(page, path, 'admin');
    const next = page.getByRole('button', exact('Siguiente'));
    await expect(page.getByRole('link', exact('T-0'))).toBeVisible();
    await expect(page.getByRole('link', exact('T-' + limit))).toHaveCount(0);
    await next.click();
    await expect(page.getByRole('link', exact('T-' + limit))).toBeVisible();
    await next.click();
    await expect(page.getByRole('link', exact('T-' + limit * 2))).toBeVisible();
    await expect(next).toHaveCount(0);
    await page.getByRole('button', exact('Anterior')).click();
    await expect(page.getByRole('link', exact('T-' + limit))).toBeVisible();
    expect(offsets).toEqual(expect.arrayContaining([0, limit, limit * 2]));
    await fits(page);
  });
}
