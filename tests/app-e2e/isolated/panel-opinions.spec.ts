import { expect, test, type Page } from '@playwright/test';
import { localPanelOnly, start, fits, id } from './panel-local';
localPanelOnly();
const api = 'http://127.0.0.1:54831/rest/v1/rpc/';
const review = (n: number) => '10000000-0000-4000-8000-00000000009' + n;
const row = (page: Page, n: number) => page.getByTestId('review-row-' + review(n));
const dialog = (page: Page) => page.getByRole('dialog');
const trigger = 'Gracias por avisarnos. Estamos revisando las fotos.';
for (const width of [320, 1280]) {
  test('opiniones · resumen, borrador y una respuesta pública a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    const writes: unknown[] = [];
    await page.route(api + 'reply_review', (route) => {
      writes.push(route.request().postDataJSON());
      return route.fulfill({ json: {} });
    });
    await start(page, '/vendedor/opiniones', 'seller');
    await expect(page.getByText('3,7', { exact: true })).toBeVisible();
    const pending = page.getByLabel('Solo sin responder');
    await expect(pending).toBeChecked();
    await expect(page.getByTestId('reviews-list').getByRole('listitem')).toHaveCount(1);
    await expect(row(page, 0).getByRole('button')).toBeInViewport();
    await fits(page);
    await row(page, 0).getByRole('button', { name: 'Responder' }).click();
    await expect(dialog(page)).toContainText('Organizador de escritorio');
    await expect(page.getByTestId('reply-save')).toBeDisabled();
    const draft = 'Gracias por tu comentario.';
    await page.getByTestId('reply-body').fill(draft);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Seguir editando' }).click();
    await expect(page.getByTestId('reply-body')).toHaveValue(draft);
    await page.getByTestId('reply-save').click();
    await expect(page.getByText('Respuesta publicada', { exact: true })).toBeVisible();
    expect(writes).toEqual([{ p_review_id: review(0), p_body: draft }]);
    await pending.uncheck();
    await expect(row(page, 1)).toContainText('Respuesta de la tienda');
    await row(page, 2).getByRole('button', { name: 'Editar texto oculto' }).click();
    await expect(dialog(page)).toContainText('seguirá oculta');
    await expect(page.getByTestId('reply-save')).toBeDisabled();
    await page.getByTestId('reply-body').fill('Texto corregido.');
    await expect(page.getByTestId('reply-save')).toHaveText('Guardar texto');
    await fits(page);
  });
  test('opiniones · filtro, motivo y moderación de la respuesta a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    const writes: unknown[] = [];
    await page.route(api + 'ugc_moderate_reply', (route) => {
      writes.push(route.request().postDataJSON());
      return route.fulfill({ json: {} });
    });
    await start(page, '/admin/opiniones', 'admin');
    await page.getByLabel('Calificación', { exact: true }).selectOption('1');
    await page.getByRole('button', { name: 'Quitar filtro' }).click();
    await expect(page.getByTestId('reviews-list').getByRole('listitem')).toHaveCount(3);
    await page.getByLabel('Calificación', { exact: true }).selectOption('2');
    await expect(page.getByTestId('reviews-list').getByRole('listitem')).toHaveCount(1);
    await row(page, 1).getByRole('button', { name: 'Ocultar respuesta' }).click();
    await expect(dialog(page)).toContainText(trigger);
    await expect(page.getByTestId('moderate-save')).toBeDisabled();
    await page.getByTestId('moderate-reason').selectOption('Incluye datos personales');
    await expect(dialog(page)).toContainText('La opinión y su calificación se conservan');
    await fits(page);
    await page.getByTestId('moderate-save').click();
    await expect(dialog(page)).toHaveCount(0);
    expect(writes).toEqual([{ p_review_id: review(1), p_hide: true, p_reason: 'Incluye datos personales' }]);
  });
  test('opiniones · cambio de contenido antes de ocultar o publicar a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    const who = width === 320 ? 'admin' : 'seller';
    let writes = 0;
    await page.route(api + '*', (route) => {
      if (/(reply_review|moderate_review)$/.test(route.request().url())) {
        writes++;
        return route.fulfill({ json: {} });
      }
      return route.fallback();
    });
    await start(page, who === 'admin' ? '/admin/opiniones' : '/vendedor/opiniones', who);
    await row(page, 0).getByRole('button').click();
    await page.route(api + 'ugc_staff_reviews_page', (route) => {
      const params = route.request().postDataJSON();
      if (params.p_review_id !== review(0)) return route.fallback();
      return route.fulfill({
        json: {
          items: [
            { id: review(0), store_id: id, user_id: id, body: 'Contenido nuevo', status: 'published', rating: 3 },
          ],
          total: 1,
        },
      });
    });
    if (who === 'admin') {
      await page.getByTestId('moderate-reason').selectOption('Lenguaje ofensivo');
      await page.getByTestId('moderate-save').click();
    } else {
      await page.getByTestId('reply-body').fill('Respuesta local.');
      await page.getByTestId('reply-save').click();
    }
    await expect(dialog(page).getByRole('alert')).toContainText('La opinión o su respuesta cambió');
    await expect(page.getByTestId(who === 'admin' ? 'moderate-save' : 'reply-save')).toBeDisabled();
    expect(writes).toBe(0);
  });
}
test('opiniones · no se repite una restauración cuando se pierde la respuesta', async ({ page }) => {
  let writes = 0;
  await page.route(api + 'moderate_review', (route) => {
    writes++;
    return route.abort();
  });
  await start(page, '/admin/opiniones', 'admin');
  await page.getByRole('tab', { name: 'Ocultas' }).click();
  await row(page, 3).getByRole('button', { name: 'Restaurar opinión' }).click();
  await expect(page.getByTestId('moderate-reason')).toHaveCount(0);
  await page.getByTestId('moderate-save').click();
  await expect(dialog(page).getByRole('alert')).toContainText('No pudimos comprobar el resultado');
  await expect(page.getByTestId('moderate-save')).toBeDisabled();
  expect(writes).toBe(1);
});
test('opiniones · denuncia resuelta por otra persona sin una segunda decisión', async ({ page }) => {
  const report = {
    id: 'local-report',
    review_id: review(1),
    target: 'reply',
    reason: 'spam',
    status: 'open',
    detail: 'Consulta local',
    excerpt: trigger,
    created_at: '2026-12-23T11:12:00Z',
  };
  let done = false;
  let writes = 0;
  await page.route(api + 'ugc_reports', (route) => route.fulfill({ json: done ? [] : [report] }));
  await page.route(api + 'ugc_resolve_report', (route) => {
    writes++;
    return route.fulfill({ json: {} });
  });
  await start(page, '/admin/opiniones', 'admin');
  await page.getByTestId('review-report-local-report').click();
  await expect(dialog(page).getByText('Contenido actual')).toBeVisible();
  await page.getByTestId('ugc-report-decision').selectOption('hide_reply');
  await page.getByTestId('ugc-report-note').fill('Ejemplo de revisión');
  done = true;
  await page.getByTestId('ugc-resolve-report').click();
  await expect(dialog(page).getByRole('alert')).toContainText('No se registró la decisión');
  await expect(page.getByTestId('ugc-resolve-report')).toBeDisabled();
  expect(writes).toBe(0);
});
