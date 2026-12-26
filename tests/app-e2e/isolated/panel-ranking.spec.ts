import { test, expect, type Page } from '@playwright/test';
import { localPanelOnly, start, fits } from './panel-local';
import { fieldsInside } from './panel-controls';
localPanelOnly();
const api = 'http://127.0.0.1:54831/rest/v1/';
const open = (page: Page) => start(page, '/admin/recomendaciones');
const data = {
  from: '2026-12-12T12:00:00Z',
  ranking: {},
  events: 5000,
  demo_events: 75,
  slots: [
    {
      slot: 'home_for_you',
      impressions: 4703,
      clicks: 178,
      ctr_pct: 3.78,
      users: 430,
      added_to_cart: 17,
      purchased: 14,
    },
    { slot: 'home_featured', impressions: 108, clicks: 11, ctr_pct: 10.19, users: 56, added_to_cart: 5, purchased: 2 },
  ],
  top_clicked: [
    { id: '1', title: 'Audífonos de prueba con cancelación de ruido y estuche de carga inalámbrica', clicks: 106 },
  ],
};
for (const width of [320, 390, 768, 1280])
  test('recomendaciones por sección sin duplicar compras a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await page.route(api + 'rpc/recommendation_metrics', (route) =>
      route.fulfill({
        json:
          route.request().postDataJSON().p_days === 7
            ? { ...data, slots: [], events: 0, top_clicked: [], demo_events: 0 }
            : data,
      }),
    );
    await open(page);
    await expect(page.getByTestId('rec-slot-home_for_you')).toContainText('Inicio · Para ti');
    await expect(page.getByText(/de cuentas de demostración/)).toBeVisible();
    await expect(page.getByTestId('rec-top')).toContainText('estuche de carga');
    await page.getByText('Cómo leer estas cifras').click();
    await expect(page.getByText(/Una misma compra puede figurar/)).toBeVisible();
    await fits(page);
    await fieldsInside(page, 'métricas');
    await page.getByRole('tab', { name: '7 días' }).click();
    await expect(page.getByText('Aún no hay mediciones en este período')).toBeVisible();
    await expect(page.getByText('Impresiones', { exact: true })).toHaveCount(0);
    await page.getByTestId('ranking-affinity').fill('1e0');
    const save = page.getByTestId('ranking-save');
    await expect(save).toBeDisabled();
    await page.getByTestId('ranking-affinity').fill('2,5');
    await page.getByTestId('ranking-max_per_category').fill('41');
    await expect(save).toBeDisabled();
    await page.getByTestId('ranking-max_per_category').fill('4');
    await save.click();
    const dialog = page.getByRole('dialog', { name: 'Revisar recomendaciones' });
    await expect(dialog).toContainText('Antes · 3');
    await expect(dialog).toContainText('2,5');
    await expect(dialog).not.toContainText('Máximo por tienda');
    await fits(page);
    await fieldsInside(page, 'pesos');
    await dialog.getByRole('button', { name: 'Volver' }).click();
    await page.getByRole('button', { name: 'Descartar cambios' }).click();
    await page.getByRole('button', { name: 'Seguir editando' }).click();
    await expect(page.getByTestId('ranking-affinity')).toHaveValue('2,5');
  });
for (const mode of ['ok', 'actualizado', 'otra versión', 'sin respuesta'])
  test('protege cambios de recomendación · ' + mode, async ({ page }) => {
    let writes = 0,
      stage = false;
    let value = { popularity: 2 };
    const timestamp = '2026-11-05T13:00:00.000Z';
    await page.route(api + 'app_settings?**', (r) => {
      const query = new URL(r.request().url()).searchParams;
      if (query.get('key') !== 'eq.ranking') return r.continue();
      if (r.request().method() === 'PATCH') {
        writes++;
        expect(query.get('updated_at')).toBe('eq.' + timestamp);
        value = r.request().postDataJSON().value;
        expect(value).toEqual({ popularity: 1.5 });
        if (mode === 'sin respuesta') return r.abort();
        return r.fulfill({ json: [{ key: 'ranking' }] });
      }
      const row = {
        key: 'ranking',
        value: stage && mode === 'actualizado' ? { popularity: 0.2 } : value,
        updated_at: stage && mode === 'otra versión' ? '2026-11-06T13:00:00.000Z' : timestamp,
      };
      return r.fulfill({ json: r.request().headers().accept?.includes('vnd.pgrst.object') ? row : [row] });
    });
    await open(page);
    await expect(page.getByTestId('ranking-popularity')).toHaveValue('2');
    await page.getByRole('button', { name: 'Valores de fábrica' }).click();
    expect(writes).toBe(0);
    await page.getByTestId('ranking-save').click();
    stage = true;
    await page.getByRole('button', { name: 'Aplicar cambios' }).click();
    if (mode === 'ok') {
      await expect(page.getByText(/Pesos guardados/)).toBeVisible();
      await expect(page.getByTestId('ranking-popularity')).toHaveValue('1,5');
    } else {
      await expect(page.getByRole('dialog')).toContainText(
        mode === 'sin respuesta' ? 'No pudimos comprobar el resultado' : 'Los datos cambiaron',
      );
      await expect(page.getByRole('button', { name: 'Aplicar cambios' })).toHaveCount(0);
      await page.getByRole('button', { name: 'Entendido' }).click();
      await expect(page.getByTestId('ranking-popularity')).toBeDisabled();
      await page.getByRole('button', { name: 'Cargar configuración actual' }).click();
      await expect(page.getByTestId('ranking-popularity')).toBeEnabled();
    }
    expect(writes).toBe(Number(['ok', 'sin respuesta'].includes(mode)));
  });
