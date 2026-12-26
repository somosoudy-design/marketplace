import { expect, test, type Page } from '@playwright/test';
import { localPanelOnly, start, fits } from './panel-local';
localPanelOnly();
const base = 'http://127.0.0.1:54831/rest/v1/';
const manual = base + 'rpc/set_manual_rate';
const pair = 'USD/VES';
async function open(page: Page, width = 320) {
  await page.setViewportSize({ width, height: width === 320 ? 630 : 780 });
  await start(page, '/admin/tasas', 'admin');
  await expect(page.getByLabel('Fuente principal')).toHaveValue('bcv_official');
  await fits(page);
}
const setManual = async (page: Page) => {
  await page.getByRole('button', { name: 'Fijar tasa manual' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveAccessibleName('Tasa manual · USD/VES');
  return dialog;
};
test('tasas, no hay retirada implícita ni cambios con valores inválidos', async ({ page }) => {
  const sent: unknown[] = [];
  await page.route(manual, (r) => {
    sent.push(r.request().postDataJSON());
    return r.fulfill({ status: 204 });
  });
  await open(page);
  expect(await page.getByRole('tablist').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  const d = await setManual(page);
  const save = d.getByRole('button', { name: 'Fijar tasa', exact: true });
  const rate = d.getByLabel('Tasa', { exact: true });
  await d.getByLabel('Motivo', { exact: true }).fill('Ejemplo de prueba');
  for (const bad of ['abc', '0', '1e2', '-1', '2,3,4', 'Infinity', '0,123456789', ' ']) {
    await rate.fill(bad);
    await expect(save).toBeDisabled();
    await expect(rate).toHaveAttribute('aria-invalid', 'true');
  }
  await rate.fill('1,12345678');
  await d.getByLabel('Vigencia (minutos)').fill('4');
  await expect(save).toBeDisabled();
  await d.getByLabel('Vigencia (minutos)').fill('15');
  await d.getByRole('checkbox').check();
  await rate.fill('999,75');
  await expect(save).toBeDisabled();
  await expect(d.getByRole('checkbox')).not.toBeChecked();
  expect(sent).toEqual([]);
  await d.getByRole('checkbox', { name: /999,75.*15 minutos/ }).check();
  await save.dblclick();
  await expect(d).toHaveCount(0);
  expect(sent).toEqual([{ p_pair: pair, p_rate: 999.75, p_valid_minutes: 15, p_note: 'Ejemplo de prueba' }]);
});
test('tasas, retirar es una decisión explícita y cerrar descarta el valor escrito', async ({ page }) => {
  const sent: unknown[] = [];
  await page.route(manual, (r) => {
    sent.push(r.request().postDataJSON());
    return r.fulfill({ status: 204 });
  });
  await open(page, 1280);
  const d = await setManual(page);
  await d.getByLabel('Tasa', { exact: true }).fill('8,99');
  await d.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await setManual(page);
  await expect(d.getByLabel('Tasa', { exact: true })).toHaveValue('');
  await d.getByRole('button', { name: 'Retirar tasa manual' }).click();
  const clear = d.getByRole('button', { name: 'Retirar tasa', exact: true });
  await expect(clear).toBeDisabled();
  expect(sent).toEqual([]);
  await d.getByRole('checkbox', { name: /retirar la tasa manual de USD\/VES/ }).check();
  await clear.click();
  await expect(d).toHaveCount(0);
  expect(sent).toEqual([{ p_pair: pair, p_rate: null, p_valid_minutes: 5, p_note: 'Tasa manual retirada' }]);
});
test('tasas, no escribe una política vista antes de un cambio concurrente', async ({ page }) => {
  let writes = 0;
  await open(page, 390);
  await page.route(base + 'rate_policies?**', async (r) => {
    if (r.request().method() === 'PATCH') {
      writes++;
      return r.abort();
    }
    const data = await (await r.fetch()).json();
    const record = { ...(Array.isArray(data) ? data[0] : data), updated_at: '2030-01-01T00:00:00.000Z' };
    return r.fulfill({ json: Array.isArray(data) ? [record] : record });
  });
  await page.getByLabel('Margen (%)').fill('1,125');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('1,125 %');
  await dialog.getByRole('button', { name: 'Confirmar cambios' }).click();
  await expect(dialog).toContainText('No se envió la operación');
  expect(writes).toBe(0);
  await dialog.getByRole('button', { name: 'Volver' }).click();
  await expect(page.getByLabel('Margen (%)')).toHaveValue('1,125');
});
test('tasas, orden del respaldo, protección de borrador y envío al par revisado', async ({ page }) => {
  await open(page);
  const sent: unknown[] = [];
  await page.route(base + 'rate_policies?**', async (r) => {
    if (r.request().method() !== 'PATCH') return r.continue();
    const params = new URL(r.request().url()).searchParams;
    const delta = r.request().postDataJSON();
    sent.push({ pair: params.get('pair'), version: params.has('updated_at'), delta });
    return r.fulfill({ json: [{ ...delta, pair, updated_at: '2030-01-01T00:00:00.000Z' }] });
  });
  await page.getByLabel('Añadir respaldo').selectOption('local');
  await page.getByRole('button', { name: 'Subir Respaldo local' }).click();
  await page.getByLabel('Margen (%)').fill('0,125');
  await page.getByRole('tab', { name: 'USD/USDT' }).click();
  await page.getByRole('button', { name: 'Seguir editando' }).click();
  await expect(page.getByRole('tab', { name: pair, exact: true })).toHaveAttribute('aria-selected', 'true');
  await fits(page);
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  expect(sent).toEqual([]);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('USD/VES');
  await dialog.getByRole('button', { name: 'Confirmar cambios' }).click();
  await expect(dialog).toHaveCount(0);
  expect(sent).toEqual([
    {
      pair: 'eq.USD/VES',
      version: true,
      delta: {
        primary_source: 'bcv_official',
        fallback_sources: ['local', 'dolarapi_oficial'],
        margin_pct: 0.125,
        max_age_minutes: 120,
        rounding_decimals: 2,
      },
    },
  ]);
  await page.getByRole('tab', { name: 'USDT/VES', exact: true }).click();
  await expect(page.getByLabel('Fuente principal')).toHaveValue('binance_p2p');
  await page.getByRole('tab', { name: 'USD/USDT', exact: true }).click();
  await expect(page.getByLabel('Fuente principal')).toHaveValue('kraken_usdt');
  await expect(page.getByLabel('Decimales', { exact: true })).toHaveValue('4');
  await page.getByRole('button', { name: 'Fijar tasa manual' }).click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Tasa manual · USD/USDT');
  await expect(page.getByRole('dialog').getByLabel('Tasa', { exact: true })).toHaveValue('');
});

test('tasas, actualizar brecha exige revisar los tres pares y no repite la operación', async ({ page }) => {
  const messages: unknown[] = [];
  await page.route(base + 'rpc/take_pricing_snapshot', (r) => {
    messages.push(r.request().postDataJSON());
    return r.fulfill({ json: { id: 333, gap_pct: 1.5, repriced: 2 } });
  });
  await open(page);
  const dialog = page.getByRole('dialog');
  await page.getByTestId('gap-take').click();
  await expect(dialog).toContainText('USD/USDT');
  await expect(dialog).toContainText('1,0001');
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  expect(messages).toEqual([]);
  await page.getByTestId('gap-take').click();
  const submit = dialog.getByRole('button', { name: 'Actualizar y recalcular' });
  await expect(submit).toBeEnabled();
  await fits(page);
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await submit.dblclick();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(/2 precios actualizados/)).toBeVisible();
  expect(messages).toEqual([{ p_note: 'Tomada desde el panel' }]);
});
test('tasas, impide una actualización de precios si falta una fuente o cambió su valor', async ({ page }) => {
  let mode = 'valid',
    posted = 0,
    checks = 0;
  await page.route(base + 'rpc/rate_status', async (r) => {
    const code = r.request().postDataJSON().p_pair;
    if (code !== 'USD/USDT' || mode === 'valid') return r.continue();
    if (mode === 'missing') return r.fulfill({ json: { pair: code, available: false } });
    checks++;
    const res = await r.fetch();
    return r.fulfill({ json: { ...(await res.json()), rate: 2 } });
  });
  await page.route(base + 'rpc/take_pricing_snapshot', (r) => {
    posted++;
    return r.abort();
  });
  await open(page, 1280);
  const dialog = page.getByRole('dialog');
  const action = dialog.getByRole('button', { name: 'Actualizar y recalcular' });
  mode = 'missing';
  await page.getByTestId('gap-take').click();
  await expect(dialog).toContainText('Sin tasa');
  await expect(action).toBeDisabled();
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  mode = 'valid';
  await page.getByTestId('gap-take').click();
  await expect(action).toBeEnabled();
  mode = 'changed';
  await action.click();
  await expect(dialog).toContainText('Las tasas cambiaron');
  expect(posted).toBe(0);
  expect(checks).toBe(1);
});
test('tasas, consulta y activación de una fuente solo al confirmar', async ({ page }) => {
  const requests: unknown[] = [];
  await page.route('http://127.0.0.1:54831/functions/v1/panel-api/rates/sync', (r) => {
    requests.push('sync');
    return r.fulfill({
      json: {
        results: [
          { ok: true, source: 'bcv_official', rate: 22.3 },
          { ok: false, source: 'local', error: 'test-detail' },
        ],
      },
    });
  });
  await page.route(base + 'exchange_rate_sources?**', async (r) => {
    if (r.request().method() !== 'PATCH') return r.continue();
    const params = new URL(r.request().url()).searchParams;
    requests.push([params.get('code'), params.get('enabled'), r.request().postDataJSON()]);
    return r.fulfill({ json: [{ code: 'bcv_official', enabled: false }] });
  });
  await open(page, 390);
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Consultar fuentes ahora' }).click();
  await expect(dialog).toContainText('todos los pares');
  expect(requests).toEqual([]);
  await dialog.getByRole('button', { name: 'Consultar y guardar' }).click();
  await expect(page.getByText(/Lectura guardada/)).toContainText('22,30');
  await expect(page.getByText(/Sin nueva lectura/)).toBeVisible();
  await expect(page.getByText('test-detail')).toHaveCount(0);
  await page.getByRole('switch', { name: 'Desactivar BCV' }).click();
  await expect(dialog).toContainText('USD/VES');
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  expect(requests).toEqual(['sync']);
  await page.getByRole('switch', { name: 'Desactivar BCV' }).click();
  await dialog.getByRole('button', { name: 'Desactivar', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(requests).toEqual(['sync', ['eq.bcv_official', 'eq.true', { enabled: false }]]);
});
