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

test('atajos del resumen y confirmación de suspensión sin editar por accidente', async ({ page }) => {
  const updates: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'PATCH') updates.push(request.url());
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await start(page, '/admin', 'admin');
  await page.getByRole('link', { name: /Tiendas por aprobar/ }).click();
  await expect(page.getByLabel('Filtrar tiendas por estado')).toHaveValue('pending');
  await page.getByRole('button', { name: 'Ver todas las tiendas' }).click();
  const status = page.getByLabel('Estado de Tienda de prueba');
  await expect(status).toHaveValue('active');
  await status.selectOption('suspended');
  const dialog = page.getByRole('dialog', { name: 'Confirmar estado de tienda' });
  await expect(dialog).toContainText('Tienda de prueba');
  await expect(dialog).toContainText('dejará de estar visible');
  await fits(page);
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(status).toHaveValue('active');
  expect(updates).toEqual([]);
  await status.selectOption('suspended');
  const confirm = dialog.getByRole('button', { name: 'Suspender tienda' });
  await confirm.click();
  await expect(dialog).toContainText('No pudimos confirmar el cambio');
  await expect(confirm).toBeDisabled();
  expect(updates).toHaveLength(1);
  expect(updates[0]).toContain('status=eq.active');
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(status).toHaveValue('active');
  await page.goto('/admin');
  await page.getByRole('link', { name: /Solicitudes de borrado/ }).click();
  await expect(page.getByRole('tab', { name: 'Solicitudes de eliminación' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText(/El cierre verificable todavía/)).toBeVisible();
});

test('atajos con teclado, limpieza, foco y aislamiento del vendedor', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 });
  await start(page, '/vendedor', 'seller');
  const low = page.getByRole('link', { name: 'Variantes con stock bajo' });
  await expect(low).toHaveAttribute('href', '/vendedor/productos?tab=stock');
  await expect(page.getByRole('link', { name: 'Nuevo producto' })).toHaveAttribute('href', '/vendedor/productos/nuevo');
  const opener = page.getByRole('button', { name: 'Buscar una sección' });
  await opener.click();
  const query = page.getByRole('searchbox', { name: 'Buscar sección' });
  await expect(query).toBeFocused();
  await query.fill('dolar');
  await expect(page.locator('nav a')).toHaveCount(0);
  await query.press('Escape');
  await expect(query).toHaveValue('');
  await query.press('Escape');
  await expect(opener).toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(query).toBeFocused();
  await query.fill('stock');
  await query.press('Enter');
  await expect(page.getByRole('tab', { name: 'Inventario', exact: true })).toHaveAttribute('aria-selected', 'true');
  await fits(page);
});

test('atajos de escritorio y filtros de pedido conservados solo durante la consulta', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await start(page, '/admin/pedidos', 'admin');
  const nav = page.getByRole('searchbox', { name: 'Buscar sección' });
  await nav.fill('dolar');
  await nav.press('ArrowDown');
  await expect(page.locator('nav a[href="/admin/tasas"]')).toBeFocused();
  await nav.fill('');
  await page.setViewportSize({ width: 390, height: 800 });
  const query = page.getByRole('searchbox', { name: 'Buscar pedido' });
  await query.fill('10038');
  await page.getByRole('button', { name: /Filtros/ }).click();
  const state = page.getByRole('combobox', { name: 'Estado' });
  await state.selectOption('in_progress');
  await expect(page.getByRole('status').filter({ hasText: '1 pedido' })).toBeVisible();
  await expect(page).not.toHaveURL(/10038/);
  await page.getByRole('link', { name: 'P-10038' }).click();
  await expect(page.getByRole('heading', { name: 'Pedido P-10038' })).toBeVisible();
  await page.locator('main').getByRole('link', { name: 'Pedidos', exact: true }).click();
  await expect(query).toHaveValue('10038');
  await expect(state).toHaveValue('in_progress');
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await expect(query).toHaveValue('');
  await expect(state).toHaveValue('');
  await fits(page);
});

