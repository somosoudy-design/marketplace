import { expect, test, type Page } from '@playwright/test';
import { localPanelOnly, start, fits, id } from './panel-local';
localPanelOnly();
const api = 'http://127.0.0.1:54831/rest/v1/';
const advance = api + 'rpc/advance_fulfillment';
const orderUrl = '/admin/pedidos/ver?id=' + id;
const exact = (name: string) => ({ name, exact: true });
const findOrder = (page: Page, n: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: new RegExp('Pedido ' + n) }) });
const second = '10000000-0000-4000-8000-000000000002';

for (const width of [320, 1280]) {
  test(
    'vendedor ve el pago, busca por variante y guía, distingue cancelados y pendientes a ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 780 });
      await page.emulateMedia({ colorScheme: width === 320 ? 'dark' : 'light' });
      await start(page, '/vendedor/pedidos', 'seller');
      const waiting = findOrder(page, 'P-10038');
      const paid = findOrder(page, 'P-10044');
      await expect(waiting.getByRole('button', exact('Actualizar estado'))).toHaveCount(0);
      await expect(waiting).toContainText('Esperando pago');
      await expect(waiting).toContainText(/Reembolsadas.*1 de 3.*60,00.*40,00/);
      await expect(paid).toContainText('Pago confirmado');
      const query = page.getByRole('searchbox', exact('Buscar pedido, producto, variante o guía'));
      await query.fill('USB C gris');
      await expect(waiting).toHaveCount(0);
      await expect(paid).toBeVisible();
      await fits(page);
      await query.fill('ZZZ');
      await page.getByRole('button', exact('Limpiar búsqueda')).click();
      await expect(waiting).toBeVisible();
      await page.getByRole('tab', exact('Cerrados')).click();
      const closed = findOrder(page, 'P-11059');
      await expect(closed).toContainText('Datos anonimizados');
      await expect(closed).not.toContainText('Esperando pago');
      await expect(closed).not.toContainText('Ana de prueba');
      await expect(closed.getByRole('button', exact('Actualizar estado'))).toHaveCount(0);
      await query.fill('VERIFICACIÓN-MUY-LARGA');
      await expect(closed).toBeVisible();
      await expect(page).not.toHaveURL(/VERIFICACI/);
      await fits(page);
    },
  );
}
test('no deja enviar datos de transporte ocultos y pide confirmación para cerrar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 695 });
  const writes: unknown[] = [];
  await page.route(advance, (r) => {
    writes.push(r.request().postDataJSON());
    return r.fulfill({ status: 204 });
  });
  await start(page, '/vendedor/pedidos', 'seller');
  const update = findOrder(page, 'P-10044').getByRole('button', exact('Actualizar estado'));
  const dialog = page.getByRole('dialog');
  const step = dialog.getByLabel('Nuevo estado');
  const save = dialog.getByRole('button', exact('Guardar'));
  await update.click();
  await expect(step).toHaveValue('');
  await expect(save).toBeDisabled();
  await step.selectOption('dispatched');
  await expect(save).toBeDisabled();
  await expect(dialog).toContainText('Añade la guía');
  await dialog.getByLabel('Número de guía').fill('GUIA-444');
  await dialog.getByLabel('Empresa de envío').fill('Ejemplo');
  await expect(save).toBeEnabled();
  await step.selectOption('delivered');
  const complete = dialog.getByRole('button', exact('Confirmar entrega'));
  await expect(complete).toBeDisabled();
  await dialog.getByRole('checkbox').check();
  await expect(complete).toBeEnabled();
  await step.selectOption('preparing');
  await expect(dialog.getByLabel('Número de guía')).toHaveCount(0);
  await dialog.getByLabel('Nota para el cliente (opcional)').fill(' Empacando ');
  await expect(dialog).toContainText('Preparando tu pedido');
  await fits(page);
  await save.click();
  await expect(dialog).toHaveCount(0);
  expect(writes).toEqual([
    { p_fulfillment_id: second, p_step: 'preparing', p_note: 'Empacando', p_tracking: null, p_carrier: null },
  ]);
  await update.click();
  await expect(step).toHaveValue('');
  await expect(dialog.getByLabel('Nota para el cliente (opcional)')).toHaveValue('');
});

for (const reason of ['pago', 'unidades', 'guía'])
  test('cambio de ' + reason + ' detiene el despacho', async ({ page }) => {
    let sent = 0;
    await page.route(advance, (r) => {
      sent++;
      return r.abort();
    });
    await page.route(api + 'rpc/seller_fulfillment_detail', async (route) => {
      const response = await route.fetch();
      const row = await response.json();
      if (reason === 'pago') row.payment_level = 'none';
      if (reason === 'unidades') row.items[0].refunded_qty = 1;
      if (reason === 'guía') row.tracking_number = 'OTRA';
      await route.fulfill({ response, json: row });
    });
    await start(page, '/vendedor/pedidos', 'seller');
    await findOrder(page, 'P-10044').getByRole('button', exact('Actualizar estado')).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nuevo estado').selectOption('dispatched');
    await dialog.getByLabel('Número de guía').fill('GUIA-1');
    await dialog.getByRole('button', exact('Guardar')).click();
    await expect(dialog.getByRole('alert')).toContainText('No se actualizó el estado');
    expect(sent).toBe(0);
  });

test('administración sin el primer pago completo no puede despachar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await start(page, orderUrl, 'admin');
  const deliveries = page.locator('#entregas');
  await expect(deliveries).toContainText('Esperando pago');
  await expect(deliveries.getByRole('button', exact('Actualizar estado'))).toHaveCount(0);
  await expect(deliveries).toContainText('Carabobo');
  await fits(page);
});
test('administración vuelve a consultar la entrega con la misma sesión antes de despachar', async ({ page }) => {
  const writes: unknown[] = [];
  await page.route(advance, (r) => {
    writes.push(r.request().postDataJSON());
    return r.fulfill({ status: 204 });
  });
  let checks = 0;
  await page.route(api + 'orders?*', async (route) => {
    // Only override the initial order and the preflight. After the simulated dispatch,
    // let the mock API deliver the refreshed order before Playwright closes the page.
    if (writes.length) return route.continue();
    checks++;
    const response = await route.fetch();
    const data = await response.json();
    const order = { ...(Array.isArray(data) ? data[0] : data), paid_usd: 69.9, payment_status: 'paid' };
    return route.fulfill({ response, json: Array.isArray(data) ? [order] : order });
  });
  await start(page, orderUrl, 'admin');
  await page.getByRole('button', exact('Actualizar estado')).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Nuevo estado').selectOption('dispatched');
  await dialog.getByLabel('Número de guía').fill('GUIA-1');
  const refresh = page.waitForResponse(
    (r) => writes.length === 1 && r.url().startsWith(api + 'orders?') && r.request().method() === 'GET',
  );
  await dialog.getByRole('button', exact('Guardar')).click();
  await expect(dialog).toHaveCount(0);
  const response = await refresh;
  expect(response.ok()).toBe(true);
  await response.finished();
  expect(checks).toBeGreaterThanOrEqual(2);
  expect(writes).toEqual([
    { p_fulfillment_id: id, p_step: 'dispatched', p_note: null, p_tracking: 'GUIA-1', p_carrier: null },
  ]);
});
