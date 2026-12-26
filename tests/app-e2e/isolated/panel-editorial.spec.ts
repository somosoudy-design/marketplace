import { test, expect, type Page, type Route } from '@playwright/test';
import { start, localPanelOnly, id, origin, fits } from './panel-local';
import { fieldsInside } from './panel-controls';
localPanelOnly();
test.use({ timezoneId: 'Asia/Tokyo' });
const api = 'http://127.0.0.1:54831/rest/v1/';
const second = id.slice(0, -1) + '2';
const open = (page: Page) => start(page, '/admin/contenido');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const title = (page: Page) => page.getByRole('textbox', { name: 'Título', exact: true });
const dialog = (page: Page) => page.getByRole('dialog');
async function ready(page: Page, width = 320) {
  await page.setViewportSize({ width, height: 740 });
  await open(page);
  await expect(page.getByRole('heading', { name: 'Productos (2)' })).toBeVisible();
  await expect(page.getByLabel('Visible desde')).toHaveValue('2026-09-10T11:45');
  await expect(page.getByText('1 producto publicado · Activa')).toBeVisible();
}
async function json(r: Route, data: unknown[]) {
  return r.fulfill({
    json: data,
    headers: {
      'access-control-allow-origin': origin,
      'access-control-expose-headers': 'content-range',
      'content-range': '*/' + data.length,
    },
  });
}
for (const width of [320, 390, 768, 1120, 1280])
  test('editor de colecciones a ' + width + ' con horario de Caracas en otro huso', async ({ page }) => {
    await ready(page, width);
    await fits(page);
    await fieldsInside(page, 'contenido');
    const small = await page
      .locator('main button[aria-label]')
      .evaluateAll(
        (nodes) =>
          nodes
            .filter((el) => /^(Subir|Bajar|Quitar)/.test(el.getAttribute('aria-label') ?? ''))
            .filter((el) => el.getBoundingClientRect().width < 44 || el.getBoundingClientRect().height < 44).length,
      );
    expect(small).toBe(0);
    await button(page, 'Bajar colección Sonido en casa').click();
    await expect(page.getByRole('status').filter({ hasText: 'puesto 2 de 2' })).toBeAttached();
    await page.getByLabel('Visible hasta').fill('2026-09-10T11:30');
    await expect(page.getByText(/posterior al inicio/)).toBeVisible();
    const review = button(page, 'Revisar cambios');
    await expect(review).toBeDisabled();
    await page.getByLabel('Visible hasta').fill('2027-01-01T00:00');
    await review.click();
    await expect(dialog(page)).toContainText('01/01/2027 · 00:00');
    await expect(dialog(page).getByRole('listitem')).toHaveText(['Regalos de temporada', 'Sonido en casa']);
    await fieldsInside(page, 'orden');
    await fits(page);
    await button(page, 'Volver').click();
    await button(page, 'Regalos de temporada').click();
    await button(page, 'Seguir editando').click();
    await expect(title(page)).toHaveValue('Sonido en casa');
    await button(page, 'Descartar').click();
    await button(page, 'Salir sin guardar').click();
    await expect(review).toHaveCount(0);
    await button(page, 'Regalos de temporada').click();
    await expect(title(page)).toHaveValue('Regalos de temporada');
    await page.getByRole('switch', { name: 'Activar colección' }).click();
    await expect(page.getByText(/Agrega un producto publicado/)).toBeVisible();
    await expect(review).toBeDisabled();
  });
