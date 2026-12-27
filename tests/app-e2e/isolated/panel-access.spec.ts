import { expect, test } from '@playwright/test';
import { localPanelOnly, fits, start } from './panel-local';

const api = 'http://127.0.0.1:54831';
localPanelOnly();

for (const width of [320, 1280]) {
  test('Enlace roto · regreso desde la página ausente a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 816 });
    if (width === 320) await page.emulateMedia({ colorScheme: 'dark' });
    const response = await page.goto('/vendedor/esta-seccion-no-existe');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: 'Esta página no existe' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ir a la tienda' })).toHaveAttribute('href', 'https://mayami.app/');
    await expect(page.getByRole('navigation', { name: 'Secciones' })).toHaveCount(0);
    await fits(page);
    await page.getByRole('link', { name: 'Ir al inicio del panel' }).click();
    await expect(page.getByRole('heading', { name: 'Accede a tu panel' })).toBeVisible();
  });
}

test('Acceso · rol verificado después de un error de lectura', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  let fail = true;
  await page.route(api + '/rest/v1/user_roles**', (r) =>
    fail && r.request().method() === 'GET'
      ? r.fulfill({
          status: 403,
          headers: { 'Access-Control-Allow-Origin': '*' },
          json: { code: '42501', message: 'internal policy test' },
        })
      : r.continue(),
  );
  await start(page, '/admin', 'admin');
  await expect(page.getByRole('heading', { name: 'No pudimos comprobar tu acceso' })).toBeVisible({ timeout: 10000 });
  await expect(page.getByText('internal policy test')).toHaveCount(0);
  await expect(page.getByText('Tu cuenta no tiene acceso al panel')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toHaveCount(0);
  await fits(page);
  fail = false;
  await page.getByRole('button', { name: 'Volver a intentar' }).click();
  await expect(page.locator('#panel-main h1').first()).toBeVisible();
  await expect(page).toHaveURL(/\/admin$/);
});

for (const role of ['buyer', 'seller', 'admin']) {
  test('Acceso · distingue el cierre local del cierre confirmado como ' + role, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    let requests = 0;
    await page.route(api + '/auth/v1/logout**', async (r) => {
      if (r.request().method() !== 'POST') return r.continue();
      requests++;
      if (requests === 1)
        return r.fulfill({
          status: 400,
          headers: { 'Access-Control-Allow-Origin': '*' },
          json: { message: 'No confirmation' },
        });
      return r.continue();
    });
    await start(page, role === 'admin' ? '/admin' : '/vendedor', role);
    if (role === 'buyer') {
      await expect(page.getByRole('heading', { name: 'Tu cuenta no tiene acceso al panel' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Volver a MAYAMI' })).toHaveAttribute(
        'href',
        'https://mayami.app/cuenta',
      );
    } else await page.getByRole('button', { name: 'Menú', exact: true }).click();
    const exit = page.getByRole('button', { name: 'Cerrar sesión', exact: true });
    await exit.click();
    const login = page.getByRole('heading', { name: 'Accede a tu panel' });
    await expect(login).toBeVisible();
    await expect(page.getByText('Sesión cerrada en este dispositivo')).toBeVisible();
    await expect(page.getByText(/No pudimos confirmar el cierre en otros/)).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Secciones' })).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('@example.com');
    expect(requests).toBe(1);
    await fits(page);
    await page.getByLabel('Correo', { exact: true }).fill(role + '@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('LocalFixture-26');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    if (role !== 'buyer') await page.getByRole('button', { name: 'Menú', exact: true }).click();
    await exit.click();
    await expect(login).toBeVisible();
    await expect(page.getByText('Sesión cerrada en este dispositivo')).toHaveCount(0);
    expect(requests).toBe(2);
  });
}

test('Acceso · reanuda la lectura de permisos tras recuperar la conexión sin reenviar la contraseña', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  let submitted = 0;
  let checked = 0;
  await page.route(api + '/auth/v1/token**', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    submitted++;
    // Signal a dropped connection just as the identity service responds.
    await page.evaluate(() => {
      window.dispatchEvent(new Event('offline'));
    });
    return route.continue();
  });
  await page.route(api + '/rest/v1/user_roles**', (route) => {
    if (route.request().method() === 'GET') checked++;
    return route.continue();
  });
  await start(page, '/admin', 'admin');
  await expect(page.getByRole('heading', { name: 'Sin conexión' })).toBeVisible();
  await expect(page.getByText('Comprobaremos tu acceso cuando vuelvas a tener internet.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Volver a intentar' })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toHaveCount(0);
  await fits(page);
  expect(checked).toBe(0);
  await page.evaluate(() => {
    window.dispatchEvent(new Event('online'));
  });
  await expect(page.locator('#panel-main h1').first()).toBeVisible();
  await expect(page).toHaveURL(/\/admin$/);
  expect(checked).toBeGreaterThan(0);
  expect(submitted).toBe(1);
});

for (const width of [320, 1280]) {
  test('Acceso · abre el editor de vendedor solo cuando se pide a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 742 });
    const premature: string[] = [];
    const issues: string[] = [];
    page.on('pageerror', (e) => issues.push(e.message));
    page.on('request', (r) => {
      const url = new URL(r.url());
      if (r.headers()['next-router-prefetch'] && /^\/(vendedor\/productos\/nuevo\/)?__next\./.test(url.pathname))
        premature.push(url.pathname);
    });
    await start(page, '/vendedor', 'seller');
    const open = page.getByRole('link', { name: 'Nuevo producto', exact: true });
    await expect(open).toBeVisible();
    await expect(open).toHaveAttribute('href', '/vendedor/productos/nuevo');
    await page.waitForLoadState('networkidle');
    expect(premature).toEqual([]);
    await open.click();
    await expect(page).toHaveURL(/\/vendedor\/productos\/nuevo$/);
    await expect(page.locator('#panel-main h1').first()).toBeVisible();
    await fits(page);
    await page.goBack();
    await expect(open).toBeVisible();
    await expect(page).toHaveURL(/\/vendedor$/);
    expect(issues).toEqual([]);
  });
}