for (const width of [320, 1280]) {
  test(`editor y borrador de ficha a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await page.emulateMedia({ colorScheme: width === 320 ? 'dark' : 'light' });
    const writes: string[] = [];
    page.on('request', (r) => {
      if (
        /\/rpc\/.*(update|save|edit_|patch|create|set_)/.test(r.url()) ||
        ['PATCH', 'PUT', 'DELETE'].includes(r.method())
      )
        writes.push(r.url());
    });
    const root = width === 320 ? '/vendedor/productos' : '/admin/productos';
    await start(page, root + '/editar?id=' + id + (width === 320 ? '' : '&store=' + id));
    const title = page.getByRole('textbox', { name: 'Nombre', exact: true });
    await expect(title).toHaveValue(product);
    const save = page.getByRole('button', { name: 'Guardar cambios', exact: true });
    const bar = page.locator('.product-tools');
    await expect(save).toBeInViewport({ ratio: 1 });
    await expect(page.getByText(/El producto cambió desde la revisión/)).toHaveCount(0);
    await expect(bar).not.toContainText('Cambios sin guardar');
    await title.fill('a');
    await expect(bar).toContainText('Cambios sin guardar');
    await save.click();
    await expect(bar.getByRole('alert')).toContainText('al menos 3');
    await expect(title).toBeFocused();
    await title.fill(product + ' para viajes');
    const highlights = page.getByRole('textbox', { name: 'Puntos destacados', exact: true });
    const lines = 'A\nB\nC\nD\nE\nF\nG';
    await highlights.fill(lines);
    await save.click();
    await expect(bar.getByRole('alert')).toContainText('hasta 6');
    await expect(highlights).toBeFocused();
    await expect(highlights).toHaveValue(lines);
    await highlights.fill('A\nB');
    const stock = page.getByLabel('Inventario de la variante 1');
    await stock.fill('-1');
    await save.click();
    await expect(bar.getByRole('alert')).toContainText('inventario');
    await expect(stock).toBeFocused();
    await expect(stock).toHaveAttribute('aria-invalid', 'true');
    await expect(stock).toHaveAccessibleDescription(/0 a 999999/);
    await stock.fill('3');
    await expect(stock).not.toHaveAttribute('aria-invalid', 'true');
    await page.locator('#product-variants').getByRole('button', { name: 'Pausar', exact: true }).click();
    await save.click();
    const activate = page.locator('#product-variants').getByRole('button', { name: 'Activar', exact: true });
    await expect(activate).toBeFocused();
    await activate.click();
    if (width === 320) await page.getByLabel('Ir a sección del producto').selectOption('product-photos');
    else
      await page
        .getByRole('navigation', { name: 'Secciones del producto' })
        .getByRole('button', { name: 'Fotos' })
        .click();
    const photos = page.locator('#product-photos');
    await expect(photos.getByRole('heading').first()).toBeInViewport({ ratio: 1 });
    await expect(save).toBeInViewport({ ratio: 1 });
    await expect
      .poll(async () =>
        Math.floor((await photos.boundingBox())!.y - (await bar.boundingBox())!.y - (await bar.boundingBox())!.height),
      )
      .toBeGreaterThanOrEqual(-1);
    await fits(page);
    const back = page.getByRole('main').getByRole('link', { name: 'Productos', exact: true });
    await back.click();
    const dialog = page.getByRole('dialog', { name: '¿Salir sin guardar?' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Seguir editando' }).click();
    await expect(title).toHaveValue(product + ' para viajes');
    await expect(stock).toHaveValue('3');
    await back.click();
    await dialog.getByRole('button', { name: 'Salir sin guardar' }).click();
    await expect(page).toHaveURL(origin + root);
    await expect(page.getByText(product, { exact: true })).toBeVisible();
    expect(writes).toEqual([]);
  });
}
test('editor distingue los cambios de condición de los generales y del producto nuevo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 815 });
  await start(page, '/vendedor/productos/editar?id=' + id, 'seller');
  const condition = page.getByRole('combobox', { name: 'Condición del producto' });
  await expect(condition).toBeEnabled();
  await condition.selectOption('new');
  await expect(page.getByRole('button', { name: 'Guardar condición', exact: true })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Guardar cambios', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: /Revisar condición o fotos/ }).click();
  await expect(condition).toBeInViewport();
  await condition.selectOption('');
  await expect(page.getByRole('button', { name: 'Guardar cambios', exact: true })).toBeEnabled();
  await page.goto('/vendedor/productos/editar');
  const create = page.getByRole('button', { name: 'Crear producto', exact: true });
  await expect(create).toBeVisible();
  await create.click();
  await expect(page.getByRole('textbox', { name: 'Nombre', exact: true })).toBeFocused();
  await expect(page.getByLabel('Ir a sección del producto').locator('option')).toHaveCount(4);
  await fits(page);
});

test('perfil móvil valida, compara y conserva campos sin sobrescribir otra edición', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  let remote: Record<string, unknown> | undefined;
  let attempts = 0;
  const patches: Record<string, unknown>[] = [];
  const versions: string[] = [];
  const version2 = '2026-12-21T12:35:01.000Z';
  await page.route('http://127.0.0.1:54831/rest/v1/stores?**', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.continue();
    if (req.method() === 'PATCH') {
      attempts++;
      patches.push(req.postDataJSON());
      versions.push(new URL(req.url()).searchParams.get('updated_at') || '');
      if (attempts === 1) {
        remote = { ...remote, name: 'Tienda del vecino', tagline: 'Esta frase es más reciente', updated_at: version2 };
        return route.fulfill({ status: 200, json: [] });
      }
      remote = { ...remote, ...req.postDataJSON(), updated_at: '2026-12-21T12:36:01.000Z' };
      return route.fulfill({ status: 200, json: remote });
    }
    if (!remote) {
      const res = await route.fetch();
      remote = (await res.json())[0];
      return route.fulfill({ response: res });
    }
    return route.fulfill({ json: [remote] });
  });
  await start(page, '/vendedor/tienda', 'seller');
  const save = page.getByRole('button', { name: 'Guardar perfil', exact: true });
  const name = page.getByRole('textbox', { name: 'Nombre', exact: true });
  await expect(save).toBeDisabled();
  await page.getByLabel('Ir a sección del perfil').selectOption({ label: 'Fotos y color' });
  await expect(page.getByRole('heading', { name: 'Vista previa' })).toBeInViewport();
  await name.fill('a');
  await save.click();
  await expect(name).toBeFocused();
  expect(attempts).toBe(0);
  await name.fill('Nueva tienda');
  await save.click();
  await expect(page.getByRole('heading', { name: 'El perfil cambió mientras editabas' })).toBeVisible();
  expect(patches).toEqual([{ name: 'Nueva tienda' }]);
  const resume = page.getByRole('button', { name: 'Continuar editando' });
  await expect(resume).toBeDisabled();
  await page.getByRole('radio', { name: /Conservar mi cambio/ }).check();
  await resume.click();
  await expect(name).toHaveValue('Nueva tienda');
  await expect(page.getByRole('textbox', { name: 'Frase corta' })).toHaveValue('Esta frase es más reciente');
  expect(attempts).toBe(1);
  await fits(page);
  await save.click();
  await expect(save).toBeDisabled();
  await expect(page.getByText('Perfil actualizado.')).toBeVisible();
  expect(patches).toEqual([{ name: 'Nueva tienda' }, { name: 'Nueva tienda' }]);
  expect(versions[0]).toMatch(/^eq\./);
  expect(versions[1]).toBe('eq.' + version2);
  await fits(page);
});

test('perfil protege tienda, identidad, color por teclado y fotos sin subir', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  let writes = 0;
  page.on('request', (r) => {
    if (r.url().includes('/storage/v1/') || r.method() === 'PATCH') writes++;
  });
  await start(page, '/vendedor/tienda', 'multi');
  const input = page.getByLabel('Cambiar logo', { exact: true });
  await input.setInputFiles({
    name: 'prueba.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yYAAAAASUVORK5CYII=',
      'base64',
    ),
  });
  const preview = page.getByRole('img', { name: 'Logo de la tienda' });
  const src = await preview.getAttribute('src');
  expect(src).toMatch(/^blob:/);
  const name = page.getByRole('textbox', { name: 'Nombre', exact: true });
  await name.fill('Casa nueva');
  await expect(preview).toHaveAttribute('src', src!);
  await page.getByRole('button', { name: 'Deshacer cambio de logo' }).click();
  await expect(preview).toHaveCount(0);
  const first = page.getByRole('radio', { name: 'Jade' });
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Ámbar' })).toBeChecked();
  const picker = page.getByRole('combobox', { name: 'Tienda', exact: true });
  await picker.selectOption({ label: 'Tienda del centro' });
  const dialog = page.getByRole('dialog', { name: '¿Salir sin guardar?' });
  await dialog.getByRole('button', { name: 'Seguir editando' }).click();
  await expect(picker).toHaveValue(id);
  await expect(name).toHaveValue('Casa nueva');
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(name).toHaveValue('Casa nueva');
  await picker.selectOption({ label: 'Tienda del centro' });
  await dialog.getByRole('button', { name: 'Salir sin guardar' }).click();
  await expect(name).toHaveValue('Tienda del centro');
  await expect(page.getByRole('button', { name: 'Guardar perfil' })).toBeDisabled();
  expect(writes).toBe(0);
  await fits(page);
});

for (const width of [320, 1280]) {
  test(`categorías con icono, enlace, visibilidad y revisión a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    const writes: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/rest/v1/categories') && ['PATCH', 'POST'].includes(r.method())) writes.push(r.url());
    });
    await start(page, '/admin/categorias', 'admin');
    await expect(page.getByRole('button', { name: 'Editar Odontología' })).toBeVisible();
    const restricted = page.getByRole('row', { name: /Odontología/ });
    await expect(restricted).toContainText('Siempre');
    await expect(restricted.getByRole('switch')).toHaveCount(1);
    const q = page.getByRole('searchbox', { name: 'Buscar categorías' });
    await q.fill('audifonos');
    await expect(page.getByRole('button', { name: 'Editar Audífonos' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Editar Audio', exact: true })).toHaveCount(0);
    await q.fill('');
    const toggle = page.getByRole('switch', { name: 'Mostrar Audio', exact: true });
    await toggle.click();
    const prompt = page.getByRole('dialog', { name: 'Ocultar categoría' });
    await expect(prompt).toContainText('Audio');
    await prompt.getByRole('button', { name: 'Cancelar' }).click();
    await expect(toggle).toBeChecked();
    await page.getByRole('button', { name: 'Nueva categoría' }).click();
    const dialog = page.getByRole('dialog', { name: 'Nueva categoría' });
    const name = dialog.getByRole('textbox', { name: 'Nombre' });
    await name.fill('Áudio');
    await dialog.getByRole('button', { name: 'Guardar categoría' }).click();
    await expect(dialog.getByText(/Ya existe este enlace/)).toBeVisible();
    await expect(dialog.getByLabel('Enlace de la categoría')).toBeFocused();
    await name.fill('Cámaras y vídeo');
    await dialog.getByLabel('Icono').selectOption({ label: 'Cámara' });
    await expect(dialog.getByText('mayami.app/buscar?category=camaras-y-video')).toBeVisible();
    await expect(dialog.locator('svg.lucide-camera')).toHaveCount(1);
    await dialog.getByLabel('Nivel de riesgo').selectOption('regulated');
    await expect(dialog.getByText(/requieren revisión/)).toBeVisible();
    const order = dialog.getByLabel('Orden', { exact: true });
    await order.fill('3.4');
    await dialog.getByRole('button', { name: 'Guardar categoría' }).click();
    await expect(order).toBeFocused();
    await expect(dialog.getByText(/orden entero/)).toBeVisible();
    expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await page
      .getByRole('dialog', { name: '¿Salir sin guardar?' })
      .getByRole('button', { name: 'Seguir editando' })
      .click();
    await expect(name).toHaveValue('Cámaras y vídeo');
    await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
    await page.getByRole('button', { name: 'Salir sin guardar', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole('button', { name: 'Editar Audio', exact: true }).click();
    const editor = page.getByRole('dialog', { name: 'Editar Audio' });
    await expect(editor.getByRole('combobox', { name: 'Ubicación' })).toBeDisabled();
    await editor.getByLabel('Enlace de la categoría').fill('acustica');
    await editor.getByRole('button', { name: 'Guardar categoría' }).click();
    await expect(editor.getByRole('checkbox')).toBeFocused();
    await fits(page);
    expect(writes).toEqual([]);
  });
}

const localPayments = 'http://127.0.0.1:54831/rest/v1/';
const checkPay = '10000000-0000-4000-8000-000000000050';
const localReview = localPayments + 'rpc/review_payment';
async function payments(page: Page, width: number) {
  await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
  await start(page, '/admin/pagos', 'admin');
  await expect(page.getByRole('button', { name: 'Revisar pago PG-2000' })).toBeVisible();
  await fits(page);
}
async function paymentReview(page: Page) {
  await page.getByRole('button', { name: 'Revisar pago PG-2000' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('REF-1090');
  await expect(dialog).toContainText('2.490,90');
  return dialog;
}

test('pagos, filtro local y cambio entre nota interna y mensaje al comprador', async ({ page }) => {
  const sent: unknown[] = [];
  await page.route(localReview, async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ json: { status: 'rejected' } });
  });
  await payments(page, 320);
  const tabs = page.getByRole('tablist');
  expect(await tabs.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  const filter = page.getByRole('searchbox', { name: /Filtrar pagos/ });
  await filter.fill('Maria');
  await expect(page.getByRole('button', { name: /Revisar pago/ })).toHaveCount(2);
  await filter.fill('REF-1090');
  await expect(page.getByRole('button', { name: /Revisar pago/ })).toHaveCount(1);
  expect(page.url()).not.toContain('REF-');
  const d = await paymentReview(page);
  const button = (name: string) => d.getByRole('button', { name, exact: true });
  await button('Abono parcial').click();
  await d.getByLabel('Nota interna').fill('Privado del equipo');
  const amount = d.getByRole('textbox', { name: 'Monto recibido en VES' });
  for (const bad of ['abc', '0', '-1', '1,999', '9e2', '2490,90', '2490,91', 'Infinity', ' ', '1.2.3']) {
    await amount.fill(bad);
    await expect(amount).toHaveAttribute('aria-invalid', 'true');
    await expect(button('Registrar abono')).toBeDisabled();
  }
  await amount.fill('12,30');
  await expect(button('Registrar abono')).toBeEnabled();
  await button('Volver').click();
  await button('Rechazar').click();
  const reason = d.getByRole('textbox', { name: 'Motivo del rechazo' });
  await expect(reason).toHaveValue('');
  await expect(d).not.toContainText('Privado del equipo');
  await expect(button('Rechazar pago')).toBeDisabled();
  await reason.fill('Revisa el número de referencia');
  await button('Volver').click();
  await button('Abono parcial').click();
  await expect(d.getByLabel('Nota interna')).toHaveValue('Privado del equipo');
  await button('Volver').click();
  await button('Rechazar').click();
  expect(sent).toHaveLength(0);
  await button('Rechazar pago').click();
  await expect(d).toHaveCount(0);
  expect(sent).toEqual([
    { p_payment_id: checkPay, p_approve: false, p_amount_received: null, p_reason: 'Revisa el número de referencia' },
  ]);
  await page.getByRole('tab', { name: 'Confirmados' }).click();
  await expect(page.getByRole('button', { name: 'Ver pago PG-2003' })).toBeVisible();
  await expect(filter).toHaveValue('');
  await expect(page).toHaveURL(/tab=confirmed/);
  await page.getByRole('tab', { name: 'Rechazados' }).click();
  await page.getByRole('button', { name: 'Ver pago PG-2004' }).click();
  await expect(d).toContainText('Revisa la referencia de prueba');
  await expect(button('Monto completo')).toHaveCount(0);
  await fits(page);
});
for (const mode of ['parcial', 'total']) {
  test('pagos, verificación ' + mode + ' explícita y sin doble envío', async ({ page }) => {
    const sent: unknown[] = [];
    let release!: () => void;
    const waitForTest = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(localReview, async (route) => {
      sent.push(route.request().postDataJSON());
      await waitForTest;
      await route.fulfill({ json: { status: 'confirmed' } });
    });
    await payments(page, mode === 'total' ? 1280 : 390);
    const d = await paymentReview(page);
    const button = (name: string) => d.getByRole('button', { name, exact: true });
    await button('Abono parcial').click();
    const amount = d.getByRole('textbox', { name: 'Monto recibido en VES' });
    await amount.fill('1.200,50');
    await expect(button('Registrar abono')).toBeDisabled();
    await d.getByLabel('Nota interna').fill('Abono de prueba');
    await expect(d).toContainText('Vas a registrar Bs. 1.200,50');
    if (mode === 'total') {
      await button('Volver').click();
      await button('Monto completo').click();
      await expect(d).not.toContainText('Abono de prueba');
      await expect(d).toContainText('se actualizará el saldo');
    }
    expect(sent).toHaveLength(0);
    const send = button(mode === 'total' ? 'Confirmar total' : 'Registrar abono');
    try {
      await send.click();
      await expect.poll(() => sent.length).toBe(1);
      await expect(d).toHaveAttribute('aria-busy', 'true');
      await expect(button('Volver')).toBeDisabled();
      await page.keyboard.press('Escape');
      await expect(d).toBeVisible();
    } finally {
      release();
    }
    await expect(d).toHaveCount(0);
    expect(sent).toEqual([
      {
        p_payment_id: checkPay,
        p_approve: true,
        p_amount_received: mode === 'parcial' ? 1200.5 : null,
        p_reason: mode === 'parcial' ? 'Abono de prueba' : null,
      },
    ]);
    await fits(page);
  });
}
test('pagos, bloquea una decisión sobre un registro cambiado mientras se revisaba', async ({ page }) => {
  let requests = 0,
    checks = 0;
  await page.route(localReview, (route) => {
    requests++;
    return route.abort();
  });
  await page.route(localPayments + 'payments?**', async (route) => {
    if (new URL(route.request().url()).searchParams.get('id') !== 'eq.' + checkPay) return route.continue();
    checks++;
    const pay = await route.fetch();
    const latest = await pay.json();
    const update = { ...(Array.isArray(latest) ? latest[0] : latest), status: 'confirmed' };
    return route.fulfill({ json: Array.isArray(latest) ? [update] : update });
  });
  await payments(page, 320);
  const d = await paymentReview(page);
  await d.getByRole('button', { name: 'Monto completo' }).click();
  await d.getByRole('button', { name: 'Confirmar total' }).click();
  await expect(d.getByRole('alert')).toContainText('El pago cambió');
  await expect(d.getByRole('button', { name: 'Confirmar total' })).toHaveCount(0);
  expect(checks).toBe(1);
  expect(requests).toBe(0);
});
test('pagos, no reintenta una decisión con resultado incierto', async ({ page }) => {
  let requests = 0;
  await page.route(localReview, (route) => {
    requests++;
    return route.fulfill({ status: 503, json: { message: 'Respuesta interrumpida' } });
  });
  await payments(page, 1280);
  const d = await paymentReview(page);
  await d.getByRole('button', { name: 'Monto completo' }).click();
  await d.getByRole('button', { name: 'Confirmar total' }).click();
  await expect(d.getByRole('alert')).toContainText('No pudimos comprobar el resultado');
  await d.getByRole('button', { name: 'Volver a la lista' }).click();
  await expect(d).toHaveCount(0);
  expect(requests).toBe(1);
});

test('pagos, el historial se recorre sin perder los registros del límite de página', async ({ page }) => {
  const calls: number[] = [];
  await page.route(localPayments + 'payments?**', async (route) => {
    const params = new URL(route.request().url()).searchParams;
    const offset = Number(params.get('offset'));
    const limit = Number(params.get('limit'));
    const response = await route.fetch();
    const sample = (await response.json())[0];
    calls.push(offset);
    const all = Array.from({ length: 201 }, (_, i) => ({
      ...sample,
      id: '90000000-0000-4000-8000-' + String(i).padStart(12, '0'),
      number: 'PG-' + (2000 + i),
    }));
    await route.fulfill({ json: all.slice(offset, offset + limit) });
  });
  await payments(page, 320);
  const next = page.getByRole('button', { name: 'Siguiente', exact: true });
  const prior = page.getByRole('button', { name: 'Anterior', exact: true });
  const rows = page.getByRole('button', { name: /Revisar pago/ });
  await expect(rows).toHaveCount(100);
  await expect(rows.last()).toHaveAccessibleName('Revisar pago PG-2099');
  await expect(page.getByRole('status').filter({ hasText: '100 pagos en esta página' })).toBeVisible();
  await next.click();
  await expect(rows.first()).toHaveAccessibleName('Revisar pago PG-2100');
  await expect(rows.last()).toHaveAccessibleName('Revisar pago PG-2199');
  await fits(page);
  await next.click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveAccessibleName('Revisar pago PG-2200');
  await expect(next).toHaveCount(0);
  await prior.click();
  await expect(rows.first()).toHaveAccessibleName('Revisar pago PG-2100');
  expect(calls).toEqual(expect.arrayContaining([0, 100, 200]));
});

test('pagos, botones legibles y columnas completas en portátiles y escritorio', async ({ page }) => {
  await payments(page, 1280);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1080, 1140, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 720 });
    await fits(page);
    const list = page.locator('.payment-list');
    const layout = await list.evaluate((el) => ({
      overflow: el.scrollWidth - el.clientWidth,
      heights: [...el.querySelectorAll('button')].map((btn) => btn.getBoundingClientRect().height),
      truncated: [...el.querySelectorAll('td')].filter((td) => td.scrollWidth - td.clientWidth > 1).length,
    }));
    expect(layout.overflow, 'pagos ' + width).toBeLessThanOrEqual(1);
    expect(layout.truncated, 'celdas ' + width).toBe(0);
    expect(layout.heights, 'acciones ' + width).toHaveLength(3);
    expect(Math.max(...layout.heights), 'botones ' + width).toBeLessThanOrEqual(46);
  }
});

