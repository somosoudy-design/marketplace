import { expect, test, type Page } from '@playwright/test';
import { localPanelOnly, start, fits, id } from './panel-local';
localPanelOnly();
const api = 'http://127.0.0.1:54831/rest/v1/';
const advance = api + 'rpc/update_cargo_batch',
  assign = api + 'rpc/assign_to_batch';
const lots = '/admin/envios',
  free = lots + '?tab=unassigned';
const second = '10000000-0000-4000-8000-000000000002';
const pick = '20000000-0000-4000-8000-000000000003';
const open = async (page: Page) => {
  await start(page, lots, 'admin');
  await page.getByRole('button', { name: 'Abrir lote MIA-26-A' }).click();
  return page.getByRole('dialog');
};
async function choose(page: Page) {
  await start(page, free, 'admin');
  await page.getByRole('checkbox', { name: 'Seleccionar P-10038 entrega 2' }).check();
  await page.getByRole('button', { name: 'Elegir lote (1)' }).click();
  const d = page.getByRole('dialog');
  await expect(d.getByText('MIA-26-A', { exact: true })).toBeVisible();
  await expect(d.getByRole('button', { name: 'Asignar entrega' })).toHaveCount(0);
  await d.getByRole('searchbox').fill('MAR');
  await expect(d.getByText('MIA-26-A', { exact: true })).toHaveCount(0);
  await d.getByRole('button', { name: /MAR-25/ }).click();
  return d;
}
for (const width of [320, 1280]) {
  test('lote, anticipo y nota visible con confirmación a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await page.emulateMedia({ colorScheme: width === 320 ? 'dark' : 'light' });
    const sent: unknown[] = [];
    await page.route(advance, async (route) => {
      sent.push(route.request().postDataJSON());
      await route.fulfill({
        json: {
          updated: 1,
          skipped: [{ fulfillment_id: '20000000-0000-4000-8000-000000000002', reason: 'payment_required' }],
        },
      });
    });
    const d = await open(page);
    const confirm = d.getByRole('button', { name: 'Avanzar lote' });
    const step = d.getByRole('combobox', { name: 'Avanzar a' });
    await expect(confirm).toBeDisabled();
    await expect(step).toHaveValue('');
    await step.selectOption('out_for_delivery');
    await expect(confirm).toBeDisabled();
    await expect(d.getByText(/Ninguna entrega/)).toBeVisible();
    await step.selectOption('customs');
    await expect(d.getByText('Avanza', { exact: true })).toHaveCount(1);
    await expect(d.getByText(/pendientes de anticipo/)).toBeVisible();
    await d.getByRole('checkbox').check();
    await d.getByText('Añadir nota para clientes').click();
    await d.getByRole('textbox').fill('  Llegó al país  ');
    await expect(confirm).toBeDisabled();
    await d.getByRole('checkbox').check();
    await fits(page);
    await confirm.click();
    await expect(d.getByText(/Avanzaron 1. Pendientes de pago 1/)).toBeVisible();
    await expect(d.getByRole('link', { name: /P-10042/ })).toHaveAttribute('href', '/admin/pedidos/ver?id=' + second);
    expect(sent).toEqual([{ p_batch_id: id, p_step: 'customs', p_note: 'Llegó al país' }]);
  });
  test('elegir lote por código sin preselección a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await page.emulateMedia({ colorScheme: width === 320 ? 'light' : 'dark' });
    const sent: unknown[] = [];
    let filtered = false;
    page.on('request', (r) => {
      if (!r.url().startsWith(api + 'fulfillments?')) return;
      const p = new URL(r.url()).searchParams;
      if (p.get('flow') === 'eq.import_order' && p.get('cargo_batch_id') === 'is.null' && p.get('limit') === '25')
        filtered = true;
    });
    await page.route(assign, async (route) => {
      sent.push(route.request().postDataJSON());
      await route.fulfill({ json: 1 });
    });
    const d = await choose(page);
    expect(filtered).toBe(true);
    await fits(page);
    await expect(d).toContainText('MAR-25');
    await expect(d).toContainText('P-10038');
    await d.getByRole('button', { name: 'Asignar entrega' }).click();
    await expect(d).toHaveCount(0);
    expect(sent).toEqual([{ p_batch_id: second, p_fulfillment_ids: [pick] }]);
  });
}
test('si otra persona asigna la entrega, no la mueve de lote', async ({ page }) => {
  const d = await choose(page);
  let sent = 0;
  await page.route(assign, (route) => {
    sent++;
    return route.abort();
  });
  await page.route(
    api + 'fulfillments?**',
    async (route) => {
      const res = await route.fetch();
      const rows = await res.json();
      await route.fulfill({ response: res, json: rows.map((r: object) => ({ ...r, cargo_batch_id: id })) });
    },
    { times: 1 },
  );
  await d.getByRole('button', { name: 'Asignar entrega' }).click();
  await expect(d.getByRole('alert')).toContainText('Los datos cambiaron');
  expect(sent).toBe(0);
});
test('si faltan entregas o el lote está vacío se evita avanzar', async ({ page }) => {
  await page.route(api + 'fulfillments?**', (route) =>
    route.fulfill({ json: [], headers: { 'content-range': '*/0', 'access-control-expose-headers': 'content-range' } }),
  );
  const d = await open(page);
  await expect(d.getByRole('button', { name: 'Avanzar lote' })).toHaveCount(0);
  await expect(d.getByRole('button', { name: /Reintentar/ })).toBeVisible();
  await d.getByRole('button', { name: 'Cerrar' }).click();
  await page.getByRole('button', { name: 'Abrir lote MAR-25' }).click();
  await expect(d).toContainText('Este lote aún está vacío');
  await expect(d.getByRole('button', { name: 'Avanzar lote' })).toHaveCount(0);
});
test('cambio de pago bloquea el avance aun si el número de entregas no cambia', async ({ page }) => {
  const d = await open(page);
  await d.getByRole('combobox').selectOption('customs');
  await d.getByRole('checkbox').check();
  let sent = 0;
  await page.route(advance, (route) => {
    sent++;
    return route.abort();
  });
  await page.route(
    api + 'fulfillments?**',
    async (route) => {
      const res = await route.fetch();
      const rows = await res.json();
      rows[0].orders.paid_usd = 45;
      await route.fulfill({ response: res, json: rows });
    },
    { times: 1 },
  );
  await d.getByRole('button', { name: 'Avanzar lote' }).click();
  await expect(d.getByRole('alert')).toContainText('Los datos cambiaron');
  expect(sent).toBe(0);
});
test('la pérdida de respuesta no vuelve a avanzar un grupo', async ({ page }) => {
  const d = await open(page);
  await d.getByRole('combobox').selectOption('customs');
  await d.getByRole('checkbox').check();
  let sent = 0;
  await page.route(advance, (route) => {
    sent++;
    return route.abort();
  });
  await d.getByRole('button', { name: 'Avanzar lote' }).click();
  await expect(d.getByRole('alert')).toContainText('comprobar el resultado');
  await expect(d.getByRole('button', { name: 'Avanzar lote' })).toHaveCount(0);
  expect(sent).toBe(1);
});
test('código repetido y campos vacíos nunca crean lotes', async ({ page }) => {
  await start(page, lots, 'admin');
  await page.getByRole('button', { name: 'Nuevo lote' }).click();
  const d = page.getByRole('dialog'),
    create = d.getByRole('button', { name: 'Crear lote' });
  await expect(create).toBeDisabled();
  await d.getByLabel('Código').fill('  mia-26-a  ');
  await create.click();
  await expect(d.getByRole('alert')).toContainText('Ya existe');
  await expect(create).toBeDisabled();
});

