import { test, expect, type Page, type Route } from '@playwright/test';
import { localPanelOnly, start, fits, origin, id } from './panel-local';
localPanelOnly();
const api = 'http://127.0.0.1:54831/rest/v1/';
const product = 'Audífonos inalámbricos con cancelación de ruido';
const rowId = (n: number) => id.slice(0, -8) + String(n).padStart(8, '0');
async function fullyVisible(page: Page) {
  await fits(page);
  for (const field of await page.getByRole('tablist').all())
    expect(await field.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  const container = page.locator('.panel-catalog, .stock-table');
  expect(await container.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  expect(
    await container.locator('button,a,input').evaluateAll((elements) =>
      elements.every((el) => {
        const { left, right } = el.getBoundingClientRect();
        return left >= -1 && right <= innerWidth + 1;
      }),
    ),
  ).toBe(true);
}
for (const width of [320, 390, 540, 768, 936, 1024, 1120, 1280, 1440]) {
  test('catálogo, pestañas e inventario completos a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 750 });
    await start(page, '/admin/productos');
    await expect(page.getByRole('link', { name: 'Editar ficha' })).toBeVisible();
    await expect(page.getByRole('tab')).toHaveCount(5);
    await fullyVisible(page);
    await page.goto('/vendedor/productos');
    await expect(page.getByRole('link', { name: product })).toBeVisible();
    await fullyVisible(page);
    await page.getByRole('tab', { name: 'Inventario', exact: true }).click();
    const field = page.getByRole('spinbutton', { name: /Inventario de/ });
    await expect(field).toHaveValue('2');
    await field.fill('3');
    await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toBeEnabled();
    await fullyVisible(page);
    await page.getByRole('button', { name: 'Descartar', exact: true }).click();
    await page.goto('/admin/inventario');
    await expect(field).toHaveValue('2');
    await fullyVisible(page);
  });
}
async function pageOf(route: Route, json: unknown[], total: number) {
  return route.fulfill({
    status: 200,
    json,
    headers: {
      'access-control-allow-origin': origin,
      'access-control-expose-headers': 'content-range',
      'content-range': '*/' + total,
    },
  });
}

for (const seller of [true, false])
  test(
    'catálogo conserva búsqueda y página desde el editor de ' + (seller ? 'tienda' : 'administración'),
    async ({ page }) => {
      const path = seller ? '/vendedor/productos' : '/admin/productos';
      const visits: string[] = [];
      await page.route(api + 'products?**', async (route) => {
        const params = new URL(route.request().url()).searchParams;
        if (route.request().method() !== 'GET' || !params.has('offset')) return route.fallback();
        const offset = Number(params.get('offset'));
        const size = Number(params.get('limit'));
        expect(size).toBe(26);
        if (seller) expect(params.get('store_id')).toBe('eq.' + id);
        if (!seller) expect(params.get('moderation_status')).toBe('eq.pending');
        const unfiltered = new URL(route.request().url());
        unfiltered.searchParams.delete('title');
        const [original] = await (await route.fetch({ url: unfiltered.href })).json();
        const all = Array.from({ length: 51 }, (_, i) => ({
          ...original,
          id: i === 50 ? id : rowId(200 + i),
          title: 'Audífonos ' + (i + 1),
        }));
        visits.push(params.get('title') + '#' + offset);
        return pageOf(route, all.slice(offset, offset + size), 51);
      });
      await start(page, path, seller ? 'seller' : 'admin');
      await expect(page.getByText('Audífonos 1', { exact: true })).toBeVisible();
      const search = page.getByRole('searchbox', { name: 'Buscar productos' });
      await search.fill('Audífonos');
      await expect.poll(() => visits).toContain('ilike.%Audífonos%#0');
      const next = page.getByRole('button', { name: 'Siguiente' });
      await next.click();
      await expect(page.getByText('Audífonos 26', { exact: true })).toBeVisible();
      await next.click();
      await expect(page.getByText('Audífonos 51', { exact: true })).toBeVisible();
      await expect(next).toHaveCount(0);
      await page.getByRole('link', { name: seller ? 'Audífonos 51' : 'Editar ficha', exact: true }).click();
      await expect(page).toHaveURL(/productos\/editar\?id=/);
      await page.goBack();
      await expect(search).toHaveValue('Audífonos');
      await expect(page.getByText('Audífonos 51', { exact: true })).toBeVisible();
      await expect(page.getByText('Página 3', { exact: true })).toBeVisible();
      expect(page.url()).not.toMatch(/Aud/);
      await search.fill('AUDIO_10%');
      await expect.poll(() => visits).toContain('ilike.%AUDIO\\_10\\%%#0');
      await expect(page.getByText('Página 1', { exact: true })).toBeVisible();
    },
  );
test('buscar más allá de la variante 500 no descarga toda la tienda al abrir ni repite las consultas por tecla', async ({
  page,
}) => {
  const windows: string[] = [];
  await page.route(api + 'product_variants?**', async (route) => {
    const params = new URL(route.request().url()).searchParams;
    expect(params.get('products.store_id')).toBe('eq.' + id);
    expect(params.get('stock')).toBe('not.is.null');
    const offset = Number(params.get('offset')),
      limit = Number(params.get('limit'));
    windows.push(offset + '-' + limit);
    const [original] = await (await route.fetch()).json();
    const rows = Array.from({ length: 507 }, (_, i) => ({
      ...original,
      id: rowId(1 + i),
      sku: 'SKU-' + (1 + i),
      title: i === 506 ? 'Versión Índigo' : 'Negro',
    }));
    return pageOf(route, rows.slice(offset, offset + limit), rows.length);
  });
  await start(page, '/vendedor/productos?tab=stock', 'seller');
  await expect(page.getByText('507 variantes')).toBeVisible();
  await expect(page.getByRole('spinbutton')).toHaveCount(25);
  expect(windows).toEqual(['0-25']);
  const search = page.getByRole('searchbox', { name: 'Buscar en inventario' });
  await search.fill('sku507');
  await expect(page.getByText('SKU-507', { exact: true })).toBeVisible();
  await expect(page.getByRole('spinbutton')).toHaveCount(1);
  await search.fill('audifonos indigo');
  await expect(page.getByText('1 variante', { exact: true })).toBeVisible();
  await expect(page.getByText('SKU-507', { exact: true })).toBeVisible();
  expect(windows).toEqual(['0-25', '0-200', '200-200', '400-200']);
  await search.fill('purpura');
  await expect(page.getByText('Sin coincidencias')).toBeVisible();
  await page.getByRole('button', { name: 'Ver todo el inventario' }).click();
  await expect(page.getByRole('tab', { name: 'Todo el inventario' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('button', { name: 'Quitar búsqueda' }).click();
  await expect(page.getByRole('spinbutton')).toHaveCount(25);
});
test('el borrador de inventario se conserva al filtrar y al intentar salir', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 668 });
  await start(page, '/vendedor/productos?tab=stock', 'seller');
  const field = page.getByRole('spinbutton', { name: /Inventario de/ });
  await field.fill('7');
  await page.getByRole('searchbox', { name: 'Buscar en inventario' }).fill('otro modelo');
  await expect(field).toHaveCount(0);
  await page.getByRole('button', { name: 'Ver cambios (1)' }).click();
  await expect(field).toHaveValue('7');
  await page.getByRole('tab', { name: 'Catálogo', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('¿Salir sin guardar?')).toBeVisible();
  await dialog.getByRole('button', { name: 'Seguir editando' }).click();
  await expect(field).toHaveValue('7');
  await page.getByRole('tab', { name: 'Catálogo', exact: true }).click();
  await dialog.getByRole('button', { name: 'Salir sin guardar', exact: true }).click();
  await expect(page.getByRole('link', { name: product })).toBeVisible();
  await page.getByRole('tab', { name: 'Inventario', exact: true }).click();
  await expect(field).toHaveValue('2');
});
test('inventario fija producto, cantidad y versión al guardar una vez', async ({ page }) => {
  let calls = 0;
  let changed = false;
  await page.route(api + 'product_variants?**', async (route) => {
    if (route.request().method() === 'GET') {
      const [original] = await (await route.fetch()).json();
      return pageOf(route, [{ ...original, stock: changed ? 1 : 2 }], 1);
    }
    if (route.request().method() !== 'PATCH') return route.fallback();
    calls++;
    const params = new URL(route.request().url()).searchParams;
    expect(params.get('product_id')).toBe('eq.' + id);
    expect(params.get('stock')).toBe('eq.2');
    expect(params.get('updated_at')).toMatch(/^eq\.\d{4}-/);
    expect(route.request().postDataJSON()).toEqual({ stock: 1 });
    changed = true;
    await route.fulfill({ status: 200, json: [{ id, stock: 1 }], headers: { 'access-control-allow-origin': origin } });
  });
  await start(page, '/admin/inventario', 'admin');
  const field = page.getByRole('spinbutton', { name: /Inventario de/ });
  await field.fill('1');
  await page.getByRole('button', { name: 'Guardar', exact: true }).dblclick();
  await expect(page.getByText('Inventario actualizado', { exact: true })).toBeVisible();
  await expect(field).toHaveValue('1');
  expect(calls).toBe(1);
});
