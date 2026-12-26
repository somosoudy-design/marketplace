import { expect, test } from '@playwright/test';
import { fits, localPanelOnly, start, origin } from './panel-local';
import { fieldsInside } from './panel-controls';
const api = 'http://127.0.0.1:54831/rest/v1/';
const url = '/admin/auditoria';
localPanelOnly();
for (const width of [320, 768, 1280])
  test('auditoría bajo demanda sin precargar información privada a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 650 });
    let detailed = 0;
    const filters: string[] = [];
    await page.route(api + 'audit_log?**', (r) => {
      const params = new URL(r.request().url()).searchParams;
      const selection = params.get('select')?.split(',') ?? [];
      expect(selection).not.toContain('*');
      if (selection.includes('data')) {
        expect(params.get('id')).toBe('eq.704');
        detailed++;
      } else filters.push(params.get('action') || '');
      return r.fallback();
    });
    await start(page, url, 'admin');
    const view = page.getByRole('button', { name: 'Ver detalle del registro 704' });
    await expect(view).toBeVisible();
    expect(detailed).toBe(0);
    await expect(page.getByText('Referencia privada de ejemplo', { exact: false })).toHaveCount(0);
    await fieldsInside(page, url);
    await fits(page);
    await view.click();
    const dlg = page.getByRole('dialog', { name: 'Registro 704', exact: true });
    await expect(dlg.getByText('Datos de cobro', { exact: true })).toBeVisible();
    await expect(dlg).not.toContainText('Ejemplo privado');
    await expect(dlg).not.toContainText('Referencia privada de ejemplo');
    await expect(dlg).not.toContainText('Cambio oculto del ejemplo');
    await expect(dlg).toContainText('1,25');
    await expect(dlg).toContainText('Antes · No');
    expect(detailed).toBe(1);
    await fits(page);
    await fieldsInside(page, url);
    await page.keyboard.press('Escape');
    await expect(dlg).toHaveCount(0);
    if (width === 1280) await expect(view).toBeFocused();
    await page.getByLabel('Área', { exact: true }).selectOption({ label: 'Productos' });
    await expect(view).toHaveCount(0);
    const action = page.getByLabel('Acción', { exact: true });
    await action.fill('Moderacion');
    await expect.poll(() => filters).toContain('ilike.%moderate%');
    await expect(page.getByRole('button', { name: 'Ver detalle del registro 703' })).toBeVisible();
    await page.getByRole('button', { name: 'Fechas' }).click();
    await page.getByLabel('Desde', { exact: true }).fill('2026-11-20');
    await page.getByLabel('Hasta', { exact: true }).fill('2026-11-10');
    await expect(page.getByText('Elige la misma fecha o una posterior.')).toBeVisible();
    await fieldsInside(page, url);
    await page.getByRole('button', { name: 'Limpiar filtros' }).click();
    await expect(view).toBeVisible();
    expect(detailed).toBe(1);
  });
test('el historial sigue por identificador al llegar nuevos eventos', async ({ page }) => {
  const cursors: string[] = [];
  await page.route(api + 'audit_log?**', async (r) => {
    const params = new URL(r.request().url()).searchParams;
    expect(params.get('limit')).toBe('26');
    const before = Number(params.get('id')?.slice(3) ?? 705);
    cursors.push(String(before));
    const base = new URL(r.request().url());
    base.searchParams.delete('id');
    const [sample] = await (await r.fetch({ url: base.href })).json();
    const rows = Array.from({ length: Math.min(26, before - 654) }, (_, i) => ({
      ...sample,
      id: before - i - 1,
      actor_id: null,
      actor_role: 'system',
    }));
    return r.fulfill({ headers: { 'access-control-allow-origin': origin }, json: rows });
  });
  await start(page, url, 'admin');
  const next = page.getByRole('button', { name: 'Siguiente' });
  await expect(page.getByRole('button', { name: /Ver detalle del registro/ })).toHaveCount(25);
  await next.click();
  await expect(page.getByText('Página 2', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ver detalle del registro 679' })).toBeVisible();
  await next.click();
  await expect(page.getByRole('button', { name: 'Ver detalle del registro 654' })).toBeVisible();
  await expect(next).toHaveCount(0);
  expect(cursors).toEqual(['705', '680', '655']);
  await page.getByRole('button', { name: 'Anterior' }).click();
  await expect(page.getByRole('button', { name: 'Ver detalle del registro 679' })).toBeVisible();
});
test('un detalle de otro evento no sustituye al solicitado', async ({ page }) => {
  await page.route(api + 'audit_log?**', async (r) => {
    if (!new URL(r.request().url()).searchParams.has('id')) return r.fallback();
    const [row] = await (await r.fetch()).json();
    return r.fulfill({
      headers: { 'access-control-allow-origin': origin },
      json: [{ ...row, id: 12, data: { fee_pct: 19.99 } }],
    });
  });
  await start(page, url, 'admin');
  await page.getByRole('button', { name: 'Ver detalle del registro 704' }).click();
  const dlg = page.getByRole('dialog', { name: 'Registro 704' });
  await expect(dlg.getByRole('button', { name: 'Reintentar' })).toBeVisible({ timeout: 9000 });
  await expect(dlg).not.toContainText('19,99');
});