test('filtrar, agregar y quitar cambia solo el borrador, con acceso más allá de ocho resultados', async ({ page }) => {
  await ready(page);
  const calls: string[] = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET' && r.url().startsWith(api + 'collection')) calls.push(r.method());
  });
  await page.route(api + 'product_cards?**', (r) => {
    const q = new URL(r.request().url()).searchParams;
    if (!q.has('title')) return r.continue();
    const offset = Number(q.get('offset') ?? 0);
    const cards = Array.from({ length: 11 }, (_, i) => ({
      id: id.slice(0, -2) + String(i + 30),
      title: 'Altavoz de prueba ' + (i + 1),
      price_usd: 21,
      image_path: null,
      store_name: 'Ejemplo',
      moderation_status: 'published',
      store_status: 'active',
    }));
    return json(r, cards.slice(offset, offset + Number(q.get('limit') ?? 999)));
  });
  await page.getByRole('searchbox', { name: 'Buscar productos para agregar' }).fill('Altavoz');
  await button(page, 'Siguiente').click();
  const add = button(page, 'Agregar Altavoz de prueba 11');
  await add.click();
  await expect(button(page, 'Ya agregado · Altavoz de prueba 11')).toBeDisabled();
  await expect(page.getByRole('heading', { name: 'Productos (3)' })).toBeVisible();
  await button(page, 'Quitar Altavoz estéreo portátil de prueba').click();
  await button(page, 'Revisar cambios').click();
  await expect(dialog(page)).toContainText('Quitar de esta colección');
  await expect(dialog(page)).toContainText('Altavoz de prueba 11');
  expect(calls).toEqual([]);
  await fits(page);
});
for (const scenario of [
  'editar',
  'otra versión',
  'cambió producto',
  'sin respuesta',
  'eliminar',
  'crear',
  'crear sin respuesta',
  'parcial',
  'reordenar',
  'retirar',
])
  test('operación editorial · ' + scenario, async ({ page }) => {
    // An edit invalidates several queries. Let the loopback reads finish before closing their route handlers.
    let stage = false;
    const calls: {
      method: string;
      path: string;
      data: Record<string, unknown> | null;
      key: string | null;
      sort: string | null;
    }[] = [];
    let created: Record<string, unknown> | null = null;
    await page.route(api + 'collections?**', async (r) => {
      const req = r.request();
      const query = new URL(req.url()).searchParams;
      if (req.method() === 'GET') {
        if (query.has('id') && created) return json(r, [{ id: created.id, slug: created.slug }]);
        const result = await (await r.fetch({ maxRedirects: 0 })).json();
        if (created) result.push({ ...created, starts_at: null, ends_at: null, collection_products: [{ count: 0 }] });
        if (stage && scenario === 'otra versión') result[0].title = 'Otra selección';
        return json(r, result);
      }
      const data = req.postData() ? req.postDataJSON() : null;
      calls.push({ method: req.method(), path: 'collections', data, key: query.get('id'), sort: query.get('sort') });
      if (req.method() === 'POST') created = data;
      if (scenario === 'sin respuesta' || scenario === 'crear sin respuesta') return r.abort();
      return r.fulfill({ json: [{ id: req.method() === 'POST' ? data.id : query.get('id')?.slice(3) }] });
    });
    await page.route(api + 'collection_products?**', async (r) => {
      const req = r.request();
      const query = new URL(req.url()).searchParams;
      if (req.method() === 'GET') return r.continue();
      const data = req.postData() ? req.postDataJSON() : null;
      calls.push({
        method: req.method(),
        path: 'products',
        data,
        key: query.get('product_id'),
        sort: query.get('sort'),
      });
      if (scenario === 'parcial' && calls.length === 2) return r.abort();
      return r.fulfill({ json: [{ product_id: query.get('product_id')?.slice(3) ?? data.product_id }] });
    });
    await ready(page);
    if (scenario.startsWith('crear')) {
      await button(page, 'Nueva colección').click();
      await dialog(page).getByRole('textbox', { name: 'Título', exact: true }).fill('Ideas para regalar');
      await button(page, 'Crear oculta').click();
      await expect(dialog(page)).toHaveCount(0);
      await expect(title(page)).toHaveValue('Ideas para regalar');
      expect(calls).toHaveLength(1);
      expect(calls[0]?.data).toMatchObject({ title: 'Ideas para regalar', active: false, sort: 4 });
      await expect(page.getByRole('switch', { name: 'Activar colección' })).not.toBeChecked();
      return;
    }
    if (scenario === 'eliminar') {
      await button(page, 'Eliminar').click();
      await expect(dialog(page)).toContainText('Los productos seguirán en el catálogo');
      await button(page, 'Cancelar').click();
      expect(calls).toEqual([]);
      await button(page, 'Eliminar').click();
      await dialog(page).getByRole('button', { name: 'Eliminar', exact: true }).click();
      await expect(page.getByText(/Colección eliminada\./)).toBeVisible();
      await page.waitForLoadState('networkidle');
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({ method: 'DELETE', path: 'collections', key: 'eq.' + id, sort: 'eq.1' });
      return;
    }
    if (scenario === 'parcial') await button(page, 'Subir Altavoz estéreo portátil de prueba').click();
    else if (scenario === 'reordenar') await button(page, 'Bajar colección Sonido en casa').click();
    else if (scenario === 'retirar') await button(page, 'Quitar Altavoz estéreo portátil de prueba').click();
    else {
      await title(page).fill('Selección de invierno');
      await page.getByLabel('Visible hasta').fill('2027-01-01T00:00');
    }
    await button(page, 'Revisar cambios').click();
    if (scenario === 'cambió producto')
      await page.route(api + 'product_cards?**', async (r) => {
        const list = await (await r.fetch({ maxRedirects: 0 })).json();
        list[0].moderation_status = 'pending';
        return json(r, list);
      });
    expect(calls).toEqual([]);
    stage = true;
    await dialog(page).getByRole('button', { name: 'Guardar cambios' }).click();
    if (['sin respuesta', 'otra versión', 'cambió producto', 'parcial'].includes(scenario)) {
      await expect(dialog(page)).toContainText(
        scenario === 'parcial'
          ? 'Se confirmaron 1 de 2'
          : scenario === 'sin respuesta'
            ? 'No pudimos comprobar el resultado'
            : 'No se guardó esta propuesta',
      );
      await expect(button(page, 'Guardar cambios')).toHaveCount(0);
      await button(page, 'Entendido').click();
      await expect(title(page)).toBeDisabled();
      await button(page, 'Actualizar colección').click();
      await page.waitForLoadState('networkidle');
      expect(calls).toHaveLength(scenario === 'parcial' ? 2 : scenario === 'sin respuesta' ? 1 : 0);
    } else {
      await expect(page.getByText('Colección guardada.', { exact: true })).toBeVisible();
      await page.waitForLoadState('networkidle');
      if (scenario === 'editar') {
        expect(calls).toHaveLength(1);
        expect(calls[0]?.data).toEqual({ title: 'Selección de invierno', ends_at: '2027-01-01T04:00:00.000Z' });
      } else if (scenario === 'retirar') {
        expect(calls).toHaveLength(1);
        expect(calls[0]).toMatchObject({ method: 'DELETE', path: 'products', key: 'eq.' + second, sort: 'eq.4' });
      } else
        expect(calls.map((c) => [c.key, c.sort, c.data?.sort])).toEqual([
          ['eq.' + second, 'eq.3', 1],
          ['eq.' + id, 'eq.1', 3],
        ]);
    }
  });
