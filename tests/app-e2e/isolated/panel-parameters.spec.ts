import { test, expect } from '@playwright/test';
import { start, origin, localPanelOnly, fits } from './panel-local';
localPanelOnly();
const rest = 'http://127.0.0.1:54831/rest/v1/';
const pagePath = '/admin/configuracion?tab=settings';
const headers = { 'access-control-allow-origin': origin, 'access-control-expose-headers': 'content-range' };
for (const width of [320, 1280])
  test('parámetros, navegación y conservación de valores · ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await start(page, pagePath, 'admin');
    const jump = page.getByRole('combobox', { name: 'Ir a un grupo' });
    await jump.selectOption('gap');
    await expect(page.getByRole('heading', { name: 'Brecha del día', exact: true })).toBeInViewport();
    await page.getByTestId('setting-valid').fill('20');
    await expect(page.getByText('La vigencia debe superar el intervalo de actualización.')).toBeVisible();
    await expect(page.getByTestId('settings-save-gap')).toBeDisabled();
    await page.getByTestId('settings-gap').getByRole('button', { name: 'Descartar' }).click();
    await jump.selectOption('sellers');
    const hours = page.getByTestId('setting-claims');
    await hours.fill('48 horas');
    await expect(page.getByTestId('settings-save-sellers')).toBeDisabled();
    await hours.fill('72');
    const sellers = page.getByTestId('settings-sellers');
    await expect(sellers.getByText('1 cambio sin guardar')).toBeVisible();
    await page.getByRole('tab', { name: 'Cuotas' }).click();
    await page.getByRole('button', { name: 'Seguir editando' }).click();
    await expect(hours).toHaveValue('72');
    await page.getByTestId('settings-save-sellers').click();
    const modal = page.getByRole('dialog', { name: 'Confirmar parámetros' });
    await expect(modal).toContainText('Antes · 48 horas');
    await expect(modal.getByText('72 horas', { exact: true })).toBeVisible();
    await fits(page);
    await modal.getByRole('button', { name: 'Volver' }).click();
    await sellers.getByRole('button', { name: 'Descartar' }).click();
    await expect(hours).toHaveValue('48');
  });
for (const state of ['stale', 'second', 'ok'])
  test('cambios parciales y confirmación sin repetir · ' + state, async ({ page }) => {
    const writes: string[] = [];
    const reads: string[] = [];
    await page.route(rest + 'app_settings?**', async (r) => {
      const req = r.request();
      const params = new URL(req.url()).searchParams;
      const key = params.get('key')?.replace(/^eq\./, '') || '';
      if (req.method() === 'PATCH') {
        writes.push(key);
        expect(params.get('updated_at')).toMatch(/^eq\.\d{4}-/);
        expect(req.postDataJSON()).toEqual({ value: key === 'claims.seller_response_hours' ? 72 : 2.5 });
        if (state === 'second' && writes.length === 2) return r.abort();
        return r.fulfill({ headers, json: [{ key }] });
      }
      if (req.method() === 'GET' && params.has('key') && params.get('select')?.includes('updated_at')) {
        reads.push(key);
        const [one] = await (await r.fetch()).json();
        return r.fulfill({ headers, json: [state === 'stale' && reads.length === 2 ? { ...one, value: 120 } : one] });
      }
      return r.fallback();
    });
    await start(page, pagePath, 'admin');
    await page.getByTestId('setting-claims').fill('72');
    await page.getByTestId('setting-commission').fill('2,5');
    await page.getByTestId('settings-save-sellers').click();
    const modal = page.getByRole('dialog', { name: 'Confirmar parámetros' });
    await expect(modal).toContainText('Cada parámetro se guarda por separado');
    expect(writes).toHaveLength(0);
    await modal.getByRole('button', { name: 'Confirmar', exact: true }).dblclick();
    if (state === 'ok') {
      await expect(page.getByText('Vendedores y reclamos · Cambios guardados')).toBeVisible();
    } else {
      await expect(modal.getByRole('alert')).toContainText(
        state === 'second' ? 'Confirmados 1 de 2' : 'datos cambiaron',
      );
      await expect(modal.getByRole('button', { name: 'Confirmar', exact: true })).toHaveCount(0);
      await modal.getByRole('button', { name: 'Entendido' }).click();
      await expect(page.getByTestId('settings-save-sellers')).toBeDisabled();
      await page.getByRole('button', { name: 'Recargar valores' }).click();
      await expect(page.getByTestId('setting-claims')).toHaveValue('48');
    }
    expect(reads).toEqual(['commission.default_pct', 'claims.seller_response_hours']);
    expect(writes).toEqual(state === 'stale' ? [] : ['commission.default_pct', 'claims.seller_response_hours']);
  });
test('un parámetro compartido conserva las propiedades que el formulario no edita', async ({ page }) => {
  let posted = 0;
  await page.route(rest + 'app_settings?**', async (r) => {
    if (r.request().method() !== 'PATCH') return r.fallback();
    expect(r.request().postDataJSON()).toEqual({
      value: { email: 'support@example.com', hours: 'Solo de lunes a viernes', existing: 'local' },
    });
    expect(r.request().url()).not.toContain('example.com');
    posted++;
    return r.fulfill({ headers, json: [{ key: 'support' }] });
  });
  await start(page, pagePath, 'admin');
  await page.getByTestId('setting-support-hours').fill('Solo de lunes a viernes');
  await page.getByTestId('settings-save-support').click();
  await page.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await expect(page.getByText('Atención al cliente · Cambios guardados')).toBeVisible();
  expect(posted).toBe(1);
});