test('selección en dos páginas y consulta por pedido dentro de entregas activas', async ({ page }) => {
  const rows = Array.from({ length: 25 }, (_, i) => ({
    id: 'cargo-' + i,
    order_id: 'p' + i,
    seq: 1,
    flow: 'import_order',
    status: 'purchased',
    store_id: id,
    cargo_batch_id: null,
    created_at: '2026-06-01T12:00:00.000Z',
    eta_max_date: '2020-01-01',
    orders: { id: 'p' + i, number: 'REF-' + i, status: 'placed', payment_status: 'paid' },
  }));
  await page.route(api + 'fulfillments?**', async (route) => {
    const p = new URL(route.request().url()).searchParams;
    const startAt = Number(p.get('offset') ?? 0);
    const term = p.get('orders.number');
    const out = term ? rows.filter((r) => r.orders.number === term.slice(7, -1)) : rows;
    await route.fulfill({ json: out.slice(startAt, startAt + Number(p.get('limit'))) });
  });
  await start(page, free, 'admin');
  await page.getByRole('checkbox', { name: 'Seleccionar REF-0 entrega 1' }).check();
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Seleccionar REF-24 entrega 1' }).check();
  await expect(page.getByRole('button', { name: 'Elegir lote (2)' })).toBeVisible();
  await page.getByRole('button', { name: 'Anterior', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Seleccionar REF-0 entrega 1' })).toBeChecked();
  await page.getByRole('button', { name: 'Limpiar', exact: true }).click();
  await page.getByRole('tab', { name: 'En curso' }).click();
  await expect(page.getByRole('tab', { name: 'En curso', selected: true })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Entrega estimada' })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Buscar pedido' }).fill('REF-24');
  await expect(page.getByRole('link', { name: 'REF-24', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'REF-0', exact: true })).toHaveCount(0);
  await expect(page.getByText('Fecha superada')).toHaveCount(1);
  await fits(page);
});
