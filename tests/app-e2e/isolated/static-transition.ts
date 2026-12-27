import { expect, type Page } from '@playwright/test';

export async function verifyAssetRecovery(page: Page, side: 'panel' | 'storefront', extension: 'js' | 'css') {
  const host = side === 'panel' ? 'http://127.0.0.1:3126' : 'http://127.0.0.1:3226';
  const api = side === 'panel' ? 'http://127.0.0.1:54831' : 'http://127.0.0.1:54832';
  const route = side === 'panel' ? '/login?returnTo=%2Fvendedor%2Fpedidos' : '/buscar?category=audio&sort=price_desc';
  let blocked = 0,
    documents = 0,
    allow = false;
  const actions: string[] = [];
  await page.setViewportSize({ width: 320, height: 568 });
  await page.route('**/*', (r) => {
    const req = r.request(),
      url = new URL(req.url());
    if (![api, host].includes(url.origin)) return r.abort();
    if (req.resourceType() === 'document') documents++;
    if (req.method() === 'POST' && (url.origin === host || url.pathname.includes('/auth/'))) {
      actions.push(url.pathname);
      return r.abort();
    }
    if (
      !allow &&
      url.origin === host &&
      url.pathname.startsWith('/_next/static/chunks/') &&
      url.pathname.endsWith('.' + extension)
    ) {
      blocked++;
      return r.abort('failed');
    }
    return r.fallback();
  });
  await page.goto(route);
  const notice = page.locator('#mayami-asset-help');
  await expect(notice).toHaveCount(1);
  expect(blocked).toBeGreaterThan(0);
  await expect(notice).toBeInViewport({ ratio: 0.98 });
  await expect(notice).toHaveAttribute('role', 'alert');
  await expect(notice).toContainText('No se cargó toda la página');
  if (extension === 'css') {
    await expect(page.getByRole('dialog', { name: 'No se cargó toda la página' })).toBeVisible();
    await expect(notice.getByRole('button', { name: 'Ver sin estilos' })).toBeVisible();
  }
  const reload = notice.getByRole('button', { name: 'Recargar' });
  if (side === 'panel' && extension === 'js') {
    await expect(page.locator('#panel-email')).toBeDisabled();
    await expect(page.locator('#panel-password')).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeDisabled();
  }
  await page.context().setOffline(true);
  await expect(reload).toBeDisabled();
  await page.context().setOffline(false);
  await expect(reload).toBeEnabled();
  expect(documents).toBe(1);
  expect(actions).toEqual([]);
  allow = true;
  await Promise.all([page.waitForEvent('domcontentloaded'), reload.click()]);
  await expect(notice).toHaveCount(0);
  await expect(page).toHaveURL(host + route);
  if (side === 'panel') await expect(page.locator('#panel-email')).toBeEnabled();
  else {
    await page
      .getByRole('button', { name: /Filtros/ })
      .first()
      .click();
    await expect(page.getByRole('dialog').first()).toBeVisible();
  }
  expect(documents).toBe(2);
  expect(actions).toEqual([]);
}
export async function ignorePhotoFailure(page: Page) {
  await page.evaluate(() => {
    const img = document.createElement('img');
    img.alt = '';
    document.body.append(img);
    img.dispatchEvent(new Event('error'));
    img.remove();
  });
  await expect(page.locator('#mayami-asset-help')).toHaveCount(0);
}
