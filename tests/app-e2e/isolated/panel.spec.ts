import { test, expect, type Page } from '@playwright/test';

const product = 'Audífonos inalámbricos con cancelación de ruido';
const origin = 'http://127.0.0.1:3126';
const id = '10000000-0000-4000-8000-000000000001';
test.beforeEach(async ({ context }) => {
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return [origin, 'http://127.0.0.1:54831'].includes(url.origin) ? route.continue() : route.abort();
  });
});
async function start(page: Page, url: string, who = 'both') {
  await page.goto(url);
  await expect(page.getByRole('heading', { name: 'Accede a tu panel' })).toBeVisible();
  await page.getByLabel('Correo', { exact: true }).fill(who + '@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('LocalFixture-26');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/);
}
async function fits(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(1);
}
for (const width of [320, 390, 768, 1280]) {
  test(`pedido y moderación a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
    await page.emulateMedia({ colorScheme: width === 320 || width === 1280 ? 'dark' : 'light' });
    await start(page, '/admin/pedidos');
    await expect(page.getByRole('link', { name: 'P-10038' })).toBeVisible();
    const row = page.getByRole('row', { name: /P-10038/ });
    await expect(row).toContainText('Pago parcial');
    await expect(row).toContainText('49,90');
    if (width < 800)
      expect(
        await row.evaluate(
          (el) => el.closest('table')!.parentElement!.scrollWidth - el.closest('table')!.parentElement!.clientWidth,
        ),
      ).toBeLessThanOrEqual(1);
    await fits(page);
    await page.goto('/admin/productos');
    const title = page.getByRole('button', { name: product });
    await expect(title).toBeVisible();
    if (width < 800) expect(await title.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expect(page.getByRole('link', { name: 'Editar ficha' })).toHaveAttribute(
      'href',
      '/admin/productos/editar?id=' + id + '&store=' + id,
    );
    await fits(page);
    await title.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Sin fotos del producto')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Publicar' })).toBeVisible();
    expect(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(title).toBeFocused();
    const pending = page.getByRole('tab', { name: /Pendiente/ });
    await pending.focus();
    await page.keyboard.press('End');
    await expect(page.getByRole('tab', { name: /Suspendido/ })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(pending).toBeFocused();
    await expect(title).toBeVisible();
    await page.goto('/vendedor/productos');
    await expect(page.getByRole('link', { name: product })).toBeVisible();
    await fits(page);
  });
}
test('entrada y recuperación sin enviar formularios reales', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/login');
  const form = page.getByRole('form');
  await expect(form).toHaveAttribute('method', 'post');
  await expect(page.getByRole('link', { name: /Olvidaste/ })).toHaveAttribute('href', 'https://mayami.app/recuperar');
  await expect(page.getByRole('link', { name: 'Ir a la tienda' })).toBeInViewport({ ratio: 1 });
  const field = page.getByLabel('Contraseña', { exact: true });
  await page.getByLabel('Correo', { exact: true }).fill('admin@example.com');
  await field.fill('Test-no-session');
  await page.getByRole('button', { name: 'Mostrar contraseña' }).click();
  await expect(field).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(field).toHaveAttribute('type', 'password');
  await expect(page.getByRole('alert').filter({ hasText: /incorrectos/ })).toBeVisible();
  await expect(page).toHaveURL(origin + '/login');
  await fits(page);
});
test('el comprador sin permisos no ve panel ni catálogo de gestión', async ({ page }) => {
  await start(page, '/admin', 'buyer');
  await expect(page.getByText('Tu cuenta no tiene acceso al panel')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toHaveCount(0);
});

test('vaciar el inventario no agota una variante y un cambio concurrente no se sobrescribe', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  let attempts = 0;
  await page.route('http://127.0.0.1:54831/rest/v1/product_variants**', async (route) => {
    if (route.request().method() !== 'PATCH') return route.fallback();
    const params = new URL(route.request().url()).searchParams;
    expect(params.get('id')).toBe('eq.' + id);
    expect(params.get('stock')).toBe('eq.2');
    expect(route.request().postDataJSON()).toEqual({ stock: 0 });
    attempts++;
    return route.fulfill({
      status: 200,
      headers: { 'access-control-allow-origin': origin },
      contentType: 'application/json',
      body: '[]',
    });
  });
  await start(page, '/admin/inventario', 'admin');
  const field = page.getByRole('spinbutton', { name: /Inventario de/ });
  await expect(field).toHaveValue('2');
  await field.fill('');
  const save = page.getByRole('button', { name: 'Guardar', exact: true });
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(save).toBeDisabled();
  await field.fill('0');
  await expect(save).toBeEnabled();
  await expect(field).toBeInViewport();
  await fits(page);
  expect(attempts).toBe(0);
  await save.click();
  await expect(page.getByRole('alert').filter({ hasText: 'No se guardó el cambio' })).toHaveCount(1);
  await expect(page.getByText('Inventario actualizado')).toHaveCount(0);
  expect(attempts).toBe(1);
  await page.getByRole('button', { name: 'Descartar' }).click();
  await expect(field).toHaveValue('2');
});

const adminRoutes = [
  '/admin/auditoria',
  '/admin/categorias',
  '/admin/configuracion',
  '/admin/contenido',
  '/admin/cuotas',
  '/admin/envios',
  '/admin/importar',
  '/admin/inventario',
  '/admin/liquidaciones',
  '/admin/opiniones',
  '/admin',
  '/admin/pagos',
  '/admin/pedidos',
  '/admin/pedidos/ver',
  '/admin/productos/editar',
  '/admin/productos',
  '/admin/reclamos',
  '/admin/recomendaciones',
  '/admin/tarifas',
  '/admin/tasas',
  '/admin/tiendas',
  '/admin/tiendas/perfil',
  '/admin/usuarios',
];
const sellerRoutes = [
  '/vendedor/balance',
  '/vendedor/envios',
  '/vendedor/opiniones',
  '/vendedor',
  '/vendedor/pedidos',
  '/vendedor/productos/editar',
  '/vendedor/productos/nuevo',
  '/vendedor/productos',
  '/vendedor/reclamos',
  '/vendedor/tienda',
  '/vendedor/ventas',
];

for (const [section, paths] of [
  ['administración', adminRoutes],
  ['ventas', sellerRoutes],
] as const) {
  for (const width of [320, 1280]) {
    test(`recorrido de ${section} a ${width}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: width === 320 ? 640 : 800 });
      await page.emulateMedia({ colorScheme: width === 320 ? 'light' : 'dark' });
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message.slice(0, 175)));
      const failed = new Set<string>();
      page.on('response', (res) => {
        const url = new URL(res.url());
        if (url.port === '54831' && res.status() >= 400) failed.add(url.pathname);
      });
      await start(page, '/login', section === 'ventas' ? 'seller' : 'admin');
      await expect(page.locator('main h1')).toBeVisible();
      // The sign-in redirect still has in-flight route prefetches. Do not tear it down under WebKit.
      await page.waitForLoadState('networkidle');
      for (const path of paths) {
        await test.step(path, async () => {
          const query =
            path === '/admin/productos/editar'
              ? '?id=' + id + '&store=' + id
              : /\/(?:editar|ver|perfil)$/.test(path)
                ? '?id=' + id
                : '';
          await page.goto(path + query);
          await page.waitForLoadState('networkidle');
          const state = await page.evaluate(() => ({
            w: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            title: document.querySelector('main h1')?.textContent?.slice(0, 50),
            loading: document.querySelectorAll('main [aria-busy="true"]').length,
            notice: document.querySelector('main [role="alert"]')?.textContent?.slice(0, 65),
            rowOverflow: Array.from(document.querySelectorAll('main .panel-table')).some(
              (el) => getComputedStyle(el).display === 'block' && el.scrollWidth > el.clientWidth + 1,
            ),
          }));
          const problem =
            !state.title ||
            state.w > 1 ||
            state.rowOverflow ||
            errors.length ||
            failed.size ||
            state.loading ||
            state.notice;
          if (problem)
            console.log('Revisar', path, width, JSON.stringify({ ...state, errors: [...errors], failed: [...failed] }));
          expect.soft(errors, path).toEqual([]);
          expect.soft(new URL(page.url()).pathname, path).toBe(path);
          expect.soft(state.w, path).toBeLessThanOrEqual(1);
          expect.soft(state.rowOverflow, path).toBe(false);
          expect.soft(state.title, path).toBeTruthy();
          expect.soft(state.loading, path).toBe(0);
          expect.soft(state.notice, path).toBeUndefined();
          expect.soft([...failed], path).toEqual([]);
          errors.length = 0;
          failed.clear();
        });
      }
    });
  }
}
