import { expect, test, type Page, type Route } from '@playwright/test';
import { fits, localPanelOnly, start, origin, id } from './panel-local';
localPanelOnly();
const rest = 'http://127.0.0.1:54831/rest/v1/';
const config = '/admin/configuracion';
const rates = '/admin/tarifas';
const seller = '/vendedor/envios';
const headers = { 'access-control-allow-origin': origin, 'access-control-expose-headers': 'content-range' };
const sample = 'Pago de ejemplo';
const confirm = (page: Page) => page.getByRole('button', { name: 'Confirmar', exact: true });
const inPage = (page: Page) => page.getByRole('main');
const editor = (page: Page) => page.getByRole('dialog', { name: 'Editar ' + sample, exact: true });
const editFee = (page: Page) => page.getByRole('button', { name: /^Editar .*Zona central/ });
const editMethod = (page: Page) => page.getByRole('button', { name: 'Editar ' + sample, exact: true });
async function checkWidth(page: Page) {
  await fits(page);
  for (const item of await page.locator('.config-switch').all()) {
    expect(
      await item.evaluate((el) => {
        const [button, title] = el.children;
        const dot = button!.querySelector('span span')!;
        return (
          button!.getBoundingClientRect().right <= title!.getBoundingClientRect().left &&
          dot.getBoundingClientRect().right <= title!.getBoundingClientRect().left &&
          dot.getBoundingClientRect().width <= 22
        );
      }),
    ).toBe(true);
  }
  const sizes = await page
    .locator('.panel-dialog-body>div, .config-data, .panel-tabs')
    .evaluateAll((els) => els.map((el) => Math.max(0, el.scrollWidth - el.clientWidth)));
  expect(Math.max(0, ...sizes)).toBeLessThanOrEqual(1);
}
async function respond(r: Route, json: unknown) {
  return r.fulfill({
    json,
    status: 200,
    headers: { ...headers, 'content-range': '*/' + (Array.isArray(json) ? json.length : 1) },
  });
}
for (const width of [320, 390, 768, 1120, 1280]) {
  test('métodos, datos de cobro y tarifas visibles en ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await start(page, config);
    await expect(page.getByRole('switch', { name: 'Ofrecer Pasarela de prueba' })).toBeDisabled();
    await expect(page.getByText('2 h 5 min', { exact: true })).toBeVisible();
    await checkWidth(page);
    await editMethod(page).click();
    const dlg = editor(page);
    await expect(dlg).toBeVisible();
    const second = dlg.getByLabel('Valor 2', { exact: true });
    await expect(second).toHaveValue('Ejemplo local');
    await second.focus();
    expect(await second.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(143);
    await checkWidth(page);
    await dlg.getByRole('button', { name: 'Cancelar' }).click();
    for (const label of ['Cuotas', 'Comisiones', 'Parámetros']) {
      await page.getByRole('tab', { name: label, exact: true }).click();
      await expect(page.getByRole('tab', { name: label, exact: true })).toHaveAttribute('aria-selected', 'true');
      if (label === 'Parámetros') await expect(page.getByTestId('setting-claims')).toHaveValue('48');
      else await expect(inPage(page).getByRole('button', { name: /^Editar/ })).toBeVisible();
      await checkWidth(page);
    }
    await page.goto(rates);
    await expect(editFee(page)).toBeVisible();
    await checkWidth(page);
    for (const item of ['Métodos de envío', 'Transportistas', 'Zonas', 'Puntos de retiro', 'Tiempos de preparación']) {
      await page.getByRole('tab', { name: item, exact: true }).click();
      await expect(page.getByRole('tab', { name: item, exact: true })).toHaveAttribute('aria-selected', 'true');
      await expect(inPage(page).getByRole('button', { name: /^Editar/ })).toBeVisible();
      await checkWidth(page);
    }
    await page.goto(seller);
    await expect(editFee(page)).toBeVisible();
    await checkWidth(page);
  });
}
test('los métodos no pierden datos repetidos ni guardan al salir del editor', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 590 });
  let writes = 0;
  await page.route(rest + 'payment_methods?**', (r) => {
    if (r.request().method() !== 'PATCH') return r.fallback();
    writes++;
    return respond(r, []);
  });
  await start(page, config, 'admin');
  await editMethod(page).click();
  const dlg = editor(page);
  const name = dlg.getByLabel('Dato 2', { exact: true });
  await name.fill(' TITULAR ');
  await dlg.getByRole('button', { name: 'Revisar' }).click();
  await expect(dlg.getByRole('alert')).toContainText('Se repite');
  await expect(dlg.getByRole('alert')).toBeInViewport();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Seguir editando' }).click();
  await expect(name).toHaveValue(' TITULAR ');
  await name.fill('Emisor');
  await dlg.getByLabel('Vigencia del monto (minutos)').fill('1e2');
  await dlg.getByRole('button', { name: 'Revisar' }).click();
  await expect(dlg.getByRole('alert')).toContainText('vigencia');
  await dlg.getByLabel('Vigencia del monto (minutos)').fill('120');
  await dlg.getByRole('button', { name: 'Revisar' }).click();
  const check = page.getByRole('dialog', { name: 'Revisar método' });
  await expect(check.getByText('Antes · 2 h 5 min')).toBeVisible();
  await expect(check).toContainText('Emisor');
  await expect(check).not.toContainText('Ejemplo local');
  await checkWidth(page);
  await check.getByRole('button', { name: 'Volver' }).click();
  await dlg.getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('button', { name: 'Salir sin guardar', exact: true }).click();
  await expect(dlg).toHaveCount(0);
  expect(writes).toBe(0);
});
test('el cambio de visibilidad de un método exige revisar y leer la última versión', async ({ page }) => {
  let writes = 0,
    reads = 0;
  await page.route(rest + 'payment_methods?**', async (r) => {
    const params = new URL(r.request().url()).searchParams;
    if (r.request().method() === 'PATCH') {
      writes++;
      return respond(r, [{ code: 'local' }]);
    }
    if (params.has('code')) {
      reads++;
      const [m] = await (await r.fetch()).json();
      return respond(r, [{ ...m, enabled: false }]);
    }
    return r.fallback();
  });
  await start(page, config, 'admin');
  const toggle = page.getByRole('switch', { name: 'Ofrecer ' + sample });
  await toggle.click();
  await expect(toggle).toBeChecked();
  const modal = page.getByRole('dialog', { name: '¿Ocultar al pagar?' });
  await modal.getByRole('button', { name: 'Volver' }).click();
  expect(reads).toBe(0);
  await toggle.click();
  await modal.getByRole('button', { name: 'Ocultar', exact: true }).click();
  await expect(modal.getByRole('alert')).toContainText('datos cambiaron');
  expect(reads).toBe(1);
  expect(writes).toBe(0);
});
test('editar solo una comisión no reenvía instrucciones ni muestra cobros en la dirección', async ({ page }) => {
  let writes = 0;
  await page.route(rest + 'payment_methods?**', async (r) => {
    if (r.request().method() !== 'PATCH') return r.fallback();
    const request = r.request();
    const params = new URL(request.url()).searchParams;
    expect(params.get('code')).toBe('eq.local');
    expect(params.has('instructions')).toBe(false);
    expect(params.get('enabled')).toBe('eq.true');
    expect(request.postDataJSON()).toEqual({ fee_pct: 2.5 });
    writes++;
    return respond(r, [{ code: 'local' }]);
  });
  await start(page, config, 'admin');
  await editMethod(page).click();
  await editor(page).getByLabel('Comisión del método (%)').fill('2,5');
  await editor(page).getByRole('button', { name: 'Revisar' }).click();
  expect(writes).toBe(0);
  await confirm(page).dblclick();
  await expect(page.getByText('Método actualizado', { exact: true })).toBeVisible();
  expect(writes).toBe(1);
});
test('tarifa de vendedor valida zona, días y base, elimina el riesgo de tocar otra tienda', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 580 });
  let writes = 0;
  await page.route(rest + 'shipping_rates**', async (r) => {
    if (r.request().method() !== 'POST') return r.fallback();
    expect(r.request().postDataJSON()).toMatchObject({
      store_id: id,
      flows: ['seller_shipping'],
      base_usd: '4.25',
      min_days: 2,
      max_days: 3,
      method_id: id,
      zone_id: id,
      is_demo: false,
      active: true,
    });
    writes++;
    return respond(r, [{ id }]);
  });
  await start(page, seller, 'seller');
  await page.getByRole('button', { name: 'Nueva tarifa' }).click();
  const dlg = page.getByRole('dialog', { name: 'Nueva tarifa' });
  const review = dlg.getByRole('button', { name: 'Revisar' });
  await expect(dlg.getByRole('combobox', { name: 'Método', exact: true })).toHaveValue('');
  await review.click();
  await expect(dlg.getByRole('combobox', { name: 'Método', exact: true })).toBeFocused();
  await dlg.getByRole('combobox', { name: 'Método', exact: true }).selectOption(id);
  await dlg.getByRole('combobox', { name: 'Zona', exact: true }).selectOption(id);
  await dlg.getByLabel('Base (USD)').fill('4,25');
  await dlg.getByLabel('Días mínimos').fill('2');
  await dlg.getByLabel('Días máximos').fill('1');
  await review.click();
  await expect(dlg.getByRole('alert')).toContainText('máximo de días');
  await dlg.getByLabel('Días máximos').fill('3');
  await review.click();
  const check = page.getByRole('dialog', { name: 'Revisar cambios' });
  await expect(check).toContainText('Zona central');
  await expect(check).toContainText('4,25');
  await checkWidth(page);
  expect(writes).toBe(0);
  await confirm(page).dblclick();
  await expect(page.getByText('Cambios guardados', { exact: true })).toBeVisible();
  expect(writes).toBe(1);
});
for (const outcome of ['changed', 'unknown', 'success'])
  test('actualizar tarifa propia · ' + outcome, async ({ page }) => {
    let writes = 0,
      reads = 0;
    await page.route(rest + 'shipping_rates?**', async (r) => {
      const req = r.request();
      const params = new URL(req.url()).searchParams;
      if (req.method() === 'PATCH') {
        writes++;
        expect(params.get('id')).toBe('eq.' + id);
        expect(params.get('store_id')).toBe('eq.' + id);
        expect(params.get('base_usd')).toBe('eq.3.5');
        expect(req.postDataJSON()).toEqual({ active: false });
        return outcome === 'unknown' ? r.abort() : respond(r, [{ id }]);
      }
      if (params.has('id') && req.method() === 'GET') {
        reads++;
        expect(params.get('store_id')).toBe('eq.' + id);
        const [current] = await (await r.fetch()).json();
        return respond(r, [outcome === 'changed' ? { ...current, base_usd: 6 } : current]);
      }
      return r.fallback();
    });
    await start(page, seller, 'seller');
    await page.getByRole('switch', { name: /Zona central/ }).click();
    expect(writes).toBe(0);
    await page.getByRole('button', { name: 'Desactivar', exact: true }).click();
    if (outcome === 'success') await expect(page.getByText('Cambios guardados', { exact: true })).toBeVisible();
    else {
      await expect(page.getByRole('dialog').getByRole('alert')).toContainText(
        outcome === 'unknown' ? 'comprobar el resultado' : 'datos cambiaron',
      );
      await expect(page.getByRole('button', { name: 'Desactivar', exact: true })).toHaveCount(0);
    }
    expect(reads).toBe(1);
    expect(writes).toBe(outcome === 'changed' ? 0 : 1);
  });
test('lista de zonas vacía impide crear una tarifa sin destino', async ({ page }) => {
  await page.route(rest + 'shipping_zones?**', (r) => respond(r, []));
  await start(page, seller, 'seller');
  await expect(page.getByText('Falta configurar el envío')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nueva tarifa' })).toHaveCount(0);
});