const draftId = '10000000-0000-4000-8000-000000000060';
const rpcPayout = localPayments + 'rpc/';
const storeName = 'Tienda de prueba';
async function openLedger(page: Page, width = 320, role = 'admin') {
  await page.setViewportSize({ width, height: width === 320 ? 568 : 780 });
  await start(page, role === 'admin' ? '/admin/liquidaciones' : '/vendedor/balance', role);
  await expect(page.getByRole('region', { name: 'Resumen del saldo' })).toContainText('200,10');
  await expect(page.getByRole('row', { name: /Corte semanal/ })).toBeVisible();
  await fits(page);
}
async function mockLedger(page: Page, status = 200) {
  const calls: { name: string; body: unknown }[] = [];
  for (const name of ['create_payout', 'post_adjustment', 'mark_payout_paid', 'cancel_payout']) {
    await page.route(rpcPayout + name, async (r) => {
      calls.push({ name, body: r.request().postDataJSON() });
      if (status === 503) return r.fulfill({ status, json: { message: 'Interrumpida' } });
      if (['cancel_payout', 'mark_payout_paid'].includes(name)) return r.fulfill({ status: 204 });
      return r.fulfill({ json: draftId });
    });
  }
  return calls;
}
test('liquidaciones, el vendedor solo ve su tienda, sin acciones, y conserva el historial por estado', async ({
  page,
}) => {
  const calls = await mockLedger(page);
  const scopes: string[] = [];
  await page.route(localPayments + 'payouts?**', (route) => {
    scopes.push(new URL(route.request().url()).searchParams.get('store_id') ?? '');
    return route.continue();
  });
  await openLedger(page, 320, 'seller');
  await expect(
    page.getByRole('button', { name: /Programar pago|Registrar pago|Ajustar saldo|Anular liquidación/ }),
  ).toHaveCount(0);
  const filter = page.getByRole('combobox', { name: 'Estado de la liquidación' });
  await filter.selectOption('paid');
  await expect(page.getByText('Corte semanal')).toHaveCount(0);
  await expect(page.getByText('Pago móvil', { exact: true })).toBeVisible();
  await expect(page.getByText(/REF-LQ/)).toBeVisible();
  expect(page.url()).not.toContain('REF-LQ');
  await filter.selectOption('cancelled');
  await expect(page.getByText('Anulada', { exact: true })).toBeVisible();
  expect(scopes.length).toBeGreaterThanOrEqual(3);
  expect([...new Set(scopes)]).toEqual(['eq.' + id]);
  expect(calls).toEqual([]);
  await fits(page);
});
test('liquidaciones, monto reservado, campos limpios y revisión antes de programar', async ({ page }) => {
  const calls = await mockLedger(page);
  await openLedger(page);
  const open = page.getByRole('button', { name: 'Programar pago a ' + storeName });
  await open.click();
  const modal = page.getByRole('dialog');
  const input = modal.getByLabel('Monto en USD');
  const submit = modal.getByRole('button', { name: 'Programar pago' });
  for (const bad of ['', '0', '-12', '12.300', '200,11', '1e2', 'text']) {
    await input.fill(bad);
    await expect(submit).toBeDisabled();
  }
  await modal.getByRole('button', { name: 'Usar todo lo disponible' }).click();
  await expect(input).toHaveValue('200,10');
  await modal.getByLabel(/Nota para el vendedor/).fill('Corte visible');
  await modal.getByRole('checkbox').check();
  await input.fill('10,50');
  await expect(submit).toBeDisabled();
  await modal.getByRole('button', { name: 'Volver' }).click();
  await open.click();
  await expect(input).toHaveValue('');
  await expect(modal.getByLabel(/Nota para el vendedor/)).toHaveValue('');
  await input.fill('105,70');
  await modal.getByLabel(/Nota para el vendedor/).fill(' Segundo corte ');
  await modal.getByRole('checkbox', { name: /Programar .*105,70/ }).check();
  await fits(page);
  await submit.dblclick();
  await expect(modal).toHaveCount(0);
  expect(calls).toEqual([
    { name: 'create_payout', body: { p_store_id: id, p_amount: 105.7, p_notes: 'Segundo corte' } },
  ]);
});
test('liquidaciones, el ajuste muestra el efecto y distingue el cargo del crédito', async ({ page }) => {
  const calls = await mockLedger(page);
  await openLedger(page, 1280);
  await page.getByRole('button', { name: 'Ajustar saldo de ' + storeName }).click();
  const modal = page.getByRole('dialog');
  const type = modal.getByRole('combobox', { name: 'Tipo de ajuste' });
  const input = modal.getByLabel('Monto en USD');
  await expect(type).toHaveValue('');
  await type.selectOption('credit');
  await input.fill('10,15');
  await expect(modal).toContainText('230,45');
  await modal.getByLabel('Motivo del ajuste').fill('Revisión de prueba');
  await modal.getByRole('checkbox').check();
  await type.selectOption('debit');
  await expect(modal.getByRole('button', { name: 'Descontar' })).toBeDisabled();
  await input.fill('-10,15');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await input.fill('10,15');
  await expect(modal).toContainText('210,15');
  await modal.getByRole('checkbox', { name: /Descontar/ }).check();
  await modal.getByRole('button', { name: 'Descontar' }).click();
  await expect(modal).toHaveCount(0);
  expect(calls).toEqual([
    { name: 'post_adjustment', body: { p_store_id: id, p_amount: -10.15, p_memo: 'Revisión de prueba' } },
  ]);
});
test('liquidaciones, cancelar requiere confirmar y registrar exige referencia y medio explícito', async ({ page }) => {
  const calls = await mockLedger(page);
  await openLedger(page);
  const cancel = page.getByRole('button', { name: 'Anular liquidación de ' + storeName });
  await cancel.click();
  const modal = page.getByRole('dialog');
  await expect(modal).toContainText('20,20');
  await modal.getByRole('button', { name: 'Conservar' }).click();
  expect(calls).toEqual([]);
  await page.getByRole('button', { name: 'Registrar pago a ' + storeName }).click();
  const submit = modal.getByRole('button', { name: 'Registrar pago' });
  await expect(modal.getByLabel('Medio de pago')).toHaveValue('');
  await modal.getByRole('textbox', { name: 'Referencia', exact: true }).fill('AB-123');
  await expect(submit).toBeDisabled();
  await modal.getByLabel('Medio de pago').selectOption('pago_movil');
  await modal.getByRole('checkbox', { name: /Ya pagué.*AB-123/ }).check();
  await modal.getByRole('textbox', { name: 'Referencia', exact: true }).fill('AB-124');
  await expect(submit).toBeDisabled();
  await modal.getByRole('checkbox', { name: /AB-124/ }).check();
  await submit.click();
  await expect(modal).toHaveCount(0);
  expect(calls).toEqual([
    { name: 'mark_payout_paid', body: { p_payout_id: draftId, p_method: 'pago_movil', p_reference: 'AB-124' } },
  ]);
});
test('liquidaciones, detecta otro saldo sin enviar operaciones', async ({ page }) => {
  const calls = await mockLedger(page);
  await openLedger(page, 390);
  await page.getByRole('button', { name: /Programar pago a/ }).click();
  const modal = page.getByRole('dialog');
  await modal.getByLabel('Monto en USD').fill('50');
  await modal.getByRole('checkbox').check();
  await page.route(rpcPayout + 'seller_balance', (r) =>
    r.fulfill({ json: { available_usd: 12, scheduled_usd: 0, paid_out_usd: 0, pending_usd: 0, commissions_usd: 0 } }),
  );
  await modal.getByRole('button', { name: 'Programar pago' }).click();
  await expect(modal).toContainText('No se envió la operación');
  await modal.getByRole('button', { name: 'Volver a la lista' }).click();
  await expect(page.getByRole('region', { name: 'Resumen del saldo' })).toContainText('12,00');
  expect(calls).toEqual([]);
});
test('liquidaciones, una respuesta perdida no repite la anulación', async ({ page }) => {
  const calls = await mockLedger(page, 503);
  await openLedger(page, 1280);
  await page.getByRole('button', { name: /Anular liquidación de/ }).click();
  const modal = page.getByRole('dialog');
  await modal.getByRole('button', { name: 'Anular liquidación' }).click();
  await expect(modal).toContainText('No pudimos comprobar el resultado');
  await modal.getByRole('button', { name: 'Volver a la lista' }).click();
  expect(calls).toEqual([{ name: 'cancel_payout', body: { p_payout_id: draftId } }]);
});

