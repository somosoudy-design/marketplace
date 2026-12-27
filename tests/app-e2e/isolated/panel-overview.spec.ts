import { expect, test, type Page } from '@playwright/test';
import { fits, start, localPanelOnly } from './panel-local';
localPanelOnly();
const read = 'http://127.0.0.1:54831/rest/v1/';
const main = (p: Page) => p.locator('main');
const jump = (p: Page, name: RegExp) => main(p).getByRole('link', { name });
const button = (p: Page, name: string) => main(p).getByRole('button', { name, exact: true });
type AnyRow = Record<string, unknown>;
async function changeSummary(page: Page, role: 'admin' | 'seller', change: (r: AnyRow) => AnyRow | null) {
  await page.route(read + 'rpc/' + role + '_dashboard', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    const response = await route.fetch();
    return route.fulfill({ response, json: change(await response.json()) });
  });
}
function lookups(p: Page) {
  const journal: URL[] = [];
  p.on('request', (req) => {
    if (req.method() === 'GET' && req.url().startsWith(read)) journal.push(new URL(req.url()));
  });
  return (table: string, field: string) =>
    journal
      .filter((r) => r.pathname === '/rest/v1/' + table)
      .at(-1)
      ?.searchParams.get(field);
}
async function waitForSummary(page: Page) {
  await expect(main(page).getByText(/^Actualizado ·/)).toBeVisible();
}
for (const width of [320, 1280]) {
  test('Resumen de administración en ' + width + ' · el total de moderación abre ambos estados', async ({ page }) => {
    await page.setViewportSize({ width, height: 746 });
    const last = lookups(page);
    await changeSummary(page, 'admin', (d) => ({ ...d, products_pending: 2, claims_open: 3, claims_escalated: 1 }));
    await start(page, '/admin', 'admin');
    await waitForSummary(page);
    await expect(main(page).locator('li a').first()).toContainText('Reclamos abiertos');
    await expect(jump(page, /Reclamos abiertos/)).toContainText('1 escalado');
    await jump(page, /Productos por moderar/).click();
    await expect(page).toHaveURL(/productos\?tab=revision$/);
    await expect(main(page)).toContainText('Pendientes y en revisión');
    await expect.poll(() => last('products', 'moderation_status')).toBe('in.(pending,in_review)');
    await expect(jump(page, /Editar ficha/)).toBeVisible();
    await fits(page);
    await button(page, 'Ver por estado').click();
    await expect(page.getByRole('tab', { name: /Pendiente/ })).toHaveAttribute('aria-selected', 'true');
    await expect.poll(() => last('products', 'moderation_status')).toBe('eq.pending');
    await expect(page).not.toHaveURL(/revision/);
  });
  test(
    'Resumen de administración en ' + width + ' · pedidos activos y reembolsos usan filtros distintos',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 720 });
      const last = lookups(page);
      await start(page, '/admin', 'admin');
      await jump(page, /Pedidos en curso/).click();
      const order = page.getByRole('combobox', { name: 'Estado', exact: true });
      const pay = page.getByRole('combobox', { name: 'Pago', exact: true });
      await expect(order).toHaveValue('activos');
      await expect(pay).toHaveValue('');
      await expect.poll(() => last('orders', 'status')).toBe('in.(placed,in_progress)');
      await expect(main(page).getByRole('status').filter({ hasText: 'En curso' })).toBeVisible();
      await fits(page);
      await button(page, 'Limpiar filtros').click();
      await expect(page).not.toHaveURL(/estado=/);
      await expect(order).toHaveValue('');
      await page.goto('/admin');
      await jump(page, /Reembolsos pendientes/).click();
      await expect(pay).toHaveValue('refund_due');
      await expect(order).toHaveValue('');
      await expect.poll(() => last('orders', 'payment_status')).toBe('eq.refund_due');
      await expect(page.getByRole('searchbox', { name: 'Buscar pedido' })).toBeVisible();
      await page.getByRole('searchbox', { name: 'Buscar pedido' }).fill('P-10038');
      await expect.poll(() => last('orders', 'number')).toBe('ilike.%P-10038%');
      await expect(page).not.toHaveURL(/10038/);
      await button(page, 'Limpiar filtros').click();
      await expect(page).not.toHaveURL(/pago=/);
      await fits(page);
    },
  );
  test('Resumen de vendedor en ' + width + ' · abrir cada etapa, buscar y volver a todas', async ({ page }) => {
    await page.setViewportSize({ width, height: 715 });
    await page.route(read + 'rpc/seller_fulfillments', async (route) => {
      if (route.request().method() !== 'POST' || route.request().postDataJSON().p_scope !== 'open')
        return route.continue();
      const response = await route.fetch(),
        rows: AnyRow[] = await response.json();
      return route.fulfill({
        response,
        json: rows.map((row, i) => (i === 1 ? { ...row, status: 'dispatched' } : row)),
      });
    });
    await start(page, '/vendedor', 'seller');
    await jump(page, /Por preparar/).click();
    const choice = page.getByRole('combobox', { name: 'Etapa de entrega' });
    const order = (n: string) =>
      main(page)
        .getByText('Pedido ' + n, { exact: false })
        .first();
    await expect(choice).toHaveValue('prepare');
    await expect(order('P-10038')).toBeVisible();
    await expect(order('P-10044')).toHaveCount(0);
    await fits(page);
    await page.goto('/vendedor');
    await jump(page, /En camino/).click();
    await expect(choice).toHaveValue('transit');
    await expect(order('P-10044')).toBeVisible();
    await expect(order('P-10038')).toHaveCount(0);
    const search = page.getByRole('searchbox', { name: /Buscar pedido/ });
    await search.fill('P-10038');
    await expect(main(page)).toContainText('Sin coincidencias');
    await button(page, 'Ver todas las etapas').click();
    await expect(choice).toHaveValue('');
    await expect(order('P-10038')).toBeVisible();
    await expect(page).not.toHaveURL(/etapa=|10038/);
    await search.fill('');
    await choice.selectOption('transit');
    await expect(page).toHaveURL(/etapa=transit/);
    await page.getByRole('tab', { name: 'Cerrados' }).click();
    await expect(page).toHaveURL(/tab=done/);
    await expect(page).not.toHaveURL(/etapa=/);
    await expect(choice).toHaveCount(0);
    await expect(order('P-11059')).toBeVisible();
    await page.getByRole('tab', { name: 'En curso' }).click();
    await expect(choice).toHaveValue('');
    await expect(order('P-10038')).toBeVisible();
    await expect(order('P-10044')).toBeVisible();
    await fits(page);
  });
  test('Resumen de vendedor en ' + width + ' · abrir estado del catálogo y reclamos pendientes', async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const last = lookups(page);
    await start(page, '/vendedor', 'seller');
    await jump(page, /^Pendiente/).click();
    const choice = page.getByRole('combobox', { name: 'Estado del producto' });
    await expect(choice).toHaveValue('pending');
    await expect.poll(() => last('products', 'moderation_status')).toBe('eq.pending');
    await page.reload();
    await expect(choice).toHaveValue('pending');
    await choice.selectOption('published');
    await expect(page).not.toHaveURL(/estado=/);
    await expect.poll(() => last('products', 'moderation_status')).toBe('eq.published');
    await page.goto('/vendedor');
    await jump(page, /Reclamos por atender/).click();
    const state = page.getByRole('combobox', { name: 'Estado del reclamo' });
    await expect(state).toHaveValue('pendientes');
    await expect.poll(() => last('claims', 'status')).toBe('in.(open,escalated)');
    await state.selectOption('');
    await expect.poll(() => last('claims', 'status')).toBe('in.(open,seller_responded,escalated)');
    await expect(page).not.toHaveURL(/estado=/);
    await fits(page);
  });
}
for (const role of ['admin', 'seller'] as const) {
  const url = role === 'admin' ? '/admin' : '/vendedor';
  test(
    'Resumen · ' + role + ' recupera un fallo y nunca rellena montos ni conteos ausentes con cero',
    async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      let stage = 'partial';
      await changeSummary(page, role, (d) => {
        if (stage === 'partial')
          return {
            ...d,
            payments_pending: null,
            rate: { available: false, last: { rate: 999.94 } },
            collected_30d_usd: '',
            balance: {},
            products: undefined,
            to_prepare: NaN,
          };
        if (stage === 'error') return null;
        return d;
      });
      await start(page, url, role);
      const partial = main(page).getByText('Faltan datos del resumen');
      const link = jump(page, role === 'admin' ? /Pagos por verificar/ : /Por preparar/);
      await expect(partial).toBeVisible();
      await expect(link).toHaveAccessibleName(/Sin confirmar/);
      await expect(link).toContainText('—');
      await expect(main(page)).not.toContainText('NaN');
      if (role === 'admin') {
        await expect(main(page)).toContainText('No hay una tasa USD/VES válida');
        await expect(main(page)).not.toContainText('999,94');
      } else {
        await expect(jump(page, /^Publicado/)).toContainText('—');
        await expect(jump(page, /Saldo contable/)).not.toContainText('$0,00');
      }
      await fits(page);
      stage = 'ok';
      await button(page, 'Volver a consultar').click();
      await waitForSummary(page);
      await expect(partial).toHaveCount(0);
      await expect(link).toContainText('3');
      stage = 'error';
      await button(page, 'Actualizar').click();
      await expect(button(page, 'Reintentar')).toBeVisible();
      await expect(link).toHaveCount(0);
      await expect(main(page)).not.toContainText('USD');
      stage = 'ok';
      await button(page, 'Reintentar').click();
      await expect(link).toContainText('3');
      await expect(main(page)).not.toContainText('sin confirmar');
      await fits(page);
    },
  );
  test(
    'Resumen · ' + role + ' mantiene juntos los importes y la hora incluyendo pantallas angostas',
    async ({ page }) => {
      await changeSummary(page, role, (d) => ({
        ...d,
        sales_30d_usd: 984575236.65,
        gmv_30d_usd: 984575236.65,
        collected_30d_usd: 12726458.93,
        platform_revenue_usd: 8102896.81,
        seller_payable_usd: -56821874.05,
        claims_open: 160,
        claims_escalated: 35,
        orders_open: 2501,
        units_30d: 16725,
        balance: { available_usd: -25231487.91, scheduled_usd: 1254.35, pending_usd: 4178592.03 },
      }));
      await start(page, url, role);
      await waitForSummary(page);
      await expect(main(page)).toContainText('$984.575.236,65 USD');
      for (const width of [320, 375, 390, 440, 540, 768, 845, 1024, 1120, 1280, 1620]) {
        await page.setViewportSize({ width, height: 792 });
        await fits(page);
        const broken = await main(page)
          .locator('.overview-amount,.overview-head [role=status]')
          .evaluateAll((els) =>
            els.flatMap((el) => {
              const range = document.createRange();
              range.selectNodeContents(el);
              const rects = Array.from(range.getClientRects()).filter((r) => r.width > 1);
              const tops = new Set(rects.map((r) => Math.round(r.top)));
              return tops.size > 1 || rects.some((b) => b.right > innerWidth + 1 || b.left < -1)
                ? [(el.textContent || '').slice(0, 30)]
                : [];
            }),
          );
        expect(broken, 'ancho ' + width).toEqual([]);
      }
    },
  );
}
test('Resumen · el estado de avisos se recupera sin bloquear la administración', async ({ page }) => {
  let bad = true,
    calls = 0;
  await page.route(read + 'rpc/push_health', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    calls++;
    const response = await route.fetch();
    return route.fulfill({
      response,
      json: bad
        ? { devices: 0 }
        : {
            ...(await response.json()),
            rejected_24h: 2,
            failed_24h: 1,
            stuck: 2,
            credentials_error: '2026-11-10T12:17:00Z',
          },
    });
  });
  await start(page, '/admin', 'admin');
  await waitForSummary(page);
  await expect(jump(page, /Pagos por verificar/)).toBeVisible();
  await expect(button(page, 'Reintentar avisos')).toBeVisible();
  bad = false;
  await button(page, 'Reintentar avisos').click();
  const status = page.getByTestId('push-health');
  await expect(status).toContainText('Rechazados por el proveedor');
  await expect(status).toContainText('Credenciales de avisos rechazadas');
  await expect(status).toContainText('2 avisos sin enviar');
  const old = calls;
  await button(page, 'Actualizar').click();
  await expect.poll(() => calls).toBeGreaterThan(old);
  await fits(page);
});
test('Resumen · entrada directa sin filtro reconocido no aplica búsquedas ajenas', async ({ page }) => {
  await start(page, '/vendedor', 'seller');
  await page.goto('/vendedor/productos?estado=__proto__');
  await expect(page.getByRole('combobox', { name: 'Estado del producto' })).toHaveValue('');
  await page.goto('/vendedor/pedidos?etapa=entregar');
  await expect(page.getByLabel('Etapa de entrega')).toHaveValue('');
  await page.goto('/vendedor/reclamos?estado=resolved');
  await expect(page.getByLabel('Estado del reclamo')).toHaveValue('');
});
test('Resumen · el acceso a una nueva ficha recupera todos sus recursos de navegación', async ({ page }) => {
  const errors: string[] = [];
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (u.pathname.includes('/__next.') && r.status() >= 400) errors.push(u.pathname);
  });
  await start(page, '/vendedor', 'seller');
  await waitForSummary(page);
  await jump(page, /Por preparar/).click();
  await expect(page.getByLabel('Etapa de entrega')).toBeVisible();
  await page.goBack();
  await waitForSummary(page);
  await jump(page, /Nuevo producto/).click();
  await expect(page.getByRole('heading', { name: 'Nuevo producto', exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Nombre', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
