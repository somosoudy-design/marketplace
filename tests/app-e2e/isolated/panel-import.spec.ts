import { test, expect, type Page } from '@playwright/test';
import { PNG } from '../panel/helpers';
import { localPanelOnly, start, fits, id } from './panel-local';
import { fieldsInside } from './panel-controls';
localPanelOnly();
const base = 'http://127.0.0.1:54831',
  api = base + '/rest/v1/',
  endpoint = base + '/functions/v1/panel-api/import';
const url = 'https://example.com/catalogo/audifonos-de-prueba';
const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
async function edit(page: Page, width = 320) {
  await page.setViewportSize({ width, height: 740 });
  await start(page, '/admin/importar');
  await expect(page.getByRole('link', { name: 'Abrir ficha' })).toHaveAttribute('href', /editar\?id=.*&store=/);
  await click(page, 'Revisar');
  await expect(page.getByLabel('Nombre de la variante 1')).toHaveValue('Negro');
  await page.getByRole('combobox', { name: 'Categoría', exact: true }).selectOption(id);
  await page.getByLabel('Nuestro precio de venta (USD)').fill('27,30');
}
const review = (page: Page) => click(page, 'Crear producto en moderación');
const send = (page: Page) => click(page, 'Enviar a moderación');
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Revisar importación' });
for (const width of [320, 390, 660, 768, 1024, 1280])
  test('importar a ' + width + ' sin recortar variantes, precio ni acciones', async ({ page }) => {
    await edit(page, width);
    await fits(page);
    await fieldsInside(page, 'borrador');
    for (const name of ['Nombre', 'Precio', 'SKU'])
      expect((await page.getByLabel(name + ' de la variante 2').boundingBox())!.width).toBeGreaterThan(95);
    await click(page, 'Agregar variante');
    await expect(page.getByLabel('Nombre de la variante 3')).toBeFocused();
    await click(page, 'Quitar variante 3');
    await review(page);
    await expect(dialog(page)).toContainText('Sin guardar');
    await expect(dialog(page)).toContainText('Manual');
    await expect(dialog(page)).toContainText('AUD-02');
    await fieldsInside(page, 'confirmación');
    await fits(page);
    await click(page, 'Volver');
    await page.getByRole('button', { name: 'Cerrar', exact: true }).last().click();
    await expect(page.getByRole('button', { name: 'Salir sin guardar' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByLabel('Nuestro precio de venta (USD)')).toHaveValue('27,30');
  });
test('rechaza duplicados de SKU, cero, archivos inválidos e imágenes sin derechos', async ({ page }) => {
  await edit(page);
  const sku = page.getByLabel('SKU de la variante 2');
  await sku.fill('AUD-01');
  await review(page);
  await expect(sku).toBeFocused();
  await expect(page.getByText(/Este SKU ya aparece/)).toBeVisible();
  await sku.fill('AUD-02');
  const price = page.getByLabel('Precio de la variante 2');
  await price.fill('0');
  await review(page);
  await expect(price).toBeFocused();
  await price.fill('');
  const file = page.locator('input[type=file]');
  await file.setInputFiles({ name: 'archivo.png', mimeType: 'image/png', buffer: Buffer.from('no es una foto') });
  await expect(page.getByText(/No pudimos abrir una/)).toBeVisible();
  await file.setInputFiles({ name: 'imagen.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByLabel('Confirmo derechos de uso')).toBeVisible();
  await review(page);
  await expect(page.getByText(/Confirma los derechos de uso de cada imagen incluida/)).toBeVisible();
  await page.getByLabel('Confirmo derechos de uso').check();
  await review(page);
  await expect(dialog(page)).toContainText('1 con permiso');
  await click(page, 'Volver');
  await click(page, 'Quitar');
  await expect(page.getByLabel('Confirmo derechos de uso')).toHaveCount(0);
});
for (const mode of ['manual', 'cost', 'partial', 'recovered', 'changed', 'unknown', 'automatic', 'quote'] as const)
  test('revisión de importación y resultado ' + mode, async ({ page }) => {
    let calls = 0,
      charges = 0;
    const automatic = mode === 'automatic' || mode === 'quote';
    const cfg = {
      key: 'pricing.import',
      value: { markup_pct: 30, per_kg_usd: 10, fixed_usd: 2, round_to: 0.99, configured: true },
    };
    if (automatic) await page.route(api + 'app_settings?**', (route) => route.fulfill({ json: [cfg] }));
    await edit(page);
    const save = mode !== 'manual';
    if (automatic) await page.getByTestId('import-use-suggestion').click();
    if (save) await page.getByLabel('Guardar el costo en la ficha').check();
    if (automatic) await page.getByLabel('Actualizar el precio según el costo y las tasas').check();
    await review(page);
    await expect(dialog(page)).toBeVisible();
    if (mode === 'quote') await page.route(api + 'pricing_snapshots?**', (r) => r.fulfill({ json: [] }));
    await page.route(endpoint + '/publish', (route) => {
      calls++;
      const data = route.request().postDataJSON();
      expect(data.importId).toBe(id);
      expect(data.product.store_id).toBe(id);
      if (!automatic) expect(data.product.base_price_usd).toBe('27.30');
      expect(data.variants).toHaveLength(2);
      return mode === 'unknown' || mode === 'recovered' ? route.abort() : route.fulfill({ json: { productId: id } });
    });
    await page.route(api + 'url_imports?**', (r) => {
      const published = mode === 'changed' || (mode === 'recovered' && calls > 0);
      return r.fulfill({
        json: [
          {
            id,
            url,
            status: published ? 'published' : 'extracted',
            provider: 'generic',
            product_id: published ? id : null,
          },
        ],
      });
    });
    await page.route(api + 'product_variants?**', (r) => r.fulfill({ json: [{ id }, { id: id.slice(0, -1) + '2' }] }));
    await page.route(api + 'rpc/set_product_costs', (r) => {
      charges++;
      const body = r.request().postDataJSON();
      expect(body.p_costs.auto_price).toBe(automatic);
      expect(body.p_variant_costs).toHaveLength(2);
      expect(body.p_variant_costs[0].cost_usd).toBe(15.5);
      return mode === 'partial' ? r.abort() : r.fulfill({ json: {} });
    });
    await send(page);
    if (mode === 'changed' || mode === 'quote' || mode === 'unknown') {
      await expect(dialog(page)).toContainText(
        mode === 'unknown' ? 'No pudimos comprobar el resultado' : 'No se envió la ficha',
      );
      await expect(page.getByRole('button', { name: 'Enviar a moderación' })).toHaveCount(0);
      await click(page, 'Entendido');
      await expect(page.getByText('Borrador detenido')).toBeVisible();
    } else {
      await expect(
        page.getByText(
          mode === 'recovered' ? 'Esta importación ya tiene una ficha' : 'Producto creado y enviado a moderación',
        ),
      ).toBeVisible();
      await expect(page.getByRole('link', { name: 'Abrir ficha' }).first()).toHaveAttribute(
        'href',
        /editar\?id=.*&store=/,
      );
      if (mode === 'partial') await expect(page.getByText(/No pudimos confirmar el costo interno/)).toBeVisible();
      if (mode === 'automatic' || mode === 'cost')
        await expect(page.getByText(/El costo interno se guardó/)).toBeVisible();
    }
    expect(calls).toBe(Number(!['changed', 'quote'].includes(mode)));
    expect(charges).toBe(Number(['cost', 'partial', 'automatic'].includes(mode)));
    await fits(page);
  });
test('filtra, pagina, valida el origen e impide leer dos veces', async ({ page }) => {
  let reads = 0;
  await page.route(api + 'url_imports?**', (r) => {
    const query = new URL(r.request().url()).searchParams;
    const offset = Number(query.get('offset') ?? 0);
    const items = query.has('status')
      ? []
      : Array.from({ length: 24 }, (_, i) => ({
          id: String(i),
          url: url + i,
          provider: 'generic',
          status: 'manual_required',
          message: 'Importación ' + (i + 1),
          created_at: new Date().toISOString(),
        }));
    return r.fulfill({ json: items.slice(offset, offset + Number(query.get('limit') ?? 999)) });
  });
  await page.route(endpoint, (r) => {
    reads++;
    return r.fulfill({
      json: {
        import: { id, status: 'manual_required', url, provider: 'generic' },
        provider: { policy: 'manual', name: 'Ejemplo' },
      },
    });
  });
  await page.setViewportSize({ width: 320, height: 690 });
  await start(page, '/admin/importar');
  await click(page, 'Siguiente');
  await expect(page.getByText('Importación 24', { exact: true })).toBeVisible();
  await page.getByLabel('Estado de importación').selectOption('extracted');
  await expect(page.getByText('Sin importaciones en esta vista')).toBeVisible();
  const field = page.getByLabel('Enlace del producto');
  await field.fill('javascript:void(0)');
  await click(page, 'Leer página');
  expect(reads).toBe(0);
  await expect(page.getByText(/Usa un enlace público/)).toBeVisible();
  await field.fill(url);
  await page.locator('form:has(input[type=url])').evaluate((f) => {
    (f as HTMLFormElement).requestSubmit();
    (f as HTMLFormElement).requestSubmit();
  });
  await expect(page.getByText('Este sitio se carga a mano')).toBeVisible();
  expect(reads).toBe(1);
});