test('liquidaciones, el cambio entre tiendas descarta historial y filtros previos', async ({ page }) => {
  await openLedger(page, 1280, 'multi');
  const selector = page.getByRole('combobox', { name: 'Tienda', exact: true });
  const filter = page.getByRole('combobox', { name: 'Estado de la liquidación' });
  await filter.selectOption('paid');
  await expect(page.getByText(/REF-LQ/)).toBeVisible();
  await selector.selectOption({ label: 'Tienda del centro' });
  await expect(filter).toHaveValue('');
  await expect(page.getByText('Aún no hay liquidaciones')).toBeVisible();
  await expect(page.getByText(/REF-LQ/)).toHaveCount(0);
  await selector.selectOption(id);
  await expect(page.getByRole('row', { name: /Corte semanal/ })).toBeVisible();
});
test('liquidaciones, un saldo incompleto no equivale a cero y admite recarga', async ({ page }) => {
  let partial = true;
  await page.route(rpcPayout + 'seller_balance', (route) =>
    partial ? route.fulfill({ json: { available_usd: 20 } }) : route.continue(),
  );
  await page.setViewportSize({ width: 390, height: 730 });
  await start(page, '/admin/liquidaciones', 'admin');
  await expect(page.getByText('Saldo total sin confirmar')).toBeVisible({ timeout: 12000 });
  await expect(page.getByRole('region', { name: 'Resumen del saldo' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Programar pago a/ })).toHaveCount(0);
  partial = false;
  await page
    .getByRole('row', { name: /Faltan datos/ })
    .getByRole('button', { name: 'Reintentar' })
    .click();
  await expect(page.getByRole('region', { name: 'Resumen del saldo' })).toContainText('200,10');
});
for (const width of [320, 1280])
  test('ventas, reembolsos, cancelaciones y filtros por producto a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await start(page, '/vendedor/ventas', 'seller');
    const totals = page.getByRole('region', { name: 'Totales de ventas visibles' });
    await expect(totals).toContainText('125,00');
    await expect(totals).toContainText('150,00');
    await expect(totals).toContainText('25,00');
    await expect(totals).toContainText('15,00');
    await expect(page.getByRole('row', { name: /Producto devuelto/ })).toContainText('Consultar balance');
    await expect(page.getByRole('row', { name: /Audífonos/ })).toContainText('Pago parcial');
    await expect(page.getByRole('row', { name: /Audífonos/ })).toContainText('En camino');
    await fits(page);
    const search = page.getByRole('searchbox', { name: /Buscar venta/ });
    await search.fill('audifonos');
    await expect(totals).toContainText('45,00');
    await expect(page.getByRole('row', { name: /Producto devuelto/ })).toHaveCount(0);
    expect(page.url()).not.toContain('audifonos');
    await page.getByLabel('Filtrar ventas').selectOption('cancelled');
    await page.getByRole('button', { name: 'Limpiar filtros' }).click();
    await expect(search).toHaveValue('');
    await page.getByLabel('Filtrar ventas').selectOption('cancelled');
    await expect(totals).toHaveCount(0);
    await expect(page.getByText('Cancelada', { exact: true })).toBeVisible();
    await page.getByLabel('Periodo').selectOption('7');
    await expect(page.getByLabel('Filtrar ventas')).toHaveValue('');
    await expect(totals).toContainText('125,00');
    await page.getByRole('link', { name: 'Ver balance' }).click();
    await expect(page.getByRole('heading', { name: 'Balance', exact: true })).toBeVisible();
  });
test('ventas, avisa cuando el servidor alcanza su límite de 500 líneas', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 780 });
  await page.route(rpcPayout + 'seller_sales', async (route) => {
    const data = await (await route.fetch()).json();
    return route.fulfill({
      json: Array.from({ length: 500 }, (_, i) => ({ ...data[0], id: 'linea-' + i, order_number: 'P-' + i })),
    });
  });
  await start(page, '/vendedor/ventas', 'seller');
  await expect(page.getByText('Solo las últimas 500 líneas de venta')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Totales de ventas visibles' })).toContainText('22.500,00');
  const rows = page.getByRole('row');
  await expect(rows).toHaveCount(26);
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await expect(rows.nth(1)).toContainText('P-25');
  await page.getByRole('searchbox', { name: /Buscar venta/ }).fill('P-499');
  await expect(rows).toHaveCount(2);
  await expect(rows.last()).toContainText('P-499');
  await expect(page.getByRole('region', { name: 'Totales de ventas visibles' })).toContainText('45,00');
  await fits(page);
});
