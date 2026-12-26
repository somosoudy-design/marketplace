import { expect, test, type Page } from '@playwright/test';
import { localPanelOnly, start, fits, id } from './panel-local';
localPanelOnly();
const api = 'http://127.0.0.1:54831/rest/v1/';
const claim = '10000000-0000-4000-8000-000000000080';
async function openCase(page: Page, role = 'admin') {
  await start(page, role === 'admin' ? '/admin/reclamos' : '/vendedor/reclamos', role);
  await page.getByRole('button', { name: 'Abrir reclamo R-9200' }).click();
  await expect(page.getByRole('dialog').getByText('Estamos revisando la entrega con el almacén.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Responder', exact: true })).toBeEnabled();
}
const controls = { actor_role: 'admin', enabled: true, blocked: true, own_block: false };
for (const width of [320, 1280]) {
  test('reclamos · número, estado, pedido y vuelta a la lista a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await start(page, '/admin/reclamos', 'admin');
    const search = page.getByRole('searchbox', { name: 'Buscar por reclamo o pedido' });
    await expect(page.getByRole('button', { name: /Abrir reclamo R/ })).toHaveCount(3);
    await search.fill('9201');
    await expect(page.getByRole('button', { name: /Abrir reclamo R/ })).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Abrir reclamo R-9201' })).toBeVisible();
    await search.fill('P-10038');
    await expect(page.getByRole('button', { name: /Abrir reclamo R/ })).toHaveCount(3);
    await page.getByLabel('Estado del reclamo').selectOption('escalated');
    await expect(page.getByRole('button', { name: /Abrir reclamo R/ })).toHaveCount(1);
    await page.getByRole('button', { name: 'Abrir reclamo R-9200' }).click();
    await expect(page.getByRole('link', { name: 'Ver pedido P-10038' })).toHaveAttribute(
      'href',
      '/admin/pedidos/ver?id=' + id,
    );
    await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
    await page.getByRole('tab', { name: 'Cerrados' }).click();
    await page.getByRole('button', { name: 'Abrir reclamo R-9203' }).click();
    await expect(page.getByText('Se revisaron las fotos y el estado de la entrega.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cerrar caso' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Responder' })).toHaveCount(0);
    await fits(page);
    expect(page.url()).not.toContain('10038');
  });
  test('reclamos · bloqueo, destinatarios y protección del borrador a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    const writes: unknown[] = [];
    await page.route(api + 'rpc/claim_ugc_status', (route) => route.fulfill({ json: controls }));
    await page.route(api + 'rpc/post_claim_admin_message', (route) => {
      writes.push(route.request().postDataJSON());
      return route.fulfill({ json: null });
    });
    await openCase(page);
    await page.getByRole('button', { name: 'Responder', exact: true }).click();
    await page.getByRole('textbox', { name: 'Mensaje', exact: true }).fill('Te escribimos en privado.');
    await expect(page.getByRole('button', { name: 'Enviar mensaje' })).toBeDisabled();
    const selector = page.getByLabel('Quién recibe el mensaje');
    await expect(selector.locator('option')).toHaveCount(3);
    await expect(selector.locator('option[value="participants"]')).toHaveCount(0);
    await selector.selectOption('buyer_admin');
    await page.keyboard.press('Escape');
    await expect(page.getByText('Hay un borrador sin enviar')).toBeVisible();
    await page.getByRole('button', { name: 'Seguir aquí' }).click();
    await expect(page.getByRole('textbox', { name: 'Mensaje', exact: true })).toHaveValue('Te escribimos en privado.');
    await fits(page);
    await page.getByRole('button', { name: 'Enviar mensaje' }).click();
    await expect(page.getByText('Mensaje enviado', { exact: true })).toBeVisible();
    expect(writes).toEqual([{ p_claim_id: claim, p_body: 'Te escribimos en privado.', p_audience: 'buyer_admin' }]);
  });
  test('reclamos · la tienda solo responde, sin cerrar ni moderar a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    const writes: unknown[] = [];
    await page.route(api + 'rpc/post_claim_message', (route) => {
      writes.push(route.request().postDataJSON());
      return route.fulfill({ json: null });
    });
    let statusReads = 0;
    page.on('request', (request) => {
      if (request.url() === api + 'rpc/claim_ugc_status') statusReads++;
    });
    await openCase(page, 'seller');
    await expect(page.getByRole('button', { name: 'Cerrar caso' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Moderar mensaje' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Responder', exact: true }).click();
    await expect(page.getByLabel('Quién recibe el mensaje')).toHaveCount(0);
    await page.getByRole('textbox', { name: 'Mensaje', exact: true }).fill('Estamos consultando el despacho.');
    await fits(page);
    await page.getByRole('button', { name: 'Enviar mensaje' }).click();
    await expect(page.getByText('Mensaje enviado', { exact: true })).toBeVisible();
    expect(statusReads).toBeLessThanOrEqual(4);
    expect(writes).toEqual([{ p_claim_id: claim, p_body: 'Estamos consultando el despacho.' }]);
  });
  test('reclamos · resolución sin preselección ni reenvío por fallo de red a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    const writes: unknown[] = [];
    await page.route(api + 'rpc/resolve_claim', (route) => {
      writes.push(route.request().postDataJSON());
      return route.abort();
    });
    await openCase(page);
    await page.getByRole('button', { name: 'Cerrar caso' }).click();
    await expect(page.getByRole('button', { name: 'Confirmar cierre' })).toBeDisabled();
    await page.getByLabel('Resultado del reclamo').selectOption('resolved');
    await expect(page.getByRole('button', { name: 'Cerrar como resuelto' })).toBeDisabled();
    await page.getByRole('textbox', { name: 'Resolución', exact: true }).fill('Entregamos la pieza.');
    await fits(page);
    await page.getByRole('button', { name: 'Cerrar como resuelto' }).click();
    await expect(page.getByText(/No se pudo confirmar el resultado/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cerrar como resuelto' })).toHaveCount(0);
    await expect(page.getByRole('textbox', { name: 'Resolución', exact: true })).toHaveValue('Entregamos la pieza.');
    expect(writes).toEqual([{ p_claim_id: claim, p_status: 'resolved', p_resolution: 'Entregamos la pieza.' }]);
  });
}
for (const change of ['reclamo', 'conversación', 'destinatarios']) {
  test('reclamos · evita el cierre si cambia ' + change, async ({ page }) => {
    let writes = 0;
    await page.route(api + 'rpc/resolve_claim', (route) => {
      writes++;
      return route.fulfill({ json: null });
    });
    await openCase(page);
    await page.getByRole('button', { name: 'Cerrar caso' }).click();
    await page.getByLabel('Resultado del reclamo').selectOption('rejected');
    await page.getByRole('textbox', { name: 'Resolución', exact: true }).fill('Se comprobó la entrega.');
    if (change === 'reclamo')
      await page.route(api + 'claims?**', (route) => {
        const url = new URL(route.request().url());
        if (url.searchParams.get('id') !== 'eq.' + claim) return route.fallback();
        return route.fulfill({
          json: [
            {
              id: claim,
              store_id: id,
              order_id: id,
              fulfillment_id: id,
              buyer_id: id,
              status: 'resolved',
              updated_at: '2030-01-01T09:00:00Z',
              resolution: 'Atendido',
            },
          ],
        });
      });
    if (change === 'conversación')
      await page.route(api + 'claim_messages?**', (route) =>
        route.fulfill({
          json: [{ id: 43, body: 'Nuevo mensaje', author_role: 'buyer' }],
          headers: { 'Content-Range': '0-0/1', 'Access-Control-Expose-Headers': 'Content-Range' },
        }),
      );
    if (change === 'destinatarios')
      await page.route(api + 'rpc/claim_ugc_status', (route) => route.fulfill({ json: controls }));
    await page.getByRole('button', { name: 'Cerrar sin lugar' }).click();
    await expect(page.getByText(/reclamo o la conversación cambiaron/i)).toBeVisible();
    expect(writes).toBe(0);
  });
}
test('reclamos · sigue disponible el caso 201 y se puede volver desde una página vacía', async ({ page }) => {
  await page.route(api + 'claims?**', (route) => {
    const url = new URL(route.request().url());
    const from = Number(url.searchParams.get('offset'));
    const size = Number(url.searchParams.get('limit'));
    const rows = Array.from({ length: 201 }, (_, i) => ({
      id: String(i),
      number: 'R-' + (1000 + i),
      status: 'open',
      reason: 'damaged',
      created_at: '2026-12-01T00:00:00Z',
    }));
    return route.fulfill({ json: rows.slice(from, from + size) });
  });
  await start(page, '/vendedor/reclamos', 'seller');
  for (let n = 1; n <= 8; n++) {
    await expect(page.getByRole('button', { name: 'Abrir reclamo R-' + (1000 + (n - 1) * 25) })).toBeVisible();
    await page.getByRole('button', { name: 'Siguiente' }).click();
  }
  await expect(page.getByRole('button', { name: 'Abrir reclamo R-1200' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Siguiente' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Anterior' }).click();
  await expect(page.getByRole('button', { name: 'Abrir reclamo R-1175' })).toBeVisible();
});

test('reclamos · moderación exige leer evidencia vigente y elegir una decisión', async ({ page }) => {
  let reviews = 0,
    writes = 0;
  const report = {
    id: 'local-1',
    claim_id: claim,
    message_id: 41,
    detail: 'Revisen esto.',
    created_at: '2026-12-23T14:00:00.000Z',
    status: 'open',
    reason: 'other',
    decision: null,
    resolution_note: null,
  };
  await page.route(api + 'rpc/claim_ugc_reports', (route) => route.fulfill({ json: { total: 1, items: [report] } }));
  await page.route(api + 'rpc/claim_ugc_message_evidence', (route) =>
    route.fulfill({
      json: {
        id: 41,
        claim_id: claim,
        body: 'Ejemplo local con una consulta de entrega.',
        hidden: false,
        audience: 'participants',
        content_version: 1,
        fingerprint: String(++reviews),
      },
    }),
  );
  await page.route(api + 'rpc/claim_ugc_resolve_report', (route) => {
    writes++;
    return route.fulfill({ json: null });
  });
  await start(page, '/admin/reclamos', 'admin');
  await page.getByRole('button', { name: 'Revisar', exact: true }).click();
  await expect(page.getByText('Ejemplo local con una consulta de entrega.')).toBeVisible();
  const save = page.getByRole('button', { name: 'Registrar decisión' });
  await page.getByRole('textbox', { name: 'Motivo de la decisión' }).fill('Motivo privado de ejemplo.');
  await expect(save).toBeDisabled();
  await page.getByRole('combobox', { name: 'Decisión', exact: true }).selectOption('hide_message');
  await save.click();
  await expect(page.getByText(/Comprueba el estado actualizado/)).toBeVisible();
  await expect(save).toBeDisabled();
  expect(writes).toBe(0);
});
test('reclamos · la identidad de tienda y la de administración no se intercambian', async ({ page }) => {
  await page.route(api + 'rpc/claim_ugc_status', (route) => route.fulfill({ json: controls }));
  await start(page, '/vendedor/reclamos', 'seller');
  await page.getByRole('button', { name: 'Abrir reclamo R-9200' }).click();
  await expect(page.getByText(/El rol de tu cuenta/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Responder$|^Cerrar caso$|^Moderar mensaje$/ })).toHaveCount(0);
});

test('reclamos · la tienda no copia el mensaje inicial ni un mensaje dirigido solo al cliente', async ({ page }) => {
  const messages = [
    {
      id: 41,
      author_role: 'buyer',
      created_at: '2026-12-20T12:00:00Z',
      body: 'Solo debe leerlo el cliente.',
      audience: 'buyer_admin',
      hidden: false,
    },
    {
      id: 42,
      author_role: 'buyer',
      created_at: '2026-12-20T12:01:00Z',
      body: 'Mensaje oculto de prueba',
      audience: 'participants',
      hidden: true,
    },
    {
      id: 43,
      author_role: 'admin',
      created_at: '2026-12-20T12:02:00Z',
      body: 'Indicación para la tienda',
      audience: 'store_admin',
      hidden: false,
    },
  ];
  await page.route(api + 'claim_messages?**', (route) =>
    route.fulfill({
      json: messages,
      headers: { 'Content-Range': '0-2/3', 'Access-Control-Expose-Headers': 'Content-Range' },
    }),
  );
  await start(page, '/vendedor/reclamos', 'seller');
  await page.getByRole('button', { name: 'Abrir reclamo R-9200' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Indicación para la tienda')).toBeVisible();
  await expect(dialog.getByText(/Solo debe leerlo|Mensaje oculto de prueba|El empaque llegó/)).toHaveCount(0);
  await expect(dialog.getByText('Mensaje retirado por moderación')).toBeVisible();
});
