import { expect, test, type Page } from '@playwright/test';
import { fits, localPanelOnly, origin, start } from './panel-local';
import { directory } from './panel-directory';
import { localId } from './panel-accounts';

localPanelOnly();
const api = 'http://127.0.0.1:54831/rest/v1/';
const path = origin + '/admin/liquidaciones';
const headers = {
  'access-control-allow-origin': origin,
  'access-control-allow-methods': 'POST,GET,OPTIONS',
  'access-control-allow-headers': '*',
  'access-control-expose-headers': 'Content-Range',
};
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const summary = (p: Page) => p.getByRole('region', { name: 'Resumen del saldo' });
const search = (p: Page) => p.getByRole('searchbox', { name: 'Buscar tienda', exact: true });
async function ledger(page: Page, quantity = 34) {
  const dir = await directory(page, quantity + 1); // includes one platform store
  if (dir.stores[1]) dir.stores[1].name = dir.stores[0]!.name;
  const state = {
    dir,
    now: 0,
    peak: 0,
    ms: 40,
    wrong: '',
    paid: 0,
    invalidHistory: false,
    reads: [] as string[],
    writes: [] as string[],
    filters: [] as string[],
  };
  await page.route(api + '**', async (r) => {
    const request = r.request(),
      url = new URL(request.url()),
      rpc = url.pathname.split('/').at(-1)!,
      q = url.searchParams;
    if (
      !['seller_balance', 'payouts', 'create_payout', 'post_adjustment', 'mark_payout_paid', 'cancel_payout'].includes(
        rpc,
      )
    )
      return r.fallback();
    if (request.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    if (rpc === 'seller_balance') {
      const id = request.postDataJSON().p_store_id;
      state.reads.push(id);
      state.now++;
      state.peak = Math.max(state.peak, state.now);
      await pause(state.ms);
      state.now--;
      const json =
        state.wrong === id
          ? { available_usd: 45 }
          : {
              available_usd: id === dir.stores[0]!.id ? -5 : 10,
              scheduled_usd: 0,
              pending_usd: 0,
              paid_out_usd: state.paid,
              commissions_usd: 0,
            };
      return r.fulfill({ headers, json });
    }
    if (rpc === 'payouts') {
      const id = q.get('store_id')?.slice(3) || '';
      state.filters.push(id);
      const json = dir.stores
        .slice(0, 2)
        .map((s, i) => ({
          id: localId(i + 22),
          store_id: s.id,
          amount_usd: 1,
          status: i === 0 ? 'draft' : 'paid',
          method: 'efectivo',
          reference: 'PRUEBA-' + (i + 1),
          notes: 'Prueba ' + (i + 1),
          created_at: '2026-11-26T19:12:00Z',
          paid_at: i ? '2026-11-27T11:00:00Z' : null,
        }))
        .filter(
          (p) =>
            state.invalidHistory ||
            ((!id || p.store_id === id) && (!q.get('status') || p.status === q.get('status')!.slice(3))),
        );
      return r.fulfill({ headers, json });
    }
    state.writes.push(rpc);
    return r.fulfill({ status: 405, json: { message: 'prueba de solo lectura' }, headers });
  });
  return state;
}
for (const width of [320, 768, 1280]) {
  test(
    'Saldos en ' + width + ' · máximo cuatro lecturas, búsqueda, siguiente y vuelta sin confundir tiendas',
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 620 : 810 });
      const state = await ledger(page, 1023);
      await start(page, path, 'admin');
      await expect(page.getByRole('button', { name: /Programar pago a/ })).toHaveCount(12);
      expect(state.reads).toHaveLength(12);
      expect(state.peak).toBeLessThanOrEqual(4);
      expect(state.reads).not.toContain(state.dir.stores[2]!.id);
      await expect(summary(page)).toHaveCount(0);
      await expect(page.getByText('1–12 de 1023 tiendas')).toBeVisible();
      await expect(
        page.getByRole('button', { name: /Programar pago a Iluminación Valencia · prueba-1$/ }),
      ).toBeDisabled();
      await expect(
        page.getByRole('button', { name: /Programar pago a Iluminación Valencia · prueba-2$/ }),
      ).toBeEnabled();
      await fits(page);
      const nav = page.getByRole('navigation', { name: 'Páginas de saldos' });
      await nav.getByRole('button', { name: 'Siguiente' }).click();
      await expect(page.getByText('13–24 de 1023 tiendas')).toBeVisible();
      await expect(page.getByRole('region', { name: 'Saldos de tiendas' })).toBeFocused();
      await expect(page.getByRole('button', { name: /Programar pago a/ })).toHaveCount(12);
      expect(state.reads).toHaveLength(24);
      await search(page).fill('merida');
      await expect(page.getByRole('button', { name: /Programar pago a Tienda de los Andes Mérida/ })).toBeVisible();
      await expect(page.getByText('1 tienda', { exact: true })).toBeVisible();
      expect(state.reads).toHaveLength(25);
      await search(page).fill('https://mayami.app/tienda/prueba-1024?f=1');
      await expect(page.getByRole('button', { name: /Programar pago a Tienda de los Andes Mérida/ })).toBeVisible();
      for (const bad of ['#', '?prueba', 'https://mayami.app/tienda/']) {
        await search(page).fill(bad);
        await expect(page.getByText('No hay tiendas con ese nombre o enlace')).toBeVisible();
        await expect(page.getByRole('button', { name: /Programar pago a/ })).toHaveCount(0);
      }
      await search(page).fill('ninguna coincidencia');
      await expect(page.getByText('No hay tiendas con ese nombre o enlace')).toBeVisible();
      await button(page, 'Ver todas las tiendas').click();
      await expect(page.getByText('1–12 de 1023 tiendas')).toBeVisible();
      expect(state.peak).toBeLessThanOrEqual(4);
      expect(state.writes).toEqual([]);
      await fits(page);
    },
  );
  test(
    'Saldos en ' + width + ' · el historial muestra nombre y dirección, con filtro directo por tienda',
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 630 : 780 });
      const state = await ledger(page);
      await start(page, path, 'admin');
      const detail = page.getByRole('row').filter({ hasText: 'prueba-2' }).filter({ hasText: 'Desglose' });
      const breakdown = detail.locator('summary');
      await expect(breakdown).toHaveAccessibleName(/Desglose de Iluminación Valencia · prueba-2/);
      expect((await breakdown.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await breakdown.click();
      await fits(page);
      await detail.getByRole('button', { name: /Ver pagos de/ }).click();
      const history = page.getByRole('region', { name: 'Historial de pagos' });
      await expect(history).toBeFocused();
      await expect(history).toContainText('PRUEBA-2');
      await expect(history).not.toContainText('Prueba 1');
      await expect(history.getByRole('button', { name: /Tienda del historial.*prueba-2/ })).toBeVisible();
      expect(state.filters.at(-1)).toBe(state.dir.stores[1]!.id);
      await fits(page);
      await history.getByRole('combobox', { name: 'Estado de la liquidación' }).selectOption('draft');
      await expect(history).toContainText('No hay liquidaciones con este estado');
      await history.getByRole('button', { name: /Tienda del historial/ }).click();
      const dlg = page.getByRole('dialog');
      await dlg.getByRole('button', { name: /Iluminación Valencia.*prueba-1 / }).click();
      await expect(history.getByRole('combobox', { name: 'Estado de la liquidación' })).toHaveValue('');
      await expect(
        history.getByRole('button', { name: /Registrar pago a Iluminación Valencia · prueba-1/ }),
      ).toBeVisible();
      await expect(history).not.toContainText('PRUEBA-2');
      await button(page, 'Ver historial de pagos').click();
      await expect(history).toContainText('PRUEBA-2');
      await expect(history.getByRole('row').filter({ hasText: 'Iluminación Valencia' })).toHaveCount(2);
      expect(state.writes).toEqual([]);
      await fits(page);
    },
  );
}
for (const width of [320, 1280]) {
  test(
    'Saldo total para ' + width + ' · suma todas las tiendas aun con un filtro y caduca al revisar una operación',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      const s = await ledger(page, 34);
      await start(page, path, 'admin');
      await expect(page.getByRole('button', { name: /Programar pago a/ })).toHaveCount(12);
      const first = s.reads.length;
      await search(page).fill('prueba-2');
      await button(page, 'Calcular total').click();
      await expect(page.getByText(/Consultando saldos/)).toBeVisible();
      await fits(page);
      await expect(summary(page)).toContainText('330,00');
      await expect(summary(page)).toContainText('325,00');
      await expect(page.getByText(/Total de 34 tiendas/)).toBeVisible();
      expect(s.reads.length - first).toBeGreaterThanOrEqual(34);
      expect(s.peak).toBeLessThanOrEqual(4);
      await fits(page);
      s.paid = 1;
      await button(page, 'Actualizar total').click();
      await expect(summary(page)).toContainText('34,00');
      await page.getByRole('button', { name: /Programar pago a Iluminación Valencia · prueba-2$/ }).click();
      const dlg = page.getByRole('dialog');
      await expect(dlg).toContainText('prueba-2');
      await dlg.getByRole('button', { name: 'Volver', exact: true }).click();
      await expect(summary(page)).toHaveCount(0);
      await expect(button(page, 'Calcular total')).toBeVisible();
      expect(s.writes).toEqual([]);
    },
  );
  test('Saldo total para ' + width + ' · error intermedio, reintento y cierre sin total parcial', async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const s = await ledger(page);
    s.wrong = s.dir.stores[18]!.id;
    await start(page, path, 'admin');
    await expect(page.getByRole('button', { name: /Programar pago a/ })).toHaveCount(12);
    await button(page, 'Calcular total').click();
    await expect(page.getByText('Saldo total sin confirmar')).toBeVisible();
    await expect(summary(page)).toHaveCount(0);
    expect(s.reads.length).toBeLessThan(46);
    await fits(page);
    s.wrong = '';
    await button(page, 'Reintentar total').click();
    await expect(summary(page)).toContainText('330,00');
    await button(page, 'Ocultar total').click();
    await expect(summary(page)).toHaveCount(0);
    expect(s.writes).toEqual([]);
  });
  test('Saldo total para ' + width + ' · cancelar consulta evita iniciar el resto del directorio', async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const s = await ledger(page, 122);
    await start(page, path, 'admin');
    await expect(page.getByRole('button', { name: /Programar pago a/ })).toHaveCount(12);
    s.ms = 240;
    await button(page, 'Calcular total').click();
    await expect.poll(() => s.reads.length).toBeGreaterThan(12);
    await button(page, 'Cancelar consulta').click();
    await expect(button(page, 'Calcular total')).toBeVisible();
    await expect.poll(() => s.now).toBe(0);
    const reads = s.reads.length;
    expect(reads).toBeLessThan(40);
    await search(page).fill('Iluminacion');
    await expect(page.getByRole('button', { name: /Programar pago a/ })).toHaveCount(2);
    expect(s.reads).toHaveLength(reads);
    await expect(summary(page)).toHaveCount(0);
    expect(s.writes).toEqual([]);
  });
}
test('Un historial ajeno nunca muestra acciones si el servidor devuelve otra tienda', async ({ page }) => {
  const s = await ledger(page);
  await start(page, path, 'admin');
  await expect(page.getByRole('button', { name: /Programar pago a/ })).toHaveCount(12);
  s.invalidHistory = true;
  const detail = page.getByRole('row').filter({ hasText: 'prueba-2' }).filter({ hasText: 'Desglose' });
  await detail.locator('summary').click();
  await detail.getByRole('button', { name: /Ver pagos de/ }).click();
  const region = page.getByRole('region', { name: 'Historial de pagos' });
  await expect(region.getByText('No pudimos cargar esta información')).toBeVisible({ timeout: 12000 });
  await expect(region.getByRole('button', { name: /Registrar pago a|Anular liquidación de/ })).toHaveCount(0);
  s.invalidHistory = false;
  await region.getByRole('button', { name: 'Reintentar' }).click();
  await expect(region).toContainText('PRUEBA-2');
  await expect(region).not.toContainText('Prueba 1');
  expect(s.writes).toEqual([]);
});
async function memberships(page: Page, count: number) {
  const s = await ledger(page, count - 1);
  const all = s.dir.stores.map((row) => ({ store_id: row.id }));
  const view = {
    s,
    all,
    offsets: [] as number[],
    parts: [] as number[],
    urls: [] as number[],
    omit: false,
    inconsistent: false,
  };
  await page.route(api + 'store_members?**', async (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    const q = new URL(r.request().url()).searchParams;
    if (!q.has('user_id')) return r.fallback();
    const offset = Number(q.get('offset') || 0),
      limit = Number(q.get('limit') || 1000);
    view.offsets.push(offset);
    const part = all.slice(offset, offset + limit);
    return r.fulfill({
      json: part,
      headers: {
        ...headers,
        'content-range':
          offset + '-' + (offset + part.length - 1) + '/' + (all.length + Number(view.inconsistent && offset > 0)),
      },
    });
  });
  await page.route(api + 'stores?**', async (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    const url = new URL(r.request().url()),
      target = url.searchParams.get('id');
    if (!target?.startsWith('in.')) return r.fallback();
    const ids = target.slice(4, -1).split(',');
    view.parts.push(ids.length);
    view.urls.push(url.href.length);
    const rows = s.dir.stores.filter((row) => ids.includes(row.id)).reverse();
    if (view.omit) rows.pop();
    return r.fulfill({ json: rows, headers });
  });
  return view;
}
for (const width of [320, 1280]) {
  test(
    'Cuentas de vendedor en ' + width + ' · selección más allá de mil tiendas sin consultas largas',
    async ({ page }) => {
      const n = 1024;
      await page.setViewportSize({ width, height: 728 });
      const v = await memberships(page, n);
      const last = v.s.dir.stores.at(-1)!;
      await start(page, origin + '/vendedor/balance', 'seller');
      await expect(summary(page)).toBeVisible({ timeout: 15000 });
      expect(v.offsets).toEqual([0, 250, 500, 750, 1000]);
      expect(Math.max(...v.parts)).toBe(40);
      expect(Math.max(...v.urls)).toBeLessThan(2000);
      expect(v.parts.reduce((x, y) => x + y, 0)).toBe(n);
      if (width < 1024) await button(page, 'Menú').click();
      const trigger = page.getByRole('button', { name: /^Tienda · / });
      await trigger.click();
      const picker = page.getByRole('dialog', { name: 'Elegir tienda' });
      await picker.getByRole('searchbox', { name: 'Buscar una tienda' }).fill('merida');
      await picker.getByRole('button', { name: /Tienda de los Andes/ }).click();
      await expect(trigger).toHaveAccessibleName(/Tienda de los Andes Mérida/);
      if (width < 1024) await button(page, 'Cerrar menú').click();
      await expect(page.locator('main')).toContainText(last.name);
      await expect.poll(() => v.s.reads.at(-1)).toBe(last.id);
      await expect.poll(() => v.s.filters.at(-1)).toBe(last.id);
      await page.reload();
      await expect(page.locator('main')).toContainText(last.name);
      await fits(page);
      expect(v.s.writes).toEqual([]);
    },
  );
}
test('Cuentas de vendedor · una lista vacía permite actualizar accesos sin salir', async ({ page }) => {
  const empty = await memberships(page, 1);
  empty.omit = true;
  await start(page, origin + '/vendedor/balance', 'seller');
  await expect(page.getByText('No hay una tienda disponible')).toBeVisible();
  await expect(summary(page)).toHaveCount(0);
  expect(empty.s.reads).toEqual([]);
  empty.omit = false;
  await button(page, 'Actualizar accesos').click();
  await expect(summary(page)).toBeVisible();
  expect(empty.s.reads).toHaveLength(1);
  expect(empty.s.writes).toEqual([]);
});
test('Cuentas de vendedor · si la lista es parcial permite reintentar sin cambiar de tienda', async ({ page }) => {
  const v = await memberships(page, 3);
  v.omit = true;
  await start(page, origin + '/vendedor/balance', 'seller');
  await expect(page.getByText('No pudimos cargar esta información')).toBeVisible({ timeout: 15000 });
  await expect(summary(page)).toHaveCount(0);
  expect(v.s.reads).toEqual([]);
  v.omit = false;
  await button(page, 'Reintentar').click();
  await expect(summary(page)).toBeVisible();
  expect(v.s.reads).toHaveLength(1);
});
test('Cuentas de vendedor · si cambia el total de accesos no se muestran saldos parciales', async ({ page }) => {
  const v = await memberships(page, 251);
  v.inconsistent = true;
  await page.goto(origin + '/vendedor/balance');
  await page.getByLabel('Correo', { exact: true }).fill('seller@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('LocalFixture-26');
  await button(page, 'Entrar').click();
  await expect(page.getByRole('heading', { name: 'No pudimos comprobar tu acceso' })).toBeVisible({ timeout: 15000 });
  await expect(summary(page)).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toHaveCount(0);
  expect(v.parts).toEqual([]);
  expect(v.s.reads).toEqual([]);
  v.inconsistent = false;
  await button(page, 'Volver a intentar').click();
  await expect(summary(page)).toBeVisible({ timeout: 10000 });
  await expect(page).toHaveURL(/\/vendedor\/balance$/);
  expect(v.offsets.slice(-2)).toEqual([0, 250]);
  expect(v.parts.reduce((x, y) => x + y, 0)).toBe(251);
  expect(v.s.reads).toHaveLength(1);
  expect(v.s.writes).toEqual([]);
});
