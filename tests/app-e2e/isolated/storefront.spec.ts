import { verifyAssetRecovery, ignorePhotoFailure } from './static-transition';
import { interruptions, verifyInterruption } from './cart-recovery';
import { transfers, verifyTransfer } from './guest-transfer';
import { cartCases, quantityDemo, variantId } from './cart-quantity';
import { savedItems } from './saved-items';
import { buyerPreferences } from './buyer-preferences';
import { cancellationCases, observeCancel } from './buyer-cancel';
import { test, expect, type Page } from '@playwright/test';
import { addresses, version } from './address-fixture';
import { buyerSupport, claimKey } from './buyer-claim-fixture';
import { intactLabels } from './control-labels';
import { simulateRatings } from './buyer-review-fixture';
import { opinionFixture } from './review-controls';

const shop = 'http://127.0.0.1:3226';
const api = 'http://127.0.0.1:54832';
const title = 'Audífonos inalámbricos con cancelación de ruido';
const item = '/p/i/oKAAAAAAQACAAAAAAAAAAQ';
const example = 'a0a00000-0000-4000-8000-000000000801';

test.beforeEach(async ({ context }) => {
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return [shop, api].includes(url.origin) ? route.continue() : route.abort();
  });
});
async function fits(page: Page) {
  await intactLabels(page);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))
    .toBeLessThanOrEqual(1);
}
async function open(page: Page, path: string) {
  const res = await page.goto(path);
  expect(res?.ok(), path).toBe(true);
  await page.waitForLoadState('networkidle');
  await expect(
    page.getByText(/Application error|No pudimos cargar (esta|el producto)|Internal Server Error/i),
  ).toHaveCount(0);
  await fits(page);
}

for (const width of [320, 390, 768, 1280]) {
  test('categorías, búsqueda y colores a ' + width, async ({ page }) => {
    const mobile = width <= 860;
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await page.emulateMedia({ colorScheme: width === 320 || width === 1280 ? 'dark' : 'light' });
    await open(page, '/');
    const nav = page.getByRole('navigation', { name: 'Categorías', exact: true });
    await expect(nav.getByRole('link')).toHaveCount(8);
    if (mobile) {
      await expect(nav.locator('img')).toHaveCount(0);
      await expect(nav.locator('svg.market-category-icon')).toHaveCount(7);
      await expect(nav.getByRole('link', { name: 'Belleza' }).locator('svg.lucide-brush')).toBeVisible();
    } else {
      await expect(nav.locator('img').first()).toBeVisible();
    }
    const search = page.getByRole('combobox', { name: 'Buscar productos' });
    await search.fill('usb-c');
    const list = page.getByRole('listbox', { name: 'Sugerencias' });
    await expect(list.getByRole('option')).toHaveCount(5);
    await expect(list.locator('mark').first()).toHaveText(/USB/);
    const scroll = await page.evaluate(() => window.scrollY);
    await search.press('ArrowUp');
    await expect(list.getByRole('option').last()).toHaveAttribute('aria-selected', 'true');
    await expect
      .poll(() =>
        list.evaluate((el) => {
          const box = el.getBoundingClientRect(),
            last = el.lastElementChild!.getBoundingClientRect();
          return last.bottom <= box.bottom + 1;
        }),
      )
      .toBe(true);
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
    await fits(page);
    await search.press('Escape');
    await expect(list).toHaveCount(0);
    await nav.getByRole('link', { name: 'Audio', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Audio', level: 1 })).toBeVisible();
    const colors = page.getByRole('navigation', { name: 'Colores de ' + title });
    await expect(colors.getByRole('link', { name: 'Color Azul, agotado' })).toHaveAttribute('data-sold-out', 'true');
    await expect(colors.getByRole('link', { name: 'Color Verde' })).toHaveAttribute('href', /\?v=/);
    expect(await colors.evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(60);
    await fits(page);
    await colors.getByRole('link', { name: 'Color Blanco' }).click();
    await expect(page.getByRole('button', { name: 'Color Blanco' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('main')).toContainText('37,50');
    await expect(page.getByText('Aún no hay fotos de esta opción.')).toBeVisible();
    await page.getByRole('button', { name: 'Color Verde' }).click();
    await expect(page.getByRole('button', { name: 'Color Verde' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('main')).toContainText('29,90');
    await expect(page.getByText('Aún no hay fotos de esta opción.')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Agregar al carrito', exact: true })).toBeEnabled();
    await fits(page);
    expect(errors).toEqual([]);
  });
}
test('el carrito invitado conserva variante, cantidad y destino de acceso', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, item);
  await page.getByRole('button', { name: 'Color Blanco' }).click();
  await page.getByRole('button', { name: /Aumentar cantidad/ }).click();
  await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
  await page.getByRole('button', { name: 'Ver carrito', exact: true }).click();
  await expect(page).toHaveURL(/\/carrito/);
  await expect(page.locator('main')).toContainText('Blanco');
  await expect(page.locator('main')).toContainText('75,00');
  await expect(page.getByTestId('cart-checkout')).toHaveAttribute('href', /cuenta.*checkout/);
  await fits(page);
  await page.reload();
  await expect(page.locator('main')).toContainText('75,00');
  await page.getByTestId('cart-checkout').click();
  await expect(page).toHaveURL(/cuenta.*checkout/);
  await fits(page);
});
test('una vista previa fallida no bloquea la búsqueda completa', async ({ page }) => {
  await page.route('**/api/suggestions', (route) => route.fulfill({ status: 503, json: [] }));
  await open(page, '/');
  const search = page.getByRole('combobox', { name: 'Buscar productos' });
  await search.fill('USB-C');
  await expect(page.getByText('Sugerencias no disponibles. Puedes buscar igual.')).toBeVisible();
  await search.press('Enter');
  await expect(page).toHaveURL(/buscar\?q=USB-C/);
  await expect(page.getByRole('link', { name: 'Cable USB-C de carga rápida de 100 W', exact: true })).toBeVisible();
});

const pages = [
  '/',
  '/buscar',
  '/buscar?q=zzz-sin-coincidencias',
  '/buscar?category=audio',
  '/buscar?availability=available',
  '/p/audifonos-anc-over-ear',
  item,
  '/tienda/tienda-de-prueba',
  '/carrito',
  '/favoritos',
  '/cuenta',
  '/registro',
  '/recuperar',
  '/checkout',
  '/direcciones',
  '/notificaciones',
  '/pedidos',
  '/pedidos/' + example,
  '/pagar/' + example,
  '/eliminar-cuenta',
  '/contacto',
  '/devoluciones',
  '/privacidad',
  '/terminos',
  '/auth/callback',
];
for (const width of [320, 1280]) {
  test('recorrido público y acceso a ' + width, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: width === 320 ? 640 : 800 });
    await page.emulateMedia({ colorScheme: width === 320 ? 'dark' : 'light' });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(page.url() + ': ' + e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + new URL(r.url()).pathname);
    });
    const evidence: string[] = [];
    for (const path of pages) {
      await test.step(path, async () => {
        await open(page, path);
        const main = page.getByRole('main');
        await expect(main).toBeVisible();
        await expect.poll(async () => (await main.innerText()).trim().length).toBeGreaterThan(10);
        const heading = await main
          .locator('h1, h2')
          .first()
          .textContent({ timeout: 800 })
          .catch(() => '');
        evidence.push(path + ' ' + (heading || (await main.innerText()).slice(0, 48)));
      });
    }
    console.log('Recorrido', width, evidence.join(' • '));
    expect(errors).toEqual([]);
  });
}

async function signIn(page: Page) {
  await open(page, '/cuenta');
  const email = page.getByRole('button', { name: 'Continuar con correo' });
  if (await email.isVisible()) await email.click();
  await page.locator('main input[type=email]').fill('buyer@example.com');
  await page.locator('main input[type=password]').fill('LocalFixture-26');
  // networkidle can still describe the guest document after an in-place sign-in.
  // Wait for the buyer's cart instead of abandoning the preflight on WebKit.
  const firstCart = page.waitForResponse(
    (res) => res.url() === api + '/rest/v1/rpc/cart_summary_reviewed' && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mi cuenta', level: 1 })).toBeVisible();
  const summary = await firstCart;
  expect(summary.ok()).toBe(true);
  await summary.finished();
  await page.waitForLoadState('networkidle');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
}

for (const width of [320, 1280]) {
  test('cuenta de prueba con carrito, dirección, pedido y pago a ' + width, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width, height: width === 320 ? 640 : 800 });
    await page.emulateMedia({ colorScheme: width === 320 ? 'light' : 'dark' });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(page.url() + ': ' + e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + new URL(r.url()).pathname);
    });
    await signIn(page);
    await fits(page);
    if (width === 320) await expect(page.locator('#header-product-query')).toHaveAttribute('placeholder', 'Buscar');
    const seller = page.locator('details.selling-help');
    await expect(seller).not.toHaveAttribute('open', '');
    await seller.locator('summary').click();
    await expect(seller.getByRole('link', { name: 'Contactar con MAYAMI' })).toHaveAttribute('href', '/contacto');
    await expect(page.getByRole('link', { name: 'Administrar tienda' })).toHaveCount(0);
    for (const [route, marker] of [
      ['/favoritos', title],
      ['/carrito', title],
      ['/direcciones', 'Casa de prueba'],
      ['/checkout', 'Entrega a domicilio'],
      ['/pedidos', 'PR-1024'],
      ['/pedidos/' + example, 'PR-1024'],
      ['/pagar/' + example, 'PR-1024'],
      ['/notificaciones', 'Notificaciones'],
      ['/eliminar-cuenta', 'cuenta'],
    ] as const) {
      await test.step(route, async () => {
        await open(page, route);
        if (route === '/checkout') await page.getByRole('button', { name: 'Continuar a entregas' }).click();
        await expect(page.locator('main')).toContainText(marker);
        if (route === '/checkout') {
          await expect(page.locator('main')).toContainText('33,90');
          await page.getByRole('radio', { name: /Retiro en tienda/ }).check();
          await expect(page.locator('main')).not.toContainText('33,90');
          await expect(page.locator('main')).toContainText('29,90');
          await page.getByRole('button', { name: 'Elegir plan de pago' }).click();
          await page.getByRole('button', { name: 'Revisar pedido' }).click();
          await expect(page.getByRole('button', { name: 'Confirmar pedido' })).toBeDisabled();
          await expect(page.getByTestId('checkout-methods-unavailable')).toContainText('Tu carrito se conserva');
          if (width === 320) {
            const dock = page.locator('.checkout-actions');
            expect((await dock.boundingBox())!.height).toBeLessThan(128);
          }
          await expect(page.locator('main')).toContainText('Retiro en tienda');
          await fits(page);
          await page.getByRole('button', { name: 'Volver al paso anterior' }).click();
          await expect(page.getByRole('button', { name: 'Revisar pedido' })).toBeVisible();
        } else if (route.startsWith('/pagar/')) {
          await expect(page.locator('main')).toContainText('No hay métodos disponibles');
        }
        await fits(page);
      });
    }
    await open(page, '/cuenta');
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page.getByRole('heading', { name: 'Entra a tu cuenta' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    expect(errors).toEqual([]);
  });
}

test('el logo de inicio y registro queda centrado y separado de la ayuda', async ({ page }) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const route of ['/cuenta', '/registro', '/recuperar']) {
      await open(page, route);
      const cover = page.locator('.access-cover');
      await expect(cover).toBeVisible();
      const art = await cover.locator('img').boundingBox(),
        help = await cover.getByRole('link', { name: 'Ayuda' }).boundingBox();
      const frame = await cover.boundingBox();
      expect(Math.abs(art!.x + art!.width / 2 - (frame!.x + frame!.width / 2))).toBeLessThan(1);
      expect(art!.x + art!.width + 8, route + ' width ' + width).toBeLessThanOrEqual(help!.x);
      expect(art!.width).toBeGreaterThanOrEqual(116);
    }
  }
});

test('el historial encuentra un artículo oculto, permite limpiar y no invita a pagar durante revisión', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await signIn(page);
  const rows: string[] = [];
  await page.route(api + '/rest/v1/orders?*', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const url = new URL(route.request().url());
    const res = await route.fetch({ maxRedirects: 0 });
    const data = await res.json();
    rows.push([url.searchParams.get('buyer_id'), url.searchParams.get('select')].join(' '));
    if (!url.searchParams.has('id') && Array.isArray(data)) {
      const base = data[0];
      return route.fulfill({
        response: res,
        json: [
          { ...base, payments: [{ status: 'pending_verification' }] },
          {
            ...base,
            id: 'pr-4501',
            number: 'PR-4501',
            order_items: [
              { ...base.order_items[0], quantity: 3 },
              { title: 'Cable USB-C', image_path: null, quantity: 1 },
            ],
          },
          { ...base, id: 'pr-4502', number: 'PR-4502', status: 'cancelled' },
          { ...base, id: 'pr-4503', number: 'PR-4503', status: 'completed', payment_status: 'paid' },
        ],
      });
    }
    const detail = {
      ...(Array.isArray(data) ? data[0] : data),
      payments: [{ id: 'pend-1', number: 'REC-1', amount: 33.9, currency: 'USD', status: 'pending_verification' }],
    };
    return route.fulfill({ response: res, json: Array.isArray(data) ? [detail] : detail });
  });
  await open(page, '/pedidos');
  const history = page.locator('.order-list-row');
  await expect(history).toHaveCount(4);
  expect(rows[0]).toContain('eq.a0a00000-0000-4000-8000-000000000990');
  expect(rows[0]).toContain('payments(status)');
  await expect(history.first()).toContainText('Pago en revisión');
  await expect(history.nth(2)).not.toContainText('Pendiente de pago');
  await expect(history.nth(3)).toContainText('Pagado');
  const input = page.getByRole('searchbox', { name: 'Buscar por producto o número de pedido' });
  await input.fill('usb c');
  await expect(history).toHaveCount(1);
  await expect(history).toContainText('4 unidades');
  await expect(history).toContainText('PR-4501');
  await fits(page);
  await input.fill('inexistente');
  await expect(history).toHaveCount(0);
  await page.getByRole('button', { name: 'Ver todos mis pedidos' }).click();
  await expect(input).toBeFocused();
  await input.fill('audifonos');
  await expect(history).toHaveCount(4);
  await input.fill('PR1024');
  await expect(history).toHaveCount(1);
  await expect(page).toHaveURL(shop + '/pedidos');
  await history.click();
  await expect(page.getByRole('heading', { name: 'Tu pago está en revisión' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Continuar al pago' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cancelar pedido' })).toHaveCount(0);
  await expect(page.locator('.delivery-state')).toHaveText('Entrega por coordinar');
  await fits(page);
});

test('la consulta de métodos se recupera sin generar pagos, cotizaciones ni pedidos', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await signIn(page);
  const actions: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && /\/(?:create_payment|submit_payment|checkout_confirm|place_order)/.test(r.url()))
      actions.push(r.url());
  });
  let enabled = false;
  await page.route(api + '/rest/v1/payment_methods?*', async (route) => {
    if (route.request().method() !== 'GET' || !enabled) return route.fallback();
    return route.fulfill({
      response: await route.fetch({ maxRedirects: 0 }),
      json: [
        { code: 'test-wire', enabled: true, name: 'Transferencia de prueba', currency: 'USD' },
        { code: 'off', enabled: false, name: 'Método desactivado', currency: 'USD' },
      ],
    });
  });
  await open(page, '/pagar/' + example);
  await expect(page.getByRole('button', { name: 'Consultar importe a pagar' })).toHaveCount(0);
  const retry = page.getByRole('button', { name: 'Volver a consultar', exact: true });
  await expect(retry).toBeEnabled();
  await retry.click();
  await expect(page.getByText('Aún no hay métodos disponibles')).toBeVisible();
  await expect(retry).toBeEnabled();
  enabled = true;
  await retry.click();
  await expect(page.getByRole('radio', { name: /Transferencia de prueba/ })).toBeVisible();
  await expect(page.getByText('Método desactivado')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Consultar importe a pagar' })).toBeDisabled();
  await expect(page.getByText(/PEDIDO PR-1024/)).toBeVisible();
  await fits(page);
  expect(actions).toEqual([]);
});

for (const width of [320, 1280]) {
  test('precios con coma y corrección de rango a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await open(page, '/buscar?category=audio');
    const toggle = page.getByRole('button', { name: /^Filtros/ });
    if (width === 320) await toggle.click();
    const min = page.getByPlaceholder('Mínimo'),
      max = page.getByPlaceholder('Máximo');
    const submit = page.getByRole('button', { name: 'Aplicar filtros', exact: true });
    await min.fill('1.999');
    await submit.click();
    await expect(min).toBeFocused();
    await expect(min).toHaveAttribute('aria-invalid', 'true');
    await expect(min).toHaveAccessibleDescription(/dos decimales/);
    await min.fill('29,90');
    await max.fill('19,90');
    await submit.click();
    await expect(max).toBeFocused();
    await expect(max).toHaveAccessibleDescription(/máximo debe ser/);
    await max.fill('32.50');
    await expect(page.locator('#price-error')).toHaveCount(0);
    await expect(max).not.toHaveAttribute('aria-invalid', 'true');
    await submit.click();
    await expect(page).toHaveURL(/min=29\.9&max=32\.5/);
    await expect(page.getByRole('link', { name: new RegExp(title) }).first()).toBeVisible();
    await expect(page.getByText('Parlante portátil resistente al agua')).toHaveCount(0);
    await fits(page);
    await open(page, '/buscar?category=audio&min=abc&max=30');
    await expect(page.getByText(/Revisa el rango/)).toBeVisible();
    await expect(page.locator('.search-sort')).toHaveCount(0);
    if (width === 320) await page.getByRole('button', { name: 'Corregir precio' }).click();
    await expect(min).toHaveValue('abc');
    await expect(min).toHaveAttribute('aria-invalid', 'true');
    if (width === 320) {
      await expect(min).toBeFocused();
      await expect(min).toBeInViewport({ ratio: 0.95 });
      await expect(page.locator('#price-error')).toBeInViewport();
      await page.getByRole('button', { name: 'Cancelar' }).click();
    }
    await page.getByRole('link', { name: 'Quitar rango de precios', exact: true }).click();
    await expect(page).toHaveURL(shop + '/buscar?category=audio');
  });
}
test('categoría sin productos sugiere otros departamentos y busca fuera de ella', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, '/buscar?category=descanso');
  await expect(page.getByRole('heading', { name: 'Aún no hay productos en Descanso' })).toBeVisible();
  await expect(page.locator('.filter-toggle, .search-sort, .results-count')).toHaveCount(0);
  const alt = page.getByRole('navigation', { name: 'Otras categorías con productos' });
  await expect(alt.getByRole('link')).toHaveCount(4);
  await expect(alt.getByRole('link', { name: /Audio/ })).toHaveAttribute('href', '/buscar?category=audio');
  const search = page.getByLabel('Buscar en todo el catálogo', { exact: true });
  await search.fill('audífonos');
  await search.press('Enter');
  await expect(page).toHaveURL(shop + '/buscar?q=aud%C3%ADfonos');
  await expect(page.getByText(title, { exact: true }).first()).toBeVisible();
  await fits(page);
});

test('los enlaces antiguos de una tienda conservan búsqueda, categoría y orden en su ruta pública', async ({
  page,
}) => {
  const old = '/buscar?store=tienda-de-prueba&category=audio&q=estuche&sort=price_asc&page=1';
  const result = await page.request.get(shop + old, { maxRedirects: 0 });
  expect(result.status()).toBe(308);
  const destination = result.headers().location;
  if (!destination) throw new Error('El listado antiguo no indicó la dirección actual de la tienda.');
  const location = new URL(destination, shop);
  expect(location.pathname + location.search).toBe('/tienda/tienda-de-prueba?category=audio&q=estuche&sort=price_asc');
  await open(page, old);
  await expect(page).toHaveURL(location.href);
  await expect(page.getByText('Audífonos Bluetooth con estuche de carga USB-C', { exact: true }).first()).toBeVisible();
  await open(page, '/buscar?store=tienda-de-prueba&vista=tienda');
  await expect(page).toHaveURL(shop + '/tienda/tienda-de-prueba?vista=tienda');
  await expect(page.getByText('Envíos nacionales.', { exact: true })).toBeVisible();
});

for (const width of [320, 390]) {
  test('ficha con sesión, opciones y cabecera compacta a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: width === 320 ? 'light' : 'dark' });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + new URL(r.url()).pathname);
    });
    await signIn(page);
    await open(page, item);
    const header = page.locator('header.header');
    await expect(header.getByRole('link', { name: 'Notificaciones' })).toBeVisible();
    const box = await header.boundingBox();
    expect(box!.height).toBeLessThanOrEqual(68);
    for (const control of [
      header.getByRole('link', { name: 'Mi cuenta' }),
      header.getByRole('link', { name: /Carrito/ }),
      header.getByRole('button', { name: 'Abrir búsqueda' }),
    ]) {
      const rect = await control.boundingBox();
      expect(rect!.width).toBeGreaterThanOrEqual(44);
      expect(rect!.height).toBeGreaterThanOrEqual(44);
      expect(rect!.y + rect!.height).toBeLessThanOrEqual(68);
    }
    await header.getByRole('button', { name: 'Abrir búsqueda' }).click();
    const search = page.getByRole('combobox', { name: 'Buscar productos' });
    await expect(search).toBeFocused();
    // The first Escape dismisses the open listbox, the next closes its parent.
    await expect(page.getByRole('listbox', { name: 'Sugerencias' })).toBeVisible();
    await search.press('Escape');
    await expect(search).toHaveAttribute('aria-expanded', 'false');
    await expect(search).toBeFocused();
    await search.press('Escape');
    await expect(header.getByRole('button', { name: 'Abrir búsqueda' })).toBeFocused();
    const gallery = page.getByRole('region', { name: 'Fotografías' });
    const initial = await gallery.boundingBox();
    const choose = page.getByRole('button', { name: /Cambiar opción, seleccionada: Verde/ });
    await choose.click();
    const green = page.getByRole('button', { name: 'Color Verde' }),
      white = page.getByRole('button', { name: 'Color Blanco' }),
      blue = page.getByRole('button', { name: /Color Azul/ });
    await expect(green).toBeInViewport({ ratio: 0.98 });
    if (width === 390)
      expect((await page.getByRole('heading', { level: 1 }).boundingBox())!.y).toBeGreaterThanOrEqual(64);
    await white.click();
    await expect(page).toHaveURL(/\?v=[\w-]{22}$/);
    await expect(page.locator('.purchase-context')).toContainText('37,50');
    await expect(page.getByText('Sin foto de esta opción', { exact: true })).toBeVisible();
    await expect.poll(async () => Math.abs((await gallery.boundingBox())!.height - initial!.height)).toBeLessThan(2);
    await blue.click();
    await expect(page.locator('.purchase-context')).toContainText('Agotado');
    await expect(page.getByRole('button', { name: 'Agregar al carrito', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Elegir otro color' }).click();
    await expect(green).toBeFocused();
    await expect(blue).toHaveAttribute('aria-pressed', 'true');
    await green.click();
    await expect(page.getByRole('button', { name: 'Agregar al carrito', exact: true })).toBeEnabled();
    await expect(page.getByText(/No pudimos comprobar si puedes calificar/)).toHaveCount(0);
    await fits(page);
    expect(errors).toEqual([]);
  });
}
for (const [width, height] of [
  [1024, 768],
  [1280, 720],
  [1440, 900],
] as const) {
  test('ficha completa, envío y zoom a ' + width + 'x' + height, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, item);
    const add = page.getByRole('button', { name: 'Agregar al carrito', exact: true }),
      picture = page.getByRole('button', { name: 'Ampliar imagen 1' });
    await expect(add).toBeEnabled();
    await expect(add).toBeInViewport({ ratio: 0.995 });
    await expect(picture).toBeInViewport({ ratio: 0.995 });
    await expect(page.getByText('Envíos nacionales.', { exact: true })).not.toBeVisible();
    const summary = page.locator('.shipping-details summary');
    await expect(summary).toContainText('Preparación estimada de hasta 1 día');
    await summary.click();
    await expect(page.getByText('Envíos nacionales.', { exact: true })).toBeVisible();
    await expect(page.getByText(/previo al envío/)).toBeVisible();
    await summary.click();
    await picture.click();
    const viewer = page.getByRole('dialog', { name: /Fotos de/ });
    await expect(viewer).toBeVisible();
    await viewer.getByRole('button', { name: 'Acercar foto' }).click();
    await expect(viewer.getByRole('button', { name: 'Restablecer tamaño' })).toBeVisible();
    await viewer.getByRole('button', { name: 'Cerrar galería' }).click();
    await expect(picture).toBeFocused();
    await fits(page);
  });
}

for (const width of [320, 1280]) {
  test('pedido con abono parcial y devolución a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 });
    await signIn(page);
    let closed = false;
    await page.route(api + '/rest/v1/orders?*', async (route) => {
      if (!new URL(route.request().url()).searchParams.has('id')) return route.fallback();
      const res = await route.fetch({ maxRedirects: 0 });
      const data = await res.json();
      const order = {
        ...(Array.isArray(data) ? data[0] : data),
        total_usd: closed ? 0 : 80,
        items_usd: 96,
        paid_usd: 30,
        refunded_usd: closed ? 100 : 20,
        payment_status: closed ? 'refund_due' : 'partially_paid',
        payments: [
          {
            id: 'PAY-926',
            number: 'PG-926',
            amount: 100,
            amount_received: 30,
            currency: 'USD',
            usd_recognized: 30,
            status: 'confirmed',
            created_at: '2026-12-26T09:45:00Z',
            reference: 'AUT-1234567890123456789012345678901234567890',
          },
        ],
        payment_obligations: [
          {
            id: 'ob-1',
            kind: 'full',
            amount_usd: 100,
            paid_usd: 30,
            waived_usd: closed ? 70 : 20,
            seq: 1,
            status: closed ? 'paid' : 'partially_paid',
            due_date: '2026-12-26',
          },
        ],
      };
      return route.fulfill({ response: res, json: Array.isArray(data) ? [order] : order });
    });
    const route = '/pedidos/' + example;
    await open(page, route);
    await expect(page.locator('.order-balance')).toContainText('50,00');
    await expect(page.locator('.purchase-summary')).toContainText(/Total actualizado.*80,00/);
    const plan = page.locator('.payment-schedule').filter({ hasText: 'Plan de pago' });
    await expect(plan).toContainText(/Descontado.*20,00.*Pagado.*30,00.*Por pagar.*50,00/);
    const record = page.locator('.payment-schedule').filter({ hasText: 'PG-926' });
    await expect(record).toContainText(/Reportaste.*100,00.*Recibido.*30,00/);
    await page.getByRole('link', { name: 'Continuar al pago' }).click();
    await expect(page.locator('.payment-due')).toContainText('50,00');
    await fits(page);
    closed = true;
    await open(page, route);
    await expect(page.getByRole('heading', { name: 'Devolución pendiente' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Continuar al pago' })).toHaveCount(0);
    await open(page, '/pagar/' + example);
    await expect(page.getByRole('heading', { name: 'Hay una devolución pendiente a tu favor' })).toBeVisible();
    await expect(page.locator('.payment-due')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Consultar importe a pagar' })).toHaveCount(0);
  });
}

for (const width of [320, 768, 1280]) {
  test('ayuda por tema, enlaces de retorno y correo a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 752 });
    await page.emulateMedia({ colorScheme: width === 768 ? 'dark' : 'light' });
    for (const [path, topic, id] of [
      ['/terminos', 'Pagos, anticipos y cuotas', 'pagos-anticipos-y-cuotas'],
      ['/privacidad', 'Acceso, corrección y eliminación', 'acceso-correccion-y-eliminacion'],
      ['/devoluciones', 'Cancelar antes de la entrega', 'cancelar-antes-de-la-entrega'],
      ['/eliminar-cuenta', 'Revisión de titularidad y operaciones', 'revision-de-titularidad-y-operaciones'],
    ] as const) {
      await open(page, path);
      const nav = page.getByRole('navigation', { name: 'Temas de esta página' });
      if (width < 960) await nav.getByText('Ir a un tema').click();
      await fits(page);
      const link = nav.getByRole('link', { name: topic, exact: true });
      await expect(link).toHaveAttribute('href', '#' + id);
      await link.click();
      await expect(page).toHaveURL(shop + path + '#' + id);
      const heading = page.getByRole('heading', { name: topic, exact: true });
      await expect(heading).toBeInViewport();
      await expect.poll(() => heading.evaluate((h) => h.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
      if (width < 960) {
        await page
          .locator('#' + id)
          .getByRole('link', { name: 'Volver a los temas' })
          .click();
        await expect(nav).toBeInViewport();
      }
    }
    await open(page, '/contacto?desde=' + encodeURIComponent(item));
    const help = page.getByRole('navigation', { name: 'Opciones de ayuda' });
    const href = await help.getByRole('link', { name: 'soporte@mayami.app', exact: true }).getAttribute('href');
    expect(href).toMatch(/^mailto:soporte@mayami\.app\?/);
    expect(new URL(href!).searchParams.get('body')).toContain(item);
    await expect(help.getByRole('button', { name: 'Copiar correo de soporte' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Volver al producto' })).toHaveAttribute('href', item);
    await open(page, '/contacto?desde=%2Fpedidos');
    await expect(page.locator('article a[href="/pedidos"]')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Volver a mis pedidos' })).toBeVisible();
    await expect(help.getByRole('link', { name: 'soporte@mayami.app', exact: true })).toHaveAttribute(
      'href',
      'mailto:soporte@mayami.app',
    );
  });
}

for (const width of [320, 1280]) {
  test('dirección de entrega, autocompletar ciudad, descartar y recuperar guardado a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 750 });
    await page.emulateMedia({ colorScheme: width === 320 ? 'dark' : 'light' });
    const calls = await addresses(page, 'lost');
    await signIn(page);
    await open(page, '/direcciones');
    await page.getByRole('button', { name: 'Agregar dirección' }).click();
    const save = page.getByRole('button', { name: 'Guardar dirección' });
    await save.click();
    const recipient = page.getByLabel('Nombre de quien recibe');
    await expect(recipient).toBeFocused();
    await recipient.fill('Persona de prueba');
    await page.getByLabel('Teléfono', { exact: true }).fill('+58 (412) 123 45 67');
    const city = page.getByLabel('Ciudad', { exact: true });
    await city.fill('Valencia');
    const state = page.getByLabel('Estado', { exact: true });
    await state.selectOption('VE-G');
    await expect(city).toHaveValue('Valencia');
    await state.selectOption('VE-L');
    await expect(city).toHaveValue('');
    await city.fill('meri');
    await page.getByRole('button', { name: 'Mérida', exact: true }).click();
    await expect(city).toHaveValue('Mérida');
    await page.getByRole('textbox', { name: 'Dirección', exact: true }).fill('Calle de prueba 21');
    await page.getByLabel('Nombre de la dirección').fill('Oficina');
    await page.getByText('Municipio, referencia y documento').click();
    const doc = page.getByLabel('Cédula o RIF (opcional)');
    await doc.fill('dato-invalido');
    await page.getByText('Municipio, referencia y documento').click();
    await save.click();
    await expect(doc).toBeFocused();
    await doc.fill('');
    await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Seguir editando' }).click();
    await fits(page);
    await save.click();
    await expect(page.getByRole('heading', { name: 'Oficina' })).toBeVisible();
    expect(calls).toHaveLength(1);
    expect(calls[0]?.values).toMatchObject({
      phone: '+584121234567',
      city: 'Mérida',
      id_document: null,
      is_default: false,
    });
    await fits(page);
  });
  test('dirección, corregir sin salir de la compra y recalcular las entregas a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 770 });
    const calls = await addresses(page);
    await signIn(page);
    await open(page, '/checkout');
    const button = page.getByRole('button', { name: 'Editar dirección Casa de prueba' });
    await button.click();
    await expect(page.getByTestId('checkout-next')).toHaveCount(0);
    await expect(page.locator('.summary-total')).toContainText('Por calcular');
    await page.getByRole('textbox', { name: 'Dirección', exact: true }).fill('Av. Principal edificio 72');
    const recalc = page.waitForResponse(
      (r) => r.url().includes('/rpc/checkout_preview_reviewed') && r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Guardar dirección' }).click();
    await expect(page.getByText(/Av. Principal edificio 72/).first()).toBeVisible();
    expect((await recalc).ok()).toBe(true);
    await expect(page).toHaveURL(shop + '/checkout?plan=full');
    expect(calls).toHaveLength(1);
    expect(calls[0]?.query.get('updated_at')).toBe('eq.' + version);
    expect(calls[0]?.values).not.toHaveProperty('user_id');
    await page.getByRole('button', { name: 'Continuar a entregas' }).click();
    await expect(page.getByText('Entrega a domicilio', { exact: true }).first()).toBeVisible();
    await fits(page);
  });
}
test('dirección editada en otra pestaña no se sobrescribe ni se elimina', async ({ page }) => {
  const calls = await addresses(page, 'stale');
  await signIn(page);
  await open(page, '/direcciones');
  await page.getByRole('button', { name: 'Editar dirección Casa de prueba' }).click();
  await page.getByLabel('Nombre de la dirección').fill('Casa nueva');
  await page.getByRole('button', { name: 'Guardar dirección' }).click();
  await expect(page.getByRole('alert').filter({ hasText: /dirección cambió/ })).toBeVisible();
  await expect(page.getByLabel('Nombre de la dirección')).toHaveValue('Casa nueva');
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await page.getByRole('button', { name: 'Descartar', exact: true }).click();
  await page.getByRole('button', { name: 'Eliminar dirección Casa de prueba' }).click();
  const modal = page.getByRole('dialog');
  await expect(modal).toContainText('Calle de ejemplo');
  await modal.getByRole('button', { name: 'Eliminar dirección' }).click();
  await expect(modal.getByRole('alert')).toContainText('dirección cambió');
  await expect(modal.getByRole('button', { name: 'Eliminar dirección' })).toHaveCount(0);
  expect(calls.map((c) => c.method)).toEqual(['PATCH', 'DELETE']);
  for (const c of calls) expect(c.query.get('updated_at')).toBe('eq.' + version);
});

test('dirección nueva, conservar los campos al tocar otra sección por error', async ({ page }) => {
  await signIn(page);
  await open(page, '/direcciones');
  await page.getByRole('button', { name: 'Agregar dirección' }).click();
  const name = page.getByLabel('Nombre de quien recibe');
  await name.fill('Entrega de prueba');
  const account = page.locator('main').getByRole('link', { name: 'Mi cuenta', exact: true });
  await account.click();
  await page.getByRole('button', { name: 'Seguir editando' }).click();
  await expect(name).toHaveValue('Entrega de prueba');
  await account.click();
  await page.getByRole('button', { name: 'Descartar', exact: true }).click();
  await expect(page).toHaveURL(shop + '/cuenta');
});

for (const width of [320, 1280]) {
  test('posventa · nueva consulta, consentimiento y protección del texto a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 760 });
    const { state, calls, order, delivery } = await buyerSupport(page);
    state.accepted = false;
    await signIn(page);
    await page.goto('/pedidos/' + order);
    await page.getByRole('button', { name: 'Reportar un problema' }).click();
    const panel = page.getByRole('dialog');
    const radio = panel.getByRole('radio', { name: 'Llegó dañado' });
    await expect(radio).not.toBeChecked();
    await radio.check();
    const send = panel.getByRole('button', { name: 'Enviar reclamo' });
    const box = panel.getByRole('textbox', { name: 'Describe el problema' });
    await box.fill('Falta');
    await expect(send).toBeDisabled();
    const detail = 'El artículo llegó con una pieza rota.';
    await box.fill(detail);
    await expect(send).toBeDisabled();
    await page.keyboard.press('Escape');
    await panel.getByRole('button', { name: 'Seguir aquí' }).click();
    await expect(box).toHaveValue(detail);
    await panel.getByRole('checkbox', { name: /He leído y acepto/ }).check();
    await expect(send).toBeEnabled();
    await fits(page);
    await send.click();
    await expect(
      panel.getByRole('region', { name: 'Historial del reclamo' }).getByText(detail, { exact: true }),
    ).toBeVisible();
    expect(calls.map((e) => e.method)).toEqual(['ugc_accept_policy', 'open_claim']);
    expect(calls[1]?.payload).toMatchObject({ p_reason: 'damaged', p_description: detail, p_fulfillment_id: delivery });
    await panel.getByRole('button', { name: 'Cerrar ayuda' }).click();
    await expect(page.getByRole('button', { name: /Reclamo R-2026/ })).toBeVisible();
  });
  test('posventa · historial, intervención y bloqueo de mensajes directos a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 760 });
    const { state, calls, order, claim } = await buyerSupport(page, true);
    state.history = true;
    await signIn(page);
    await page.goto('/pedidos/' + order + '#reclamo-' + claim);
    const panel = page.getByRole('dialog');
    await expect(panel.getByText('Ya revisamos el empaque.')).toBeVisible();
    await expect(panel.getByText('Mensaje retirado por moderación')).toBeVisible();
    await expect(panel.getByText(/Texto retirado|Privado del vendedor/)).toHaveCount(0);
    await panel.getByRole('combobox').selectOption(claimKey(829));
    await expect(panel.getByText('La primera consulta quedó resuelta.', { exact: false })).toBeVisible();
    await expect(panel.getByRole('textbox')).toHaveCount(0);
    await panel.getByRole('combobox').selectOption(claim);
    await panel.getByRole('button', { name: 'Pedir que MAYAMI intervenga' }).click();
    await expect(panel.getByText(/El equipo de MAYAMI revisará/)).toBeVisible();
    expect(calls).toHaveLength(0);
    await panel.getByRole('button', { name: 'Pedir intervención' }).click();
    await expect(panel.getByText(/está revisando tu caso/)).toBeVisible();
    await panel.getByText('Opciones de contacto', { exact: true }).click();
    await panel.getByRole('button', { name: 'Bloquear contacto' }).click();
    await panel.getByRole('button', { name: 'Bloquear', exact: true }).click();
    await expect(panel.getByText(/Solo MAYAMI recibirá/)).toBeVisible();
    await panel.getByRole('textbox', { name: 'Mensaje para MAYAMI' }).fill('Mensaje de prueba para soporte');
    await panel.getByRole('button', { name: 'Enviar mensaje' }).click();
    await expect(
      panel
        .getByRole('region', { name: 'Historial del reclamo' })
        .getByText('Mensaje de prueba para soporte', { exact: true }),
    ).toBeVisible();
    expect(calls.map((e) => e.method)).toEqual(['escalate_claim', 'claim_ugc_set_block', 'post_claim_message']);
    expect(calls.at(-1)?.payload).toMatchObject({ p_claim_id: claim, p_body: 'Mensaje de prueba para soporte' });
    await fits(page);
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(page).toHaveURL(shop + '/pedidos/' + order);
  });
}
for (const existing of [false, true])
  test(
    'posventa · pérdida de respuesta al ' + (existing ? 'responder' : 'abrir') + ' sin duplicar',
    async ({ page }) => {
      const { state, calls, order, claim } = await buyerSupport(page, existing);
      state.fail = existing ? 'post_claim_message' : 'open_claim';
      await signIn(page);
      await page.goto('/pedidos/' + order + (existing ? '#reclamo-' + claim : ''));
      const panel = page.getByRole('dialog');
      if (!existing) {
        await page.getByRole('button', { name: 'Reportar un problema' }).click();
        await panel.getByRole('radio', { name: 'Producto equivocado' }).check();
      }
      const text = 'Recibí un producto diferente al solicitado.';
      await panel.getByRole('textbox').fill(text);
      await panel.getByRole('button', { name: /^Enviar / }).click();
      await expect(panel.getByRole('alert')).toContainText('No se pudo confirmar');
      await expect(panel.getByRole('button', { name: /^Enviar / })).toBeDisabled();
      await expect(panel.getByRole('textbox')).toHaveValue(text);
      await panel.getByRole('button', { name: 'Revisar estado' }).click();
      await expect(panel.getByText(/Tu mensaje ya figura/)).toBeVisible();
      await expect(panel.getByText(text, { exact: true })).toHaveCount(1);
      await expect(panel.getByRole('textbox')).toHaveValue('');
      expect(calls).toHaveLength(1);
    },
  );
test('posventa · al cambiar el destinatario conserva el borrador y exige revisar', async ({ page }) => {
  const { state, calls, order, claim } = await buyerSupport(page, true);
  await signIn(page);
  await page.goto('/pedidos/' + order + '#reclamo-' + claim);
  const panel = page.getByRole('dialog');
  const text = 'Esta parte va dirigida a la tienda.';
  await panel.getByRole('textbox', { name: 'Tu mensaje' }).fill(text);
  state.blocked = true;
  await panel.getByRole('button', { name: 'Enviar mensaje' }).click();
  await expect(panel.getByRole('alert')).toContainText('Hay cambios');
  await panel.getByRole('button', { name: 'Revisar estado' }).click();
  await expect(panel.getByRole('textbox', { name: 'Mensaje para MAYAMI' })).toHaveValue(text);
  expect(calls).toHaveLength(0);
});
for (const foreign of [false, true])
  test('posventa · notificación con solo número interno ' + (foreign ? 'ajeno' : 'propio'), async ({ page }) => {
    const { state, calls, order, claim } = await buyerSupport(page, true);
    state.foreign = foreign;
    await page.route(api + '/rest/v1/notifications?**', (r) =>
      r.request().method() === 'HEAD'
        ? r.fulfill({ headers: { 'Content-Range': '0-0/1', 'Access-Control-Expose-Headers': 'Content-Range' } })
        : r.fulfill({
            json: [
              {
                id: claimKey(997),
                user_id: claimKey(990),
                kind: 'claim_update',
                title: 'Reclamo de prueba',
                body: 'Hay una respuesta.',
                data: { claim_id: claim },
                created_at: '2026-12-20T10:00:00Z',
                read_at: null,
              },
            ],
          }),
    );
    await signIn(page);
    await page.goto('/notificaciones');
    await page.getByRole('button', { name: 'Ver reclamo' }).click();
    if (foreign) {
      await expect(page.getByText(/No encontramos esta entrega/)).toBeVisible();
      await expect(page).toHaveURL(shop + '/notificaciones');
      expect(calls).toHaveLength(0);
    } else {
      await expect(page.getByRole('dialog').getByText('Ya revisamos el empaque.')).toBeVisible();
      await expect(page).toHaveURL(shop + '/pedidos/' + order + '#reclamo-' + claim);
      expect(calls.map((e) => e.method)).toEqual(['mark_notifications_read']);
    }
  });

for (const width of [320, 360, 390, 1280])
  test('opinión verificada · artículo entregado sin partir botones a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 780 });
    const { calls, order, item: purchase } = await simulateRatings(page);
    await signIn(page);
    await page.goto('/pedidos/' + order);
    const open = page.getByRole('button', { name: /Calificar Audífonos/ });
    await open.click();
    const form = page.getByTestId('product-review-form');
    await expect(form).toBeVisible();
    await form
      .locator('.review-rating-input label')
      .filter({ has: page.getByRole('radio', { name: /4 estrellas/ }) })
      .click();
    await form.getByRole('textbox').fill('Muy cómodos. El color es igual a la foto.');
    const publish = form.getByRole('button', { name: 'Publicar opinión' });
    await expect(publish).toBeDisabled();
    await form.getByRole('checkbox', { name: /He leído/ }).check();
    await expect(publish).toBeEnabled();
    await fits(page);
    await intactLabels(page);
    await form.getByRole('button', { name: 'Cancelar' }).click();
    await intactLabels(form);
    await form.getByRole('button', { name: 'Seguir editando' }).click();
    await expect(form.getByRole('textbox')).toHaveValue('Muy cómodos. El color es igual a la foto.');
    await publish.click();
    await expect(page.getByText('Gracias por calificar tu compra.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Editar opinión de/ })).toBeVisible();
    expect(calls.map((c) => c.method)).toEqual(['ugc_accept_policy', 'submit_review']);
    expect(calls[1]?.payload).toEqual({
      p_order_item_id: purchase,
      p_rating: 4,
      p_body: 'Muy cómodos. El color es igual a la foto.',
    });
    await intactLabels(page);
  });
test('opinión verificada · seleccionar una compra antigua desde la ficha y mantenerla al escribir', async ({
  page,
}) => {
  const { state, calls, item: purchase } = await simulateRatings(page);
  state.total = 53;
  state.accepted = true;
  await page.setViewportSize({ width: 320, height: 640 });
  await signIn(page);
  await page.goto(item + '?section=opiniones');
  const panel = page.locator('#opiniones');
  await panel.getByRole('button', { name: 'Calificar mi compra' }).click();
  const picker = panel.getByRole('combobox');
  await expect(picker.locator('option')).toHaveCount(53);
  await picker.selectOption(purchase);
  const form = panel.getByTestId('product-review-form');
  await form
    .locator('.review-rating-input label')
    .filter({ has: page.getByRole('radio', { name: /5 estrellas/ }) })
    .click();
  await expect(picker).toBeDisabled();
  await intactLabels(form);
  await fits(page);
  await form.getByRole('button', { name: 'Publicar opinión' }).click();
  await expect(panel.getByText(/Tu opinión está publicada/)).toBeVisible();
  expect(calls[0]?.payload).toMatchObject({ p_order_item_id: purchase, p_rating: 5, p_body: null });
});
test('opinión verificada · límite de 60 días y texto moderado', async ({ page }) => {
  const { state, original, order } = await simulateRatings(page);
  state.accepted = true;
  state.review = { ...original, status: 'hidden' };
  await signIn(page);
  await page.goto('/pedidos/' + order);
  await page.getByRole('button', { name: /Editar opinión de/ }).click();
  const form = page.getByTestId('product-review-form');
  await expect(form.getByText(/Puedes editarla hasta/)).toBeVisible();
  await expect(form.getByText(/oculta por moderación/)).toBeVisible();
  await expect(form.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled();
  await form.getByRole('textbox').fill('Texto revisado por el comprador.');
  await form.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText(/Tu opinión sigue oculta/)).toBeVisible();
  state.review!.created_at = '2024-01-01T10:00:00Z';
  await page.reload();
  await expect(page.getByText(/Terminó el plazo de edición/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Editar opinión/ })).toHaveCount(0);
  expect(state.attempts).toBe(1);
});
for (const kind of ['concurrente', 'desconexión', 'sin entrega', 'normas nuevas'])
  test('opinión verificada · ' + kind, async ({ page }) => {
    const { state, calls, original, order } = await simulateRatings(page);
    state.accepted = kind !== 'normas nuevas';
    if (kind === 'concurrente') state.review = { ...original };
    await signIn(page);
    await page.goto('/pedidos/' + order);
    await page.getByRole('button', { name: /Editar opinión de|Calificar Audífonos/ }).click();
    const form = page.getByTestId('product-review-form');
    await form
      .locator('.review-rating-input label')
      .filter({ has: page.getByRole('radio', { name: /3 estrellas/ }) })
      .click();
    const box = form.getByRole('textbox');
    await box.fill('Comentarios de la compra.');
    if (kind === 'concurrente') state.review!.body = 'Se editó en otra pestaña.';
    if (kind === 'desconexión') state.fail = 'after';
    if (kind === 'sin entrega') state.delivery = 'cancelled';
    if (kind === 'normas nuevas') {
      await form.getByRole('checkbox').check();
      state.version = 'op-2';
    }
    await form.getByRole('button', { name: /Publicar opinión|Guardar cambios/ }).click();
    await expect(form.getByRole('alert')).toBeVisible();
    await expect(box).toHaveValue('Comentarios de la compra.');
    await form.getByRole('button', { name: 'Revisar opinión' }).click();
    if (kind === 'desconexión') {
      await expect(page.getByText(/Gracias por calificar/)).toBeVisible();
      expect(calls).toHaveLength(1);
    } else {
      await expect(box).toHaveValue('Comentarios de la compra.');
      if (kind === 'concurrente') await expect(form.getByText('Se editó en otra pestaña.')).toBeVisible();
      if (kind === 'normas nuevas') await expect(form.getByRole('checkbox')).not.toBeChecked();
      if (kind === 'sin entrega') await expect(form.getByText(/No pudimos comprobar la opinión/)).toBeVisible();
      expect(calls).toHaveLength(0);
    }
  });

for (const scenario of cancellationCases) {
  test('cancelación del comprador · ' + scenario, async ({ page }) => {
    await page.setViewportSize({ width: scenario === 'confirmar' ? 1280 : 320, height: 740 });
    await signIn(page);
    await observeCancel(page, false, scenario, fits);
  });
}

for (const width of [320, 390, 768, 1280]) {
  test('colecciones programadas, orden de edición, filtros y salida a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
    await page.emulateMedia({ colorScheme: [390, 1280].includes(width) ? 'dark' : 'light', reducedMotion: 'reduce' });
    await open(page, '/');
    const group = page.getByRole('region', { name: 'Colecciones', exact: true });
    await expect(group).toHaveCount(1);
    await expect(group.getByRole('link')).toHaveCount(3);
    await expect(group).not.toContainText(
      /Selección sin estrenar|Sin artículos|Últimas unidades agotadas|Selección pasada|Selección oculta/,
    );
    await group.getByText('Ver una colección más').click();
    await expect(group.getByRole('link')).toHaveCount(4);
    await fits(page);
    await group.getByRole('link', { name: /Sonido en casa/ }).click();
    await expect(page).toHaveURL(/buscar\?collection=sonido$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sonido en casa');
    await expect(page.getByText('Audífonos y parlantes para trabajar, jugar o escuchar música.')).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    const cards = page.getByTestId('product-card');
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(0).locator('h3')).toContainText('Parlante portátil');
    await expect(cards.nth(1).locator('h3')).toContainText('Audífonos inalámbricos');
    await fits(page);
    const sort = page.locator('#catalog-sort');
    await expect(sort.locator('option:checked')).toHaveText('Destacados');
    await sort.selectOption('price_asc');
    await expect(cards.first().locator('h3')).toContainText('Audífonos Bluetooth');
    await expect(page).toHaveURL(/collection=sonido.*sort=price_asc/);
    await sort.selectOption('relevance');
    await expect(cards.first().locator('h3')).toContainText('Parlante portátil');
    await page.getByRole('link', { name: 'Salir de la colección' }).click();
    await expect(page).toHaveURL(shop + '/buscar');
    await open(page, '/buscar?collection=sonido&min=100');
    await expect(page.getByRole('link', { name: 'Quitar rango de precios', exact: true }).first()).toHaveAttribute(
      'href',
      '/buscar?collection=sonido',
    );
    await open(page, '/buscar?collection=conecta');
    await expect(page.getByRole('heading', { name: 'Accesorios para llevar contigo todos los días' })).toBeVisible();
    await fits(page);
  });
}
for (const slug of ['proxima', 'finalizada', 'oculta', 'vacia', 'inexistente']) {
  test('colecciones sin publicar, vacías o fuera de horario · ' + slug, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, '/buscar?collection=' + slug);
    await expect(page.getByText('Esta colección no está disponible')).toBeVisible();
    await expect(page.getByTestId('product-card')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Ver todo el catálogo', exact: true })).toHaveAttribute(
      'href',
      '/buscar',
    );
    await expect(page.locator('body')).not.toContainText(/Selección sin estrenar|Selección pasada|Selección oculta/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });
}

for (const width of [320, 390, 768, 1280]) {
  test('enlace de ficha con nombre repetido · ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await page.emulateMedia({ colorScheme: width === 390 || width === 1280 ? 'dark' : 'light' });
    await open(page, '/p/sonido-inalambrico');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Elige la tienda');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.getByRole('link', { name: /Tienda de prueba Audífonos/ })).toHaveAttribute(
      'href',
      '/p/i/oKAAAAAAQACAAAAAAAAJQQ',
    );
    const second = page.getByRole('link', { name: /La Casa del Sonido Audífonos/ });
    await expect(second).toHaveAttribute('href', '/p/i/oKAAAAAAQACAAAAAAAAJQg');
    await second.click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Audífonos Bluetooth');
    await expect(page).toHaveURL(shop + '/p/i/oKAAAAAAQACAAAAAAAAJQg');
    await open(page, '/p/sonido-inalambrico?v=oKAAAAAAQACAAAAAAAACkQ');
    await expect(page).toHaveURL(shop + '/p/i/oKAAAAAAQACAAAAAAAAJQQ?v=oKAAAAAAQACAAAAAAAACkQ');
    await expect(page.getByRole('button', { name: 'Color Blanco' })).toHaveAttribute('aria-pressed', 'true');
  });
}
test('enlace de ficha sin tienda definida, variante ajena o respuesta parcial', async ({ page }) => {
  await open(page, '/p/sonido-inalambrico?v=oKAAAAAAQACAAAAAAAABEQ');
  await expect(page.getByText(/No encontramos la opción indicada/)).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Elige la tienda');
  await page.goto('/p/incompleto');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No pudimos cargar el producto.');
  await expect(page.getByRole('link', { name: 'Volver a intentar' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Audífonos/ })).toHaveCount(0);
});

for (const width of [320, 390, 1280]) {
  test('preferencias privadas · avisos, personalización e historial a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 820 });
    await page.emulateMedia({ colorScheme: width === 390 ? 'dark' : 'light' });
    const local = await buyerPreferences(page);
    await signIn(page);
    await page.getByRole('link', { name: 'Preferencias', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Preferencias y privacidad' })).toBeVisible();
    const news = page.getByRole('switch', { name: 'Novedades por correo' });
    await expect(news).toHaveAttribute('aria-checked', 'false');
    await fits(page);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
    await news.click();
    await expect(news).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByText('Preferencia guardada.')).toBeVisible();
    const push = page.getByRole('switch', { name: 'Avisos de la app' });
    await push.focus();
    await page.keyboard.press('Space');
    await expect(push).toHaveAttribute('aria-checked', 'false');
    const personal = page.getByRole('switch', { name: 'Recomendaciones personalizadas' });
    await personal.click();
    await expect(personal).toHaveAttribute('aria-checked', 'false');
    expect(local.changes).toEqual([
      { marketing_opt_in: true },
      { preferences: { other: 'kept', notifications: { order: true, push: false } } },
      { personalization_enabled: false },
    ]);
    const erase = page.getByRole('button', { name: 'Borrar historial', exact: true });
    const dialog = page.getByRole('dialog');
    await erase.click();
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('button', { name: 'Conservar historial' })).toBeFocused();
    await fits(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(erase).toBeFocused();
    expect(local.cleared).toBe(0);
    await erase.click();
    await page.getByRole('button', { name: 'Sí, borrar historial' }).click();
    await expect(page.getByText('Historial borrado.')).toBeVisible();
    expect(local.cleared).toBe(1);
    await page.reload();
    await expect(news).toHaveAttribute('aria-checked', 'true');
    await expect(personal).toHaveAttribute('aria-checked', 'false');
    expect(local.deletion).toBe(0);
    await page.locator('main').getByRole('link', { name: 'Mi cuenta', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Mi cuenta' })).toBeVisible();
  });
}
for (const scenario of [
  'otro perfil',
  'versión antigua',
  'en paralelo',
  'sin respuesta',
  'sin red',
  'historial incierto',
  'sin sesión',
]) {
  test('preferencias privadas · ' + scenario, async ({ page, context }) => {
    const local = await buyerPreferences(page);
    if (scenario === 'sin sesión') {
      await open(page, '/cuenta/preferencias');
      await expect(page.getByRole('heading', { name: 'Preferencias y privacidad' })).toBeVisible();
      expect(local.reads).toBe(0);
      await expect(page.getByRole('switch')).toHaveCount(0);
      return;
    }
    await signIn(page);
    if (scenario === 'otro perfil') local.actor = 'a0a00000-0000-4000-8000-000000000991';
    await open(page, '/cuenta/preferencias');
    const control = page.getByRole('switch', { name: 'Novedades por correo' });
    if (scenario === 'otro perfil') {
      await expect(page.getByText(/No pudimos cargar tus preferencias/)).toBeVisible();
      await expect(control).toHaveCount(0);
    } else if (scenario === 'sin red') {
      await context.setOffline(true);
      try {
        await expect(page.getByText(/Estás sin conexión/)).toBeVisible();
        await expect(control).toHaveAttribute('aria-disabled', 'true');
        await expect(page.getByRole('button', { name: 'Borrar historial', exact: true })).toBeDisabled();
      } finally {
        await context.setOffline(false);
      }
      await expect(control).toHaveAttribute('aria-disabled', 'false');
    } else if (scenario === 'historial incierto') {
      local.historyLost = true;
      await page.getByRole('button', { name: 'Borrar historial', exact: true }).click();
      await page.getByRole('button', { name: 'Sí, borrar historial' }).click();
      await expect(page.getByText(/No pudimos confirmar si se borró/)).toBeVisible();
      expect(local.cleared).toBe(1);
    } else {
      if (scenario === 'versión antigua') local.updateElsewhere();
      if (scenario === 'en paralelo') local.conflict = true;
      if (scenario === 'sin respuesta') local.lost = true;
      await control.click();
      if (local.lost) {
        await expect(control).toHaveAttribute('aria-checked', 'true');
        await expect(page.getByText('Preferencia guardada.')).toBeVisible();
      } else {
        await expect(page.getByText(/Tus preferencias cambiaron/)).toBeVisible();
        await expect(control).toHaveAttribute('aria-disabled', 'true');
        await page.getByRole('button', { name: 'Actualizar preferencias' }).click();
        await expect(control).toHaveAttribute('aria-disabled', 'false');
        await expect(control).toHaveAttribute('aria-checked', 'false');
      }
    }
    expect(local.changes).toHaveLength(local.conflict || local.lost ? 1 : 0);
    await fits(page);
  });
}

for (const [kind, width] of [
  ['normal', 320],
  ['pérdida', 1280],
  ['fallo', 320],
  ['sin ficha', 390],
  ['búsqueda', 320],
  ['búsqueda', 1280],
  ['visita', 320],
] as const)
  test('Favoritos web · ' + kind + ' a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await page.emulateMedia({ colorScheme: width === 1280 ? 'dark' : 'light' });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const guest = kind === 'visita';
    const state = await savedItems(
      page,
      kind === 'sin ficha' ? [978] : kind === 'búsqueda' ? [1, 2, 3, 4, 5, 978] : [1],
      'web',
    );
    const heart = page.getByRole('button', { name: 'Quitar de favoritos: ' + title, exact: true });
    if (guest) {
      await open(page, item);
      await page.getByRole('button', { name: 'Guardar en favoritos: ' + title, exact: true }).click();
      await expect(heart).toHaveAttribute('aria-pressed', 'true');
    } else await signIn(page);
    await open(page, '/favoritos');
    const empty = page.getByRole('heading', { name: 'Aún no tienes favoritos', exact: true });
    if (kind === 'sin ficha') {
      await expect(page.getByText(/Un favorito ya no aparece/)).toBeVisible();
      await expect(empty).toHaveCount(0);
      expect(state.changes).toHaveLength(0);
      return;
    }
    await expect(heart).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      kind === 'búsqueda' ? '6 productos' : '1 producto',
    );
    if (kind === 'búsqueda') {
      const search = page.getByRole('searchbox', { name: 'Buscar en favoritos' });
      await search.fill('audifonos bluetooth');
      const cards = page.locator('main .product-card');
      await expect(cards).toHaveCount(1);
      await expect(cards).toContainText('Audífonos Bluetooth');
      await fits(page);
      await search.press('Escape');
      await expect(search).toHaveValue('');
      await search.fill('sin una coincidencia');
      await expect(page.getByRole('heading', { name: 'Sin coincidencias' })).toBeVisible();
      await page.getByRole('button', { name: 'Ver todos los favoritos' }).click();
      await expect(search).toHaveValue('');
      await expect(search).toBeFocused();
      await expect(cards).toHaveCount(5);
      await expect(page.getByText(/Un favorito ya no aparece/)).toBeVisible();
      expect(state.changes).toHaveLength(0);
      expect(errors).toEqual([]);
      return;
    }
    await expect(page.getByRole('link', { name: 'Ver producto', exact: true })).toHaveAttribute('href', item);
    if (width === 320) {
      const action = await page.getByRole('link', { name: 'Ver producto', exact: true }).boundingBox();
      const nav = await page.locator('.mobile-navigation').boundingBox();
      expect(action!.y + action!.height).toBeLessThanOrEqual(nav!.y);
    }
    state.offline = kind === 'fallo';
    state.loseResponse = kind === 'pérdida';
    state.delay = 360;
    const undo = page.getByTestId('favorite-undo');
    await heart.click();
    if (!guest) await expect(page.locator('main .favorite').first()).toBeDisabled();
    if (state.offline) {
      const dialog = page.getByRole('dialog', { name: 'No pudimos actualizar favoritos' });
      await expect(dialog).toBeVisible();
      await expect(undo).toHaveCount(0);
      state.offline = false;
      await dialog.getByRole('button', { name: 'Reintentar' }).click();
    }
    await expect(empty).toBeVisible();
    if (!guest) expect(state.ids).toEqual([]);
    await expect(undo).toBeInViewport({ ratio: 1 });
    if (width === 320) {
      const bottom = await page.locator('.mobile-navigation').boundingBox(),
        note = await page.getByTestId('favorite-feedback').boundingBox();
      expect(note!.y + note!.height).toBeLessThanOrEqual(bottom!.y);
    }
    await fits(page);
    if (kind === 'fallo') {
      state.offline = true;
      await undo.click();
      await expect(undo).toContainText('Reintentar');
      await expect(empty).toBeVisible();
      state.offline = false;
    }
    await undo.click();
    await expect(heart).toHaveAttribute('aria-pressed', 'true');
    await expect(undo).toHaveCount(0);
    expect(state.changes).toHaveLength(guest ? 0 : kind === 'fallo' ? 4 : 2);
    await fits(page);
    await page.getByRole('link', { name: 'Ver producto', exact: true }).click();
    await expect(page).toHaveURL(shop + item);
    await expect(heart).toHaveAttribute('aria-pressed', 'true');
    expect(errors).toEqual([]);
  });

for (const [index, kind] of cartCases.entries())
  test('Carrito web · ' + kind, async ({ page }) => {
    const width = [320, 1280, 390, 320, 1280, 320, 390, 320][index]!;
    await page.setViewportSize({ width, height: width === 320 ? 640 : 820 });
    await page.emulateMedia({ colorScheme: width === 1280 || kind === 'dos entregas' ? 'dark' : 'light' });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await signIn(page);
    const state = await quantityDemo(page, 'web', kind);
    await open(page, '/carrito');
    const row = page.getByTestId('cart-line-' + variantId);
    const next = page.getByTestId('cart-checkout');
    const summary = page.getByRole('complementary', { name: 'Resumen del carrito' });
    const amount = row.locator('.cart-line-total');
    await expect(row).toBeVisible();
    await expect(row.getByRole('link')).toHaveAttribute('href', /\/p\/i\/.+\?v=/);
    if (kind === 'dos entregas') {
      await expect(page.locator('.cart-group')).toHaveCount(2);
      await expect(summary).toContainText('10.030,91');
      await page.getByRole('link', { name: 'Ver resumen', exact: true }).click();
      await expect(next).toBeInViewport({ ratio: 1 });
      await fits(page);
      expect(state.requests).toEqual([]);
      await row.getByRole('link').click();
      await expect(page).toHaveURL(/\/p\/i\/.+\?v=/);
      await expect(page.getByRole('button', { name: 'Color Verde', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      return;
    }
    if (kind === 'sin plan') {
      await expect(next).toBeDisabled();
      await expect(summary).toContainText('No hay un plan de pago');
      state.plans = 1;
      await summary.getByRole('button', { name: 'Actualizar carrito', exact: true }).click();
      await expect(next).toHaveAttribute('href', /checkout\?plan=full/);
    }
    if (kind === 'dos planes') {
      await expect(summary.getByRole('radio')).toHaveCount(2);
      await summary.getByRole('radio', { name: /3 pagos/ }).check();
      await expect(next).toHaveAttribute('href', /checkout\?plan=three_parts/);
      await expect(page).toHaveURL(/carrito\?plan=three_parts/);
      await page.reload();
      const payments = summary.getByRole('radio', { name: /3 pagos/ });
      const full = summary.getByRole('radio', { name: /Pago completo/ });
      await expect(payments).toBeChecked();
      await expect(next).toHaveAttribute('href', /checkout\?plan=three_parts/);
      await payments.press('ArrowUp');
      await expect(full).toBeChecked();
      await expect(next).toHaveAttribute('href', /checkout\?plan=full/);
      await full.press('ArrowDown');
      await expect(payments).toBeChecked();
      await expect(next).toHaveAttribute('href', /checkout\?plan=three_parts/);
      await expect(page).toHaveURL(/carrito\?plan=three_parts/);
      await fits(page);
      expect(state.requests).toEqual([]);
      return;
    }
    await expect(summary.getByRole('radio')).toHaveCount(0);
    await expect(summary.getByTestId('cart-single-plan')).toContainText('Pago completo');
    const add = row.getByRole('button', { name: /Aumentar cantidad/ });
    if (kind === 'agotado') {
      await expect(next).toHaveCount(0);
      await expect(add).toBeDisabled();
    } else {
      await expect(next).toHaveAttribute('href', /checkout\?plan=full/);
      await expect(amount).toContainText('29,90');
      await add.click();
      await expect(next).toHaveAttribute('aria-disabled', 'true');
      await expect(amount).toContainText('29,90');
      await expect(row).toContainText('Actualizando este producto');
      await expect(row.locator('output')).toHaveText('1');
      if (kind === 'sin guardar') {
        await expect(row.getByRole('alert')).toContainText('No pudimos confirmar');
        await expect(row.locator('output')).toHaveText('1');
        state.offline = false;
        await add.click();
      }
      if (kind === 'límite') {
        await expect(row).toContainText('El máximo disponible ahora es 1 unidad.');
        await expect(row.locator('output')).toContainText('1');
        await expect(summary).toContainText('29,90');
        await fits(page);
        expect(state.requests).toEqual([2]);
        return;
      }
      await expect(next).toHaveAttribute('href', /checkout\?plan=full/);
      await expect(amount).toContainText('59,79');
      await expect(summary).toContainText('59,79');
      await expect(row).toContainText('29,90 USD por unidad');
      await expect(row.locator('output')).toHaveText('2');
      await fits(page);
    }
    const trash = row.getByRole('button', { name: /Eliminar / });
    const priceBefore = await amount.boundingBox();
    await trash.click();
    if (width === 1280) expect(await amount.boundingBox()).toEqual(priceBefore);
    const keep = row.getByRole('button', { name: 'Conservar', exact: true });
    await expect(keep).toBeFocused();
    await keep.press('Escape');
    await expect(trash).toBeFocused();
    expect(state.requests).not.toContain(0);
    await trash.click();
    await fits(page);
    await row.getByRole('button', { name: 'Quitar', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Tu carrito está vacío' })).toBeVisible();
    expect(state.requests).toEqual(kind === 'agotado' ? [0] : kind === 'sin guardar' ? [2, 2, 0] : [2, 0]);
    await fits(page);
    expect(errors).toEqual([]);
  });

// Local commercial detail and fictional cart only. No real API can be reached by this suite.
const quickPath = '/buscar?category=audio';
const quickApi = api + '/rest/v1/rpc/';
const quickDialog = (p: Page) => p.getByRole('dialog', { name: 'Compra rápida' });
const quickButton = (p: Page) => p.getByRole('link', { name: 'Elegir opciones de ' + title, exact: true });
async function showChoice(p: Page) {
  await quickButton(p).click();
  const modal = quickDialog(p);
  await expect(modal).toBeVisible();
  await expect(modal.getByTestId('quick-add')).toBeVisible();
  return modal;
}
for (const width of [320, 390, 1280])
  test('Compra rápida · variante, subtotal, límite y una sola incorporación a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 810 });
    await page.emulateMedia({ colorScheme: width === 390 ? 'dark' : 'light' });
    const requests: string[] = [];
    page.on('request', (req) => {
      if (req.method() === 'POST' && req.url().startsWith(quickApi)) requests.push(req.url().slice(quickApi.length));
    });
    await open(page, quickPath);
    expect(requests).not.toContain('product_detail_commercial');
    const dlg = await showChoice(page);
    await expect(dlg.getByRole('button', { name: 'Azul · Agotado' })).toBeDisabled();
    await expect(dlg.getByRole('button', { name: 'Verde' })).toHaveAttribute('aria-pressed', 'true');
    const add = dlg.getByTestId('quick-add');
    const plus = dlg.getByRole('button', { name: /Aumentar cantidad/ });
    await expect(plus).toBeInViewport({ ratio: 0.99 });
    await expect(add).toBeInViewport({ ratio: 0.99 });
    await plus.click();
    await expect(dlg).toContainText('Subtotal $59,80 USD');
    await dlg.getByRole('button', { name: 'Blanco' }).click();
    await expect(dlg.getByLabel('Cantidad', { exact: true })).toHaveText('1');
    await expect(dlg).toContainText('Sin foto de esta opción');
    await expect(dlg).toContainText('37,50');
    await expect(dlg.locator('img')).toHaveCount(0);
    await plus.click();
    await plus.click();
    await expect(plus).toBeDisabled();
    await expect(dlg).toContainText('Subtotal $112,50 USD');
    await fits(page);
    await add.evaluate((b) => {
      (b as HTMLButtonElement).click();
      (b as HTMLButtonElement).click();
    });
    await expect(dlg).toContainText('Blanco · 3 unidades en el carrito');
    await expect(dlg.getByRole('status').filter({ hasText: 'Carrito actualizado' })).toBeFocused();
    await fits(page);
    await dlg.getByRole('button', { name: 'Seguir viendo' }).click();
    await expect(dlg).toHaveCount(0);
    await expect(quickButton(page)).toBeFocused();
    await expect(page).toHaveURL(shop + quickPath);
    await expect.poll(() => page.evaluate(() => !!history.state?.mayamiChoice)).toBe(false);
    await showChoice(page);
    await dlg.getByRole('button', { name: 'Blanco' }).click();
    await expect(dlg).toContainText('Ya tienes 3 unidades');
    await expect(add).toHaveCount(0);
    expect(requests).not.toContain('cart_add_intent');
    expect(requests.filter((r) => r === 'product_detail_commercial')).toHaveLength(2);
    await dlg.getByRole('link', { name: 'Ver carrito' }).click();
    await expect(page).toHaveURL(shop + '/carrito');
    await expect(page.locator('main')).toContainText('Blanco');
    await expect(page.locator('main')).toContainText('112,50');
    await page.goBack();
    await expect(page).toHaveURL(shop + quickPath);
    await expect(dlg).toHaveCount(0);
  });
test('Compra rápida · teclado, atrás y ficha conservan el listado y la opción', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await open(page, quickPath);
  const trigger = page.locator('.quick-trigger').nth(2);
  await trigger.focus();
  const before = await page.evaluate(() => scrollY);
  await page.keyboard.press('Enter');
  const dlg = quickDialog(page);
  await expect(dlg.getByRole('button', { name: 'Cerrar compra rápida' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dlg).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect.poll(() => page.evaluate(() => !!history.state?.mayamiChoice)).toBe(false);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
  await trigger.click();
  await expect(dlg.getByTestId('quick-add')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(shop + quickPath);
  await expect(dlg).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await showChoice(page);
  await dlg.getByRole('button', { name: 'Blanco' }).click();
  await dlg.getByRole('link', { name: 'Ver ficha completa' }).click();
  await expect(page).toHaveURL(/\/p\/i\/[^?]+\?v=/);
  await expect(page.getByRole('button', { name: 'Color Blanco' })).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  await expect(page).toHaveURL(shop + quickPath);
  await expect(dlg).toHaveCount(0);
});

for (const event of ['stock', 'precio', 'retirado', 'tienda', 'sin internet'] as const)
  test('Compra rápida · al abrir vuelve a comprobar ' + event, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, quickPath);
    let calls = 0;
    await page.route(quickApi + 'product_detail_commercial', async (route) => {
      if (route.request().method() === 'OPTIONS') return route.continue();
      calls++;
      if (event === 'sin internet' && calls === 1) return route.abort();
      const result = await route.fetch();
      const json = await result.json();
      const v = json.catalog_metadata.variants[0];
      if (event === 'stock') v.stock = 0;
      if (event === 'precio') v.price_usd = 35;
      if (event === 'retirado') json.catalog_metadata.variants.shift();
      if (event === 'tienda') json.store_id = 'different';
      return route.fulfill({ response: result, json });
    });
    await quickButton(page).click();
    const dlg = quickDialog(page),
      add = dlg.getByTestId('quick-add');
    if (event === 'stock' || event === 'retirado') {
      await expect(dlg).toContainText('Elige otra para continuar');
      await expect(add).toHaveCount(0);
      await dlg.getByRole('button', { name: 'Blanco' }).click();
      await expect(dlg).toContainText('37,50');
      await expect(add).toBeEnabled();
    } else if (event === 'precio') {
      await expect(dlg).toContainText('El precio cambió');
      await expect(dlg).toContainText('29,90');
      await expect(dlg.locator('.quick-price')).toContainText('35,00');
      await expect(dlg.locator('del')).toHaveCount(0);
    } else if (event === 'tienda') {
      await expect(dlg).toContainText('Esta publicación cambió');
      await expect(add).toHaveCount(0);
    } else {
      await expect(dlg).toContainText('No pudimos comprobar');
      await expect(add).toHaveCount(0);
      await dlg.getByRole('button', { name: 'Reintentar' }).click();
      await expect(add).toBeEnabled();
      expect(calls).toBe(2);
    }
    await fits(page);
    await dlg.getByRole('button', { name: 'Cerrar compra rápida' }).click();
    await expect(page).toHaveURL(shop + quickPath);
  });
for (const response of ['confirmada', 'perdida', 'otra opción'] as const)
  test('Compra rápida · cuenta con respuesta ' + response, async ({ page }) => {
    await signIn(page);
    await open(page, quickPath);
    const requests: { p_variant_id: string; p_quantity: number; p_idempotency_key: string }[] = [];
    const headers = {
      'access-control-allow-origin': shop,
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'POST,OPTIONS',
    };
    await page.route(quickApi + 'cart_add_intent', (route) => {
      const req = route.request();
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      expect(req.headers().authorization).toBe('Bearer local-test-buyer');
      requests.push(req.postDataJSON());
      if (response === 'perdida' && requests.length === 1) return route.abort();
      const variant_id = response === 'otra opción' && requests.length === 1 ? 'unexpected' : variantId;
      return route.fulfill({ headers, json: { variant_id, quantity: 2, replayed: requests.length > 1 } });
    });
    const dlg = await showChoice(page);
    const add = dlg.getByTestId('quick-add');
    await add.evaluate((node) => {
      (node as HTMLButtonElement).click();
      (node as HTMLButtonElement).click();
    });
    if (response !== 'confirmada') {
      await expect(dlg.getByRole('alert')).toBeVisible();
      await expect(dlg.getByText('Carrito actualizado', { exact: true })).toHaveCount(0);
      await expect(add).toBeEnabled();
      expect(requests).toHaveLength(1);
      await add.click();
      await expect(dlg).toContainText('Confirmación recuperada');
      expect(requests).toHaveLength(2);
      expect(requests[0]).toEqual(requests[1]);
    } else {
      await expect(dlg).toContainText('Carrito actualizado');
      expect(requests).toHaveLength(1);
    }
    expect(requests[0]).toMatchObject({ p_variant_id: variantId, p_quantity: 1 });
    expect(requests[0]!.p_idempotency_key).toHaveLength(36);
    await expect(dlg).toContainText(
      response === 'confirmada' ? '2 unidades en el carrito' : 'Se registraron 2 unidades',
    );
    await expect(add).toHaveCount(0);
  });
test('Carrito de invitado · la ficha y la compra rápida comparten el límite', async ({ page }) => {
  await open(page, quickPath);
  const dlg = await showChoice(page);
  await dlg.getByRole('button', { name: /Aumentar cantidad/ }).click();
  await dlg.getByTestId('quick-add').click();
  await expect(dlg).toContainText('2 unidades en el carrito');
  await dlg.getByRole('link', { name: 'Ver ficha completa' }).click();
  await expect(page).toHaveURL(/\/p\/i\//);
  await page.getByRole('button', { name: /Aumentar cantidad/ }).click();
  await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
  await expect(page.locator('main').getByRole('alert')).toContainText('Ya tienes 2 unidades');
  await page.getByRole('link', { name: 'Revisar carrito', exact: true }).click();
  await expect(page).toHaveURL(shop + '/carrito');
  await expect(page.locator('main')).toContainText('59,80');
});

const filtersTitle = (page: Page) => page.getByRole('button', { name: /^Filtros/ });
const sheetFilters = (page: Page) => page.getByRole('dialog', { name: 'Filtros' });
const filtersMarker = (page: Page) => page.evaluate(() => Boolean(history.state?.mayamiFilters));

for (const width of [320, 390, 720]) {
  test('Filtros del catálogo · elegir, aplicar, quitar y volver a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await open(page, '/buscar');
    const button = filtersTitle(page),
      sheet = sheetFilters(page);
    await button.click();
    await expect(sheet).toBeVisible();
    await expect.poll(() => filtersMarker(page)).toBe(true);
    await expect(sheet.getByRole('button', { name: 'Cerrar filtros sin aplicar' })).toBeFocused();
    await expect(sheet.getByPlaceholder('Máximo')).toBeInViewport({ ratio: 0.96 });
    const availability = sheet.getByRole('group', { name: 'Disponibilidad', exact: true });
    await expect(availability).toBeInViewport();
    await expect(sheet.getByRole('radio', { name: 'Audio' })).toHaveCount(0);
    const fold = sheet.locator('.filter-category-fold>summary');
    await fold.click();
    await sheet.getByRole('radio', { name: 'Audio', exact: true }).check();
    await expect(fold).toContainText('Audio');
    await fold.click();
    await availability.getByRole('radio', { name: 'Disponible', exact: true }).check();
    await sheet.getByPlaceholder('Máximo').fill('50');
    await expect(sheet).toContainText('Cambios pendientes');
    await fits(page);
    await sheet.getByRole('button', { name: 'Aplicar filtros' }).click();
    await expect(sheet).not.toBeVisible();
    await expect(page).toHaveURL(/category=audio.*availability=available.*max=50/);
    await expect(page.locator('.search-results .product-card').first()).toBeVisible();
    await expect.poll(() => filtersMarker(page)).toBe(false);
    await page.goBack();
    await expect(page).toHaveURL(shop + '/buscar');
    await expect(sheet).not.toBeVisible();
    await expect(page.locator('.search-results .product-card').first()).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(/category=audio.*availability=available.*max=50/);
    await button.click();
    await expect(sheet.getByPlaceholder('Máximo')).toHaveValue('50');
    await expect(fold).toContainText('Audio');
    await sheet.getByRole('link', { name: 'Limpiar filtros' }).click();
    await expect(page).toHaveURL(shop + '/buscar?category=audio');
    await expect(sheet).not.toBeVisible();
    await expect.poll(() => filtersMarker(page)).toBe(false);
    await fits(page);
  });
}
test('Filtros del catálogo · Atrás, Escape y Cancelar descartan el borrador sin saltar al inicio', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await open(page, '/buscar');
  await page.evaluate(() => window.scrollTo({ top: 870, behavior: 'instant' }));
  const top = await page.evaluate(() => scrollY);
  const button = filtersTitle(page),
    sheet = sheetFilters(page);
  await expect(button).toBeInViewport({ ratio: 0.99 });
  for (const mode of ['back', 'escape', 'cancel', 'sin cambios']) {
    await button.click();
    const max = sheet.getByPlaceholder('Máximo');
    await expect(max).toHaveValue('');
    if (mode !== 'sin cambios') await max.fill('15');
    if (mode === 'back') await page.goBack();
    if (mode === 'escape') await page.keyboard.press('Escape');
    if (mode === 'cancel') await sheet.getByRole('button', { name: 'Cancelar' }).click();
    if (mode === 'sin cambios') await sheet.getByRole('button', { name: 'Aplicar filtros' }).click();
    await expect(sheet).not.toBeVisible();
    await expect(page).toHaveURL(shop + '/buscar');
    await expect.poll(() => filtersMarker(page)).toBe(false);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(top);
    await expect(button).toBeFocused();
  }
});
test('Filtros del catálogo · giro a escritorio y vuelta a móvil sin duplicar el historial', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 768 });
  await open(page, '/buscar?category=audio');
  await filtersTitle(page).click();
  const max = page.getByPlaceholder('Máximo');
  await max.fill('100');
  await page.setViewportSize({ width: 1280, height: 812 });
  const fold = page.locator('.filter-category-fold > summary');
  await expect(fold).toContainText('Audio');
  await fold.click();
  await expect(page.getByRole('radio', { name: 'Audio', exact: true })).toBeChecked();
  await expect(max).toHaveValue('');
  await expect.poll(() => filtersMarker(page)).toBe(false);
  await expect(page).toHaveURL(shop + '/buscar?category=audio');
  await fits(page);
  await page.setViewportSize({ width: 390, height: 780 });
  await expect(sheetFilters(page)).not.toBeVisible();
  await expect(filtersTitle(page)).toBeInViewport();
});
test('Filtros del catálogo · se entiende cuándo está aplicado el acceso rápido de disponibilidad', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 730 });
  await open(page, '/buscar?category=audio&sort=price_desc');
  const unselected = page.getByRole('link', { name: 'Solo disponibles', exact: true });
  await expect(unselected.locator('.stock-filter-empty')).toBeVisible();
  await expect(unselected.locator('svg')).toHaveCount(0);
  await unselected.click();
  await expect(page).toHaveURL(/availability=available/);
  const selected = page.getByRole('link', { name: 'Quitar filtro Disponible' });
  await expect(selected).toBeVisible();
  await expect(page.getByLabel('Ordenar por', { exact: true })).toHaveValue('price_desc');
  await selected.click();
  await expect(page).toHaveURL(/category=audio&sort=price_desc/);
  await expect(unselected).toBeVisible();
  await fits(page);
});
test.describe('Catálogo en pantallas táctiles', () => {
  test.use({ hasTouch: true });
  for (const [width, height] of [
    [320, 640],
    [390, 812],
    [736, 700],
    [768, 1024],
  ] as const)
    test('Alcance de filtros y orden al desplazarse · ' + width, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, '/buscar');
      await page.evaluate(() => window.scrollTo({ top: 870, behavior: 'instant' }));
      const button = filtersTitle(page),
        sort = page.getByLabel('Ordenar por', { exact: true });
      await expect(button).toBeInViewport({ ratio: 0.99 });
      await expect(sort).toBeInViewport({ ratio: 0.99 });
      const layout = await button.evaluate((el) => {
        const rect = el.getBoundingClientRect(),
          head = document.querySelector('.app-shell>header')!.getBoundingClientRect();
        return [
          Math.max(0, Math.round(head.bottom)),
          Math.round(rect.top),
          document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)?.closest('button') === el,
        ];
      });
      expect(layout[2]).toBe(true);
      expect(layout[1]).toBeGreaterThanOrEqual(layout[0] as number);
      await button.tap();
      await expect(sheetFilters(page)).toBeVisible();
      await sheetFilters(page).getByRole('button', { name: 'Cancelar' }).tap();
      await expect.poll(() => filtersMarker(page)).toBe(false);
      await sort.selectOption('price_asc');
      await expect(page).toHaveURL(/sort=price_asc/);
      await fits(page);
    });
});

for (const [width, height, visible, offset] of [
  [320, 620, 278, 0],
  [390, 844, 338, 67],
  [736, 375, 224, 0],
] as const)
  test('Teclado de precio · campo, aviso y acción dentro del alto visible de ' + visible, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, '/buscar?category=audio');
    await filtersTitle(page).click();
    const sheet = sheetFilters(page);
    const max = sheet.getByPlaceholder('Máximo');
    await max.focus();
    await page.evaluate(
      ({ visible, offset }) => {
        const vv = window.visualViewport!;
        Object.defineProperties(vv, {
          height: { value: visible, configurable: true },
          offsetTop: { value: offset, configurable: true },
        });
        vv.dispatchEvent(new Event('resize'));
      },
      { visible, offset },
    );
    const inside = async () =>
      page.evaluate(
        ({ visible, offset }) => {
          const sheet = document.querySelector('.filter-dialog')!,
            footer = sheet.querySelector('.filter-actions')!.getBoundingClientRect(),
            body = sheet.querySelector('.filter-body')!.getBoundingClientRect(),
            el = sheet.querySelector('input[name="max"]')!.getBoundingClientRect();
          return (
            footer.bottom <= offset + visible + 1 &&
            footer.top >= offset &&
            el.top >= body.top - 1 &&
            el.bottom <= body.bottom + 1 &&
            el.top >= offset &&
            el.bottom <= offset + visible
          );
        },
        { visible, offset },
      );
    await expect.poll(inside).toBe(true);
    await max.fill('12,456');
    await sheet.getByRole('button', { name: 'Aplicar filtros' }).click();
    await expect(max).toBeFocused();
    await expect(max).toHaveAccessibleDescription(/dos decimales/);
    await expect.poll(inside).toBe(true);
    await fits(page);
    await max.fill('33');
    await sheet.getByRole('button', { name: 'Aplicar filtros' }).click();
    await expect(page).toHaveURL(/max=33/);
    await expect(page.locator('#catalog-filters')).not.toBeVisible();
  });
test.describe('Catálogo sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const width of [320, 390, 1280]) {
    test(
      'Sin scripts · enlaces visibles de categoría, tienda y variante con precio propio a ' + width,
      async ({ page }) => {
        await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
        await page.emulateMedia({ colorScheme: width === 320 ? 'dark' : 'light' });
        for (const route of ['/buscar?category=audio', '/tienda/tienda-de-prueba']) {
          await page.goto(route);
          await expect(page.locator('main h1').first()).toBeVisible();
          await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://mayami.app' + route);
          await expect(page.locator('#catalog-results .product-link').first()).toBeVisible();
          await expect(page.locator('#catalog-results .product-card .favorite').first()).not.toBeVisible();
          await fits(page);
          const fold = page.locator('.filter-category-fold');
          await fold.locator('summary').first().click();
          await expect(fold.getByRole('radio', { name: 'Audio', exact: true })).toBeVisible();
          await fits(page);
          await fold.locator('summary').first().click();
          if (width <= 900) {
            await page.getByRole('link', { name: 'Ver resultados' }).click();
            await expect(page.locator('#catalog-results')).toBeInViewport();
          }
        }
        await page.goto(item);
        const price = page.locator('.product-information .detail-price');
        const stock = page.locator('.product-information .price-availability .stock-status');
        await expect(price).toBeVisible();
        await expect(stock).toBeVisible();
        await expect(price).toContainText('29,90');
        await expect(page.locator('.product-page .purchase-action')).not.toBeVisible();
        await expect(page.locator('.product-page .plain-notice')).toContainText('Activa JavaScript');
        await expect(page.locator('.plain-options a[aria-current]')).toHaveText('Verde');
        await page.locator('.plain-options a').filter({ hasText: 'Blanco' }).click();
        await expect(page).toHaveURL(/\/p\/i\/.+\?v=.+/);
        await expect(price).toContainText('37,50');
        await expect(page.locator('.plain-options a[aria-current]')).toHaveText('Blanco');
        await fits(page);
        await page.locator('.plain-options a').filter({ hasText: 'Azul' }).click();
        await expect(stock).toContainText('Agotado');
        await expect(page.locator('.plain-options a[aria-current]')).toContainText('Azul');
        await fits(page);
      },
    );
  }
  test('Sin scripts · cuenta y compra explican el acceso y permiten volver a explorar', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    for (const route of ['/cuenta', '/carrito', '/checkout', '/pedidos', '/favoritos']) {
      await page.goto(route);
      await expect(page.getByRole('heading', { name: 'Activa JavaScript para continuar' })).toBeVisible();
      await expect(page.locator('main button:visible')).toHaveCount(0);
      await expect(page.getByRole('link', { name: 'Seguir explorando' })).toHaveAttribute('href', '/buscar');
      await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
      await fits(page);
    }
  });
  test('La versión estática permite filtrar, ordenar y llegar a la variante desde el enlace de compra rápida', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 785 });
    await page.goto('/buscar');
    const available = page.getByRole('radio', { name: 'Disponible', exact: true });
    await expect(available).toBeVisible();
    await fits(page);
    await available.check();
    await page.getByRole('button', { name: 'Aplicar filtros' }).click();
    await expect(page).toHaveURL(/availability=available/);
    await page.getByLabel('Ordenar por', { exact: true }).selectOption('price_desc');
    await page.getByRole('button', { name: 'Ordenar', exact: true }).click();
    await expect(page).toHaveURL(/sort=price_desc/);
    expect(new URL(page.url()).searchParams.get('availability')).toBe('available');
    const link = page.locator('a.quick-trigger:visible').first();
    await expect(link).toHaveAccessibleName(/Ver ficha/);
    await expect(link).toHaveAttribute('href', /\/p\/i\/.+\?v=.+/);
    await link.click();
    await expect(page).toHaveURL(/\/p\/i\/.+\?v=.+/);
    await expect(page.locator('main h1').first()).toBeVisible();
  });
});

for (const scenario of transfers)
  test('Visitante a cuenta · ' + scenario, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 620 });
    await verifyTransfer(page, 'web', scenario, signIn, fits);
  });

for (const scenario of interruptions)
  test('Cambio interrumpido · ' + scenario, async ({ page }) => {
    await page.setViewportSize({ width: scenario === 'sin guardar' ? 390 : 320, height: 650 });
    await verifyInterruption(page, 'web', scenario, signIn, fits);
  });

test('Cambio interrumpido · otra pestaña conserva la reserva mientras la primera sigue enviando', async ({
  page,
  context,
}) => {
  await signIn(page);
  const cart = await context.newPage();
  await open(cart, '/carrito');
  await expect(cart.getByTestId('cart-checkout')).toBeEnabled();
  const requests: unknown[] = [],
    confirmed: unknown[] = [];
  let finish!: () => void;
  const hold = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const headers = {
    'access-control-allow-origin': shop,
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'POST,OPTIONS',
  };
  await page.route(quickApi + 'cart_add_intent', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    requests.push(route.request().postDataJSON());
    await hold;
    return route.abort();
  });
  await cart.route(quickApi + 'cart_cancel_intent', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    confirmed.push(route.request().postDataJSON());
    return route.fulfill({ headers, json: { operation: 'add', state: 'cancelled', replayed: false } });
  });
  try {
    await open(page, quickPath);
    const dialog = await showChoice(page);
    await dialog.getByTestId('quick-add').click();
    await expect.poll(() => requests.length).toBe(1);
    const check = cart.getByTestId('cart-check-add');
    await expect(check).toBeEnabled();
    await expect(cart.getByTestId('cart-checkout')).toBeDisabled();
    await check.click();
    await expect(cart.getByTestId('cart-add-recovery')).toContainText('No pudimos confirmar');
    expect(confirmed).toEqual([]);
    finish();
    await expect(dialog.getByRole('alert')).toBeVisible();
    await expect(check).toBeEnabled();
    await check.click();
    await expect(cart.getByTestId('cart-revisit-product')).toBeVisible();
    await expect(cart.getByTestId('cart-checkout')).toBeEnabled();
    expect(requests).toHaveLength(1);
    const original = requests[0] as { p_idempotency_key: string };
    expect(confirmed).toEqual([
      {
        p_operation: 'add',
        p_payload: { variant_id: variantId, quantity: 1 },
        p_idempotency_key: original.p_idempotency_key,
      },
    ]);
    await fits(cart);
  } finally {
    finish();
    await cart.close();
  }
});

test.describe('Inicio compacto', () => {
  test.use({ hasTouch: true });
  for (const width of [320, 380, 428])
    test('la búsqueda se amplía manteniendo el botón y los accesos a ' + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 730 });
      await signIn(page);
      await open(page, '/');
      const favorites = page.locator('.header-favorites');
      const bell = page.locator('.header .notification-link');
      for (const link of [favorites, bell]) {
        await expect(link).toBeInViewport();
        const box = await link.boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(44);
        expect(box!.width).toBeGreaterThanOrEqual(44);
      }
      const hero = page.locator('.campaign-lead');
      await expect(hero.locator('.campaign-bag')).toBeVisible();
      const picture = await hero.locator('.campaign-studio').boundingBox();
      const action = await hero.getByRole('link').boundingBox();
      expect(action!.x + action!.width).toBeLessThanOrEqual(picture!.x);
      expect(action!.height).toBeLessThan(50);
      const input = page.getByRole('combobox', { name: 'Buscar productos' });
      const submit = page.locator('#header-search button[type="submit"]');
      const before = await submit.boundingBox();
      const narrow = await input.boundingBox();
      await input.tap();
      await expect(page.getByRole('listbox', { name: 'Sugerencias' })).toBeVisible();
      await input.fill('USB-C');
      await expect(page.locator('.search-preview mark').first()).toBeVisible();
      expect((await input.boundingBox())!.width).toBeGreaterThan(narrow!.width + 35);
      expect(Math.abs((await submit.boundingBox())!.x - before!.x)).toBeLessThan(1);
      await fits(page);
      await submit.tap();
      await expect(page).toHaveURL(/\/buscar\?q=USB-C/i);
      await expect(page.getByTestId('product-card').first()).toBeVisible();
      await page.goBack();
      await expect(favorites).toBeVisible();
      await favorites.tap();
      await expect(page).toHaveURL(/\/favoritos$/);
      await fits(page);
    });
});

test.describe('Tienda instalada', () => {
  test.use({ serviceWorkers: 'allow', hasTouch: true });
  test('retomar la categoría después de abrir sin conexión', async ({ page, context }) => {
    await page.setViewportSize({ width: 320, height: 680 });
    const target = '/buscar?category=audio&sort=price_desc';
    await open(page, target);
    await expect(page.getByTestId('product-card').first()).toBeVisible();
    await expect
      .poll(
        () =>
          page.evaluate(async () => {
            const ready = await navigator.serviceWorker.getRegistration('/');
            return ready?.active?.state;
          }),
        { timeout: 9000 },
      )
      .toBe('activated');
    const before = await page.evaluate(async () => caches.keys());
    await context.setOffline(true);
    try {
      await expect(page.getByText(/Revisa los precios al volver/)).toBeVisible();
      const res = await page.reload({ waitUntil: 'domcontentloaded' });
      expect(res?.status()).toBe(503);
      expect(res?.headers()['cache-control']).toContain('no-store');
      await expect(page.getByRole('heading', { name: 'No pudimos conectar' })).toBeVisible();
      await expect(page).toHaveURL(shop + target);
      await expect(page.locator('body')).not.toContainText('Audio');
      await expect(page.getByTestId('product-card')).toHaveCount(0);
      await fits(page);
      await page.setViewportSize({ width: 568, height: 320 });
      await expect(page.getByRole('link', { name: 'Volver a intentar' })).toBeInViewport();
      await fits(page);
    } finally {
      await context.setOffline(false);
    }
    await page.getByRole('link', { name: 'Volver a intentar' }).tap();
    await expect(page).toHaveURL(shop + target);
    await expect(page.getByTestId('product-card').first()).toBeVisible();
    await expect(page.getByLabel('Ordenar por', { exact: true })).toHaveValue('price_desc');
    expect(await page.evaluate(async () => caches.keys())).toEqual(before);
  });
});

test.describe('Controles de opiniones del comprador', () => {
  const reviewPath = item + '?section=opiniones';
  const control = (page: Page, reply = false) =>
    page.getByRole('button', { name: reply ? /Opciones de la respuesta de/ : /Opciones de la opinión de Daniela/ });
  const dialog = (page: Page) => page.getByRole('dialog');
  const button = (page: Page, name: string) => dialog(page).getByRole('button', { name, exact: true });
  test('el invitado puede identificarse y volver sin enviar nada', async ({ page }) => {
    const { calls } = await opinionFixture(page);
    await open(page, reviewPath);
    await control(page).click();
    const link = dialog(page).getByRole('link', { name: 'Iniciar sesión' });
    const href = await link.getAttribute('href');
    expect(new URL(href!, shop).searchParams.get('volver')).toBe(reviewPath);
    await expect(dialog(page).getByRole('button', { name: /Denunciar|Bloquear/ })).toHaveCount(0);
    await page.goBack();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).toHaveURL(shop + reviewPath);
    expect(calls).toEqual([]);
  });
  test('una denuncia interrumpida conserva su intención al cerrar y reabrir y no se reenvía sola', async ({ page }) => {
    const { calls, state, other } = await opinionFixture(page);
    await page.setViewportSize({ width: 320, height: 568 });
    await signIn(page);
    await open(page, reviewPath);
    await expect(page.getByRole('button', { name: /Opciones de la opinión de Cliente/ })).toHaveCount(0);
    await expect(page.locator('.review-summary .review-star-part')).toHaveCount(1);
    await control(page).click();
    await button(page, 'Denunciar opinión').click();
    await expect(button(page, 'Enviar denuncia')).toBeDisabled();
    await dialog(page).getByLabel('Motivo').selectOption('spam');
    await dialog(page).getByRole('textbox').fill('  Contenido repetido  ');
    await fits(page);
    state.miss = true;
    await button(page, 'Enviar denuncia').click();
    await expect(dialog(page).getByRole('alert')).toContainText('No pudimos confirmar');
    expect(calls).toHaveLength(1);
    await button(page, 'Cerrar').click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(control(page)).toBeFocused();
    await control(page).click();
    await button(page, 'Denunciar opinión').click();
    await expect(dialog(page).getByLabel('Motivo')).toBeDisabled();
    await expect(dialog(page).getByRole('textbox')).toHaveValue('Contenido repetido');
    const disk = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, history.state]));
    expect(disk).not.toContain('Contenido repetido');
    expect(calls).toHaveLength(1);
    state.slow = 350;
    await button(page, 'Reintentar envío').evaluate((b: HTMLButtonElement) => {
      b.click();
      b.click();
    });
    await expect(dialog(page)).toHaveAccessibleName('Denuncia recibida');
    expect(calls).toHaveLength(2);
    expect(calls[1]).toEqual(calls[0]);
    expect(calls[0]).toEqual({
      method: 'ugc_report',
      payload: {
        p_review_id: other.id,
        p_reason: 'spam',
        p_detail: 'Contenido repetido',
        p_request_id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        p_target: 'review',
      },
    });
  });
  test('distingue la respuesta de la tienda del autor y permite retirar el bloqueo', async ({ page }) => {
    const { calls, blocks, other } = await opinionFixture(page);
    await page.setViewportSize({ width: 390, height: 710 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await signIn(page);
    await open(page, reviewPath);
    await control(page, true).click();
    await expect(button(page, 'Denunciar respuesta')).toBeVisible();
    await expect(button(page, 'Denunciar tienda')).toBeVisible();
    await button(page, 'Bloquear respuestas').click();
    await button(page, 'Cancelar').click();
    expect(calls).toEqual([]);
    await button(page, 'Bloquear respuestas').click();
    await button(page, 'Bloquear respuestas').click();
    await expect(dialog(page)).toHaveAccessibleName('Bloqueo aplicado');
    await expect(page.getByText(other.reply_body, { exact: true })).toHaveCount(0);
    await expect(page.getByText(other.body, { exact: true })).toBeVisible();
    expect(calls).toEqual([{ method: 'ugc_block', payload: { p_review_id: other.id, p_target: 'store_author' } }]);
    const block = [...blocks.keys()][0];
    await dialog(page).getByRole('link', { name: 'Gestionar bloqueos' }).click();
    await page.getByRole('button', { name: 'Bloqueos de opiniones' }).click();
    await dialog(page)
      .getByRole('button', { name: /Respuestas de tienda/ })
      .click();
    await fits(page);
    await button(page, 'Retirar bloqueo').click();
    await expect(dialog(page)).toContainText('Bloqueo retirado.');
    await expect(dialog(page)).toContainText('No tienes bloqueos de opiniones.');
    expect(calls[1]).toEqual({ method: 'ugc_unblock', payload: { p_block_id: block } });
    await open(page, reviewPath);
    await expect(page.getByText(other.reply_body, { exact: true })).toBeVisible();
  });
  test('actualiza el contenido si se pierde la confirmación de un bloqueo y conserva el promedio', async ({ page }) => {
    const { calls, state, other } = await opinionFixture(page);
    state.lost = true;
    state.hideMine = true;
    await signIn(page);
    await open(page, reviewPath);
    await control(page).click();
    await button(page, 'Bloquear autor').click();
    await button(page, 'Bloquear autor').click();
    await expect(dialog(page)).toContainText('No pudimos confirmar el cambio');
    await expect(dialog(page)).not.toHaveAccessibleName('Bloqueo aplicado');
    await button(page, 'Cerrar').click();
    await expect(page.getByText(other.body, { exact: true })).toHaveCount(0);
    await expect(page.getByText(/El promedio incluye/)).toBeVisible();
    await expect(page.locator('.review-summary')).toContainText('1 opinión');
    expect(calls).toHaveLength(1);
  });
  test('un error de disponibilidad admite reintentar y el control apagado impide cualquier envío', async ({ page }) => {
    const { state, calls } = await opinionFixture(page);
    await signIn(page);
    await open(page, reviewPath);
    state.fail = true;
    await control(page).click();
    await expect(dialog(page).getByRole('alert')).toContainText('No pudimos consultar');
    state.fail = false;
    await button(page, 'Volver a intentar').click();
    await button(page, 'Denunciar autor').click();
    await dialog(page).getByLabel('Motivo').selectOption('hate');
    state.enabled = false;
    await button(page, 'Enviar denuncia').click();
    await expect(dialog(page).getByRole('alert')).toContainText('no están disponibles');
    await button(page, 'Cerrar').click();
    await control(page).click();
    await expect(dialog(page).getByRole('alert')).toContainText('no están disponibles');
    await expect(dialog(page).getByRole('button', { name: /Denunciar|Bloquear/ })).toHaveCount(0);
    expect(calls).toEqual([]);
  });
});

test('la referencia se actualiza sin mover la compra cuando tarda una foto o la tasa', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 688 });
  let releasePhoto!: () => void, releaseRate!: () => void;
  const waitingPhoto = new Promise<void>((r) => {
    releasePhoto = r;
  });
  const waitingRate = new Promise<void>((r) => {
    releaseRate = r;
  });
  let attempts = 0;
  await page.route(api + '/storage/v1/object/public/catalog/**', async (route) => {
    if (attempts++ === 0) {
      await waitingPhoto;
      return route.abort('internetdisconnected');
    }
    return route.continue();
  });
  await page.route('**/api/reference-rate', async (route) => {
    await waitingRate;
    await route.fulfill({ json: { rate: 949 } });
  });
  const request = page.waitForRequest(shop + '/api/reference-rate');
  try {
    await page.goto('/buscar?category=audio', { waitUntil: 'domcontentloaded' });
    await request;
    const pending = page.locator('.product-card-media img[data-photo-pending]').first();
    await expect(pending).toBeVisible();
    const source = await pending.getAttribute('src');
    expect(source).toContain('/storage/v1/object/public/catalog/');
    const coords = () =>
      page
        .locator('.card-purchase:visible')
        .evaluateAll((list) => list.slice(0, 5).map((el) => Math.round(el.getBoundingClientRect().top)));
    // WebKit resolves fonts.ready after page load. The image is deliberately
    // held, so check the loaded faces used in this layout instead.
    await expect.poll(() => page.evaluate(() => {
      const text = document.querySelector('.product-price strong')!;
      const style = getComputedStyle(text);
      const primary = style.fontFamily.split(',')[0]!;
      return document.fonts.status === 'loaded' &&
        document.fonts.check(style.fontWeight + ' ' + style.fontSize + ' ' + primary, text.textContent ?? '');
    })).toBe(true);
    await expect(page.locator('.catalog-price').first()).toContainText('USD');
    await expect(page.locator('.catalog-price-ves')).toHaveCount(0);
    const before = await coords();
    expect(before.length).toBeGreaterThanOrEqual(2);
    releaseRate();
    await expect(page.locator('.catalog-price-ves').first()).toBeVisible();
    expect(await coords()).toEqual(before);
    await page.context().setOffline(true);
    await expect(page.getByText(/Revisa los precios/)).toBeVisible();
    releasePhoto();
    await expect(page.locator('.photo-missing').filter({ hasText: 'Sin conexión' }).first()).toBeVisible();
    await page.context().setOffline(false);
    await expect(page.getByText(/Revisa los precios/)).toHaveCount(0);
    await expect
      .poll(() =>
        page.evaluate(
          (src) =>
            Array.from(document.images).some(
              (img) =>
                img.getAttribute('src') === src + '?reintento=1' &&
                img.naturalWidth > 0 && !img.hasAttribute('data-photo-pending'),
            ),
          source,
        ),
      )
      .toBe(true);
    await fits(page);
  } finally {
    releaseRate();
    releasePhoto();
    await page.context().setOffline(false);
  }
});

test('la disponibilidad y el botón de la ficha no se desplazan al recibir una tasa en tablet', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 880 });
  let release!: () => void;
  const waiting = new Promise<void>((r) => {
    release = r;
  });
  await page.route('**/api/reference-rate', async (route) => {
    await waiting;
    await route.fulfill({ json: { rate: 949 } });
  });
  const positions = () =>
    page
      .locator('.price-availability .stock-status:visible,.purchase-controls:visible')
      .evaluateAll((items) => items.map((el) => Math.round(el.getBoundingClientRect().top)));
  const rate = page.waitForRequest(shop + '/api/reference-rate');
  try {
    await page.goto(item, { waitUntil: 'domcontentloaded' });
    await rate;
    await page.evaluate(() => document.fonts.ready);
    const before = await positions();
    expect(before).toHaveLength(2);
    release();
    await expect(page.locator('.detail-price .catalog-price-ves').first()).toBeVisible();
    expect(await positions()).toEqual(before);
    await fits(page);
  } finally {
    release();
  }
});

for (const type of ['js', 'css'] as const) {
  test('Cambio de versión de la tienda · ' + type, async ({ page }) =>
    verifyAssetRecovery(page, 'storefront', type));
}
test('Cambio de versión de la tienda · imagen interrumpida', async ({ page }) => {
  await page.setViewportSize({width:320,height:568});
  await page.goto('/buscar?category=audio');
  await expect(page.getByRole('button', { name: /Filtros/ }).first()).toBeVisible();
  await ignorePhotoFailure(page);
});

const threeChoices = [
  '/p/i/oKAAAAAAQACAAAAAAAAJYQ',
  '/p/i/oKAAAAAAQACAAAAAAAAJYg',
  '/p/i/oKAAAAAAQACAAAAAAAAJYw',
] as const;

test('Opciones extensas · la talla y la inicial siguen a la vista al cambiar y volver', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, threeChoices[0]);
  const picker = page.locator('#product-options');
  await expect(picker.locator('.variant-context')).toHaveText('Mix negro/gris/blanco');
  const button = picker.getByRole('button', { name: 'Talla XXL', exact: true });
  await expect(button).toHaveText('XXL');
  await expect(picker.getByRole('button', { name: 'Talla M Agotado' })).toBeVisible();
  await page
    .locator('.purchase-quantity')
    .getByRole('button', { name: /Aumentar cantidad/ })
    .click();
  await button.click();
  await expect(page.locator('.purchase-option-label')).toHaveText('Talla XXL');
  await expect(page.locator('.purchase-quantity output')).toHaveText('1');
  await expect(page).toHaveURL(/\?v=/);
  await page.reload();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.purchase-option').click();
  await expect(button).toBeFocused();
  await fits(page);
  await open(page, threeChoices[2]);
  await expect(picker.getByRole('button')).toHaveCount(26);
  await picker.getByRole('button', { name: 'Letra Z' }).click();
  await expect(page.locator('.purchase-option-label')).toHaveText('Letra Z');
  await fits(page);
});

test('Opciones extensas · modelo agotado, cambio, enlace y regreso a la lista', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, threeChoices[1]);
  const picker = page.locator('#product-options');
  const list = picker.getByRole('combobox', { name: 'Modelo de iPhone' });
  await expect(list.locator('option')).toHaveCount(18);
  await expect(picker.locator('.variant-context')).toHaveText('18 opciones');
  expect(await picker.evaluate((el) => el.clientHeight)).toBeLessThan(145);
  await list.selectOption({ label: 'iPhone 11 Pro Max · Agotado' });
  await expect(page.locator('.purchase-option-label')).toHaveText('iPhone 11 Pro Max');
  await expect(page.getByRole('button', { name: 'Agregar al carrito', exact: true })).toHaveCount(0);
  await page.locator('.purchase-option').click();
  await expect(list).toBeFocused();
  await list.selectOption({ label: 'iPhone 16 Pro Max' });
  await expect(page.locator('.purchase-option-label')).toHaveText('iPhone 16 Pro Max');
  await expect(page.getByRole('button', { name: 'Agregar al carrito', exact: true })).toBeEnabled();
  await expect(page).toHaveURL(/\?v=/);
  const id = await list.inputValue();
  await page.reload();
  await expect(list).toHaveValue(id);
  await expect(picker.locator('.variant-list > span')).toHaveText('iPhone 16 Pro Max');
  await fits(page);
});

test('Opciones extensas · compra rápida respeta el modelo y sus existencias', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, quickPath);
  await page.route(quickApi + 'product_detail_commercial', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.continue();
    const result = await route.fetch();
    const json = await result.json();
    const first = json.catalog_metadata.variants[0];
    json.option_names = [];
    json.catalog_metadata.variants = json.variants = Array.from({ length: 9 }, (_, i) => ({
      ...first,
      id: i ? example.slice(0, -1) + i : first.variant_id,
      variant_id: i ? example.slice(0, -1) + i : first.variant_id,
      options: {},
      color: null,
      stock: i === 2 ? 0 : 3,
      title: 'iPhone ' + (i + 9),
      price_usd: i ? 12 + i : first.price_usd,
      images: i ? [] : first.images,
    }));
    await route.fulfill({ response: result, json });
  });
  const modal = await showChoice(page);
  const select = modal.getByRole('combobox', { name: 'Modelo de iPhone' });
  await expect(select.locator('option').nth(2)).toHaveText('iPhone 11 · Agotado');
  const sold = select.locator('option').nth(2);
  await expect(sold).toHaveJSProperty('disabled', true);
  const original = await select.inputValue();
  await select.evaluate((node: HTMLSelectElement) => {
    node.selectedIndex = 2;
    node.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(select).toHaveValue(original);
  await modal.getByRole('button', { name: /Aumentar cantidad/ }).click();
  await select.selectOption({ label: 'iPhone 17' });
  await expect(modal.getByLabel('Cantidad', { exact: true })).toHaveText('1');
  await expect(modal).toContainText('$20,00 USD');
  await modal.getByRole('button', { name: /Aumentar cantidad/ }).click();
  await expect(modal).toContainText('Subtotal $40,00 USD');
  await expect(modal.getByRole('link', { name: 'Ver ficha completa' })).toHaveAttribute('href', /\?v=/);
  await fits(page);
});

test('Opciones extensas · los enlaces permiten cambiar de modelo sin JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 568 } });
  try {
    await context.route('**/*', (r) =>
      [shop, api].includes(new URL(r.request().url()).origin) ? r.continue() : r.abort(),
    );
    const page = await context.newPage();
    await page.goto(shop + threeChoices[1]);
    await expect(page.locator('#product-options select')).toBeHidden();
    const link = page.locator('.plain-options').getByRole('link', { name: 'iPhone 16 Pro Max' });
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'true');
    await expect(page).toHaveURL(/\?v=/);
  } finally {
    await context.close();
  }
});

const onlySampleAccess = async (page: Page) => {
  const calls: string[] = [];
  await page.route(api + '/auth/v1/**', async (route) => {
    const request = route.request();
    if (request.method() !== 'POST') return route.continue();
    const target = new URL(request.url()).pathname.replace('/auth/v1/', '');
    calls.push(target);
    const headers = {
      'access-control-allow-origin': shop,
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'POST, OPTIONS',
    };
    if (target === 'recover' || target === 'resend') return route.fulfill({ headers, status: 200, json: {} });
    if (target === 'signup')
      return route.fulfill({ headers, status: 200, json: { id: example, email: 'prueba@example.com' } });
    if (target === 'verify')
      return route.fulfill({
        headers,
        status: 400,
        json: { error_code: 'otp_expired', msg: 'Token has expired or is invalid' },
      });
    return route.fulfill({ headers, status: 400, json: { message: 'Invalid login credentials' } });
  });
  return calls;
};

for (const [path, endpoint, label] of [
  ['/cuenta', 'token', 'Ingresar'],
  ['/registro', 'signup', 'Crear cuenta'],
  ['/recuperar', 'recover', 'Enviar código'],
] as const)
  test('Acceso sin conexión · reintento explícito y envío único de ' + label, async ({ page, context }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, path + '?volver=%2Fpedidos');
    const calls = await onlySampleAccess(page);
    const input = page.locator('.buyer-access-form');
    if (await page.locator('.email-option').isVisible()) {
      await page.locator('.email-option').click();
      await expect(input.locator('input').first()).toBeFocused();
    }
    if (path === '/registro') await input.locator('[autocomplete="name"]').fill('Prueba Local');
    const email = input.locator('input[type="email"]');
    await email.fill('prueba@example.com');
    if (path !== '/recuperar') await input.locator('input[type=password]').fill('LocalFixture-26');
    const send = input.getByRole('button', { name: label, exact: true });
    await context.setOffline(true);
    try {
      await send.click();
      await expect(input.getByRole('status')).toContainText('Sin conexión');
      await expect(email).toBeEditable();
      await expect(send).toBeEnabled();
      await expect.poll(() => send.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(box.x + box.width / 2, box.bottom - 3));
      })).toBe(true);
      await fits(page);
      await expect(page).not.toHaveURL(/prueba|LocalFixture/);
      expect(calls).toEqual([]);
    } finally {
      await context.setOffline(false);
    }
    await expect(input.getByRole('status')).toContainText('Volvió la conexión');
    await page.waitForLoadState('networkidle');
    expect(calls).toEqual([]);
    await expect(email).toHaveValue('prueba@example.com');
    await input.evaluate((el: HTMLFormElement) => {
      el.requestSubmit();
      el.requestSubmit();
    });
    if (path === '/cuenta') await expect(input.getByRole('alert')).toContainText('Correo o contraseña incorrectos');
    else await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();
    expect(calls).toEqual([endpoint]);
    await fits(page);
  });

test('Acceso sin conexión · pegar y reenviar un código nunca lo usa automáticamente', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const calls = await onlySampleAccess(page);
  await open(page, '/recuperar');
  await page.locator('input[type="email"]').fill('prueba@example.com');
  await page.getByRole('button', { name: 'Enviar código' }).click();
  const code = page.getByLabel('Código de verificación');
  const paste = async (value: string) =>
    code.evaluate((el, text) => {
      const event = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } });
      el.dispatchEvent(event);
    }, value);
  await expect(code).toBeVisible();
  const submit = page.getByRole('button', { name: 'Verificar código' });
  await paste('123456789');
  await expect(page.locator('.access-verification').getByRole('alert')).toContainText('6 a 8 dígitos');
  await expect(submit).toBeDisabled();
  await paste('1234 - 5678');
  await expect(code).toHaveValue('12345678');
  await expect(submit).toBeEnabled();
  expect(calls).toEqual(['recover']);
  await page.clock.install();
  await page.clock.fastForward(32000);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const again = page.getByRole('button', { name: 'Reenviar código', exact: true });
  await expect(again).toBeEnabled();
  await context.setOffline(true);
  try {
    await again.click();
    await expect(page.locator('.access-notice')).toContainText('Reenviar código');
    await submit.click();
    await expect(page.locator('.access-notice')).toContainText('Verificar código');
    await expect(page.locator('.access-verification').getByRole('alert')).toHaveCount(0);
    await fits(page);
  } finally {
    await context.setOffline(false);
  }
  await expect(page.locator('.access-notice')).toContainText('Volvió la conexión');
  await expect(code).toHaveValue('12345678');
  expect(calls).toEqual(['recover']);
  await submit.click();
  await expect(page.locator('.access-verification').getByRole('alert')).toContainText('no es válido o venció');
  expect(calls).toEqual(['recover', 'verify']);
  await again.click();
  await expect(page.locator('.access-notice')).toContainText('Te enviamos otro código');
  await expect(code).toHaveValue('');
  await expect(code).toBeFocused();
  await expect(page.locator('.access-verification').getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Reenviar código en/ })).toBeDisabled();
  expect(calls).toEqual(['recover', 'verify', 'recover']);
  await fits(page);
});

test('Sugerencias · una fila incompleta no bloquea la tienda y conserva los resultados válidos', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/api/suggestions', (r) =>
    r.fulfill({
      json:
        r.request().postDataJSON().term === 'Mixto'
          ? [
              null,
              { title: 34, slug: 'ninguno' },
              { title: 'Producto válido', slug: 'producto', category: { name: 3, slug: 'todoooo' } },
            ]
          : [false, null, { slug: 'a' }],
    }),
  );
  await open(page, '/');
  const field = page.getByRole('combobox', { name: 'Buscar productos' });
  await field.fill('Mixto');
  await expect(page.getByRole('option', { name: 'Producto válido' })).toBeVisible();
  await expect(page.getByRole('listbox', { name: 'Sugerencias' }).getByRole('option')).toHaveCount(2);
  await field.fill('USB-C');
  await expect(page.getByText(/Sugerencias no disponibles/)).toBeVisible();
  await expect(field).toBeFocused();
  await field.press('Enter');
  await expect(page).toHaveURL(/buscar\?q=USB-C/);
  await expect(page.getByRole('link', { name: 'Cable USB-C de carga rápida de 100 W', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Sugerencias · interrumpe la espera y descarta la respuesta anterior', async ({ page }) => {
  let finish!: () => void;
  const wait = new Promise<void>((r) => {
    finish = r;
  });
  await page.route('**/api/suggestions', async (r) => {
    const term = r.request().postDataJSON().term;
    if (term === 'Cable') await wait;
    return r.fulfill({ json: [{ title: term + ' de prueba', slug: 'muestra' }] }).catch(() => {});
  });
  await open(page, '/');
  try {
    const field = page.getByRole('combobox', { name: 'Buscar productos' });
    await field.fill('Cable');
    await expect(page.getByText(/Las sugerencias tardan/)).toBeVisible({ timeout: 7200 });
    await expect(page.getByRole('option', { name: 'Buscar “Cable”' })).toBeVisible();
    await field.fill('Audio');
    await expect(page.getByRole('option', { name: 'Audio de prueba' })).toBeVisible();
    finish();
    await field.press('ArrowDown');
    await field.press('ArrowDown');
    await expect(page.getByRole('option', { selected: true })).toHaveText('Audio de prueba');
    await expect(page.getByRole('option', { name: 'Cable de prueba' })).toHaveCount(0);
    await field.press('Escape');
    await expect(field).toHaveAttribute('aria-expanded', 'false');
    await expect(field).toBeFocused();
  } finally {
    finish();
  }
});

test('Sugerencias · al reconectar solo se actualiza el texto visible en el campo activo', async ({ page, context }) => {
  const sent: string[] = [];
  await page.route('**/api/suggestions', (r) => {
    const term = r.request().postDataJSON().term;
    sent.push(term);
    return r.fulfill({ json: [{ title: term + ' de prueba', slug: 'muestra' }] });
  });
  await open(page, '/');
  const field = page.getByRole('combobox', { name: 'Buscar productos' });
  await field.fill('Cable');
  await expect(page.getByRole('option', { name: 'Cable de prueba' })).toBeVisible();
  await field.press('ArrowUp');
  await context.setOffline(true);
  try {
    await expect(page.getByText(/Sin conexión. Puedes seguir/)).toBeVisible();
    await expect(field).not.toHaveAttribute('aria-activedescendant', /.+/);
    await field.fill('Audio');
    await expect(page.getByText(/Sin conexión. Puedes seguir/)).toBeVisible();
    expect(sent).toEqual(['Cable']);
  } finally {
    await context.setOffline(false);
  }
  await expect(page.getByRole('option', { name: 'Audio de prueba' })).toBeVisible();
  await expect(field).toHaveValue('Audio');
  await expect(field).toBeFocused();
  await expect(page).toHaveURL(shop + '/');
  await context.setOffline(true);
  try {
    await field.fill('Tienda');
    await expect(page.getByText(/Sin conexión. Puedes seguir/)).toBeVisible();
    await field.press('Escape');
  } finally {
    await context.setOffline(false);
  }
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('listbox', { name: 'Sugerencias' })).toHaveCount(0);
  expect(sent).toEqual(['Cable', 'Audio']);
});

test('Recuperación de la tienda · si falla la cabecera se puede volver al mismo listado', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    const observe = ResizeObserver.prototype.observe;
    ResizeObserver.prototype.observe = function (el, options) {
      if (el.classList.contains('header') && !sessionStorage.getItem('test-header-error')) {
        sessionStorage.setItem('test-header-error', '1');
        throw new Error('Fallo de prueba en la cabecera');
      }
      return observe.call(this, el, options);
    };
  });
  await page.goto(quickPath);
  await expect(page.getByRole('heading', { name: 'No pudimos cargar la tienda' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-VE');
  await expect(page.getByText('Fallo de prueba en la cabecera')).toHaveCount(0);
  const logo = page.locator('main img');
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((el) => el.clientWidth)).toBeLessThanOrEqual(150);
  await page.getByRole('button', { name: 'Volver a cargar' }).click();
  await expect(page).toHaveURL(shop + quickPath);
  await expect(page.getByRole('heading', { level: 1, name: 'Audio', exact: true })).toBeVisible();
  await fits(page);
});

for (const outcome of ['disconnected', 'unconfirmed', 'normal']) {
  test('Salir de cuenta · ' + outcome, async ({ page, context }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await signIn(page);
    const logout = page.getByRole('button', { name: 'Cerrar sesión', exact: true });
    let attempts = 0;
    const calls: string[] = [];
    await page.route(api + '/auth/v1/logout**', async (route) => {
      const r = route.request();
      if (r.method() !== 'POST') return route.fallback();
      attempts++;
      calls.push('exit');
      if (outcome === 'disconnected' && attempts === 1) return route.abort('internetdisconnected');
      await new Promise((r) => setTimeout(r, 240));
      const err = outcome === 'unconfirmed' && attempts === 1;
      return route.fulfill({
        status: err ? 400 : 200,
        json: err ? { message: 'local failure' } : {},
        headers: { 'access-control-allow-origin': '*' },
      });
    });
    const entrance = page.getByRole('heading', { name: 'Entra a tu cuenta' });
    const notice = page.getByText('Sesión cerrada en este dispositivo');
    if (outcome === 'disconnected') await context.setOffline(true);
    try {
      await logout.click();
      await expect(entrance).toBeVisible();
      if (outcome !== 'normal') {
        await expect(notice).toBeInViewport();
        await expect(page.getByText(/No pudimos confirmar el cierre en otros/)).toBeVisible();
        await expect(page.getByText(/local failure/)).toHaveCount(0);
      } else await expect(notice).toHaveCount(0);
      await expect(page.getByText(/buyer@example.com/)).toHaveCount(0);
      await expect(page.getByText(/Esperando conexión/)).toHaveCount(0);
      await fits(page);
    } finally {
      if (outcome === 'disconnected') await context.setOffline(false);
    }
    await page.waitForLoadState('networkidle');
    expect(attempts).toBe(1);
    // In-place reentry without a reload must not carry the warning into the next session.
    const control = page.getByRole('button', { name: 'Continuar con correo' });
    if (await control.isVisible()) await control.click();
    await page.locator('main input[type=email]').fill('buyer@example.com');
    await page.locator('main input[type=password]').fill('LocalFixture-26');
    await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Mi cuenta', level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expect(notice).toHaveCount(0);
    expect(calls).toEqual(['exit']);
    await logout.click();
    await expect(entrance).toBeVisible();
    await expect(notice).toHaveCount(0);
    expect(attempts).toBe(2);
  });
}

for (const script of [true, false]) {
  test.describe('Reintentar ficha con respuesta incompleta · ' + (script ? 'interactiva' : 'sin scripts'), () => {
    test.use({ javaScriptEnabled: script });
    test('conserva la dirección y la variante, y ofrece salida al catálogo', async ({ page, context }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      const target = '/p/incompleto?v=oKAAAAAAQACAAAAAAAABEQ';
      await page.goto(target);
      await page.waitForLoadState('networkidle');
      const title = page.getByRole('heading', { level: 1, name: 'No pudimos cargar el producto.' });
      const retry = page.getByRole('link', { name: 'Volver a intentar' });
      const browse = page.getByRole('link', { name: 'Explorar el catálogo', exact: true });
      await expect(title).toBeVisible();
      await expect(retry).toBeInViewport({ ratio: 1 });
      await expect(browse).toHaveAttribute('href', '/buscar');
      await expect(page.getByTestId('product-card')).toHaveCount(0);
      if (script) {
        await context.setOffline(true);
        await retry.click();
        await expect(page.getByText(/Cuando vuelva internet, podrás intentarlo/)).toBeVisible();
        await expect(page.locator('.store-offline')).not.toBeVisible();
        await context.setOffline(false);
        await expect(page.getByText('Ya tienes conexión. Vuelve a intentarlo.')).toBeVisible();
      }
      const request = page.waitForRequest((r) => new URL(r.url()).pathname === '/p/incompleto' && r.method() === 'GET');
      await retry.click();
      const requested = new URL((await request).url());
      expect(requested.searchParams.get('v')).toBe('oKAAAAAAQACAAAAAAAABEQ');
      await expect(title).toBeVisible();
      await expect(page).toHaveURL(shop + target);
      await expect(retry).toBeVisible();
      if (script) await expect(page.getByText(/Todavía no responde/)).toBeVisible();
      await fits(page);
      await browse.click();
      await expect(page).toHaveURL(shop + '/buscar');
      await expect(page.getByTestId('product-card').first()).toBeVisible();
    });
  });
}

for (const width of [320, 390, 1280]) {
  test('Disponibilidad directa · teclado, tamaño y cancelación a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await page.emulateMedia({ colorScheme: width === 390 ? 'dark' : 'light' });
    await open(page, '/buscar?category=audio');
    if (width <= 900) await filtersTitle(page).click();
    const panel = page.locator('#catalog-filters');
    const stock = panel.getByRole('group', { name: 'Disponibilidad', exact: true });
    await expect(panel.locator('.filter-category-fold > summary')).toContainText('Audio');
    const radios = stock.getByRole('radio');
    await expect(radios).toHaveCount(5);
    await expect(radios.first()).toBeChecked();
    for (const radio of await radios.all()) {
      await expect(radio).toBeInViewport({ ratio: 0.98 });
      expect((await radio.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
    await expect(panel.getByPlaceholder('Máximo')).toBeInViewport({ ratio: 0.98 });
    const apply = panel.getByRole('button', { name: 'Aplicar filtros' });
    await expect(apply).toBeInViewport({ ratio: 0.98 });
    await radios.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(stock.getByRole('radio', { name: 'Disponible' })).toBeChecked();
    await expect(panel).toContainText('Cambios pendientes');
    await stock.getByRole('radio', { name: 'Por encargo' }).check();
    await expect(page).toHaveURL(shop + '/buscar?category=audio');
    if (width <= 900) {
      await panel.getByRole('button', { name: 'Cancelar' }).click();
      await expect.poll(() => filtersMarker(page)).toBe(false);
      await filtersTitle(page).click();
      await expect(radios.first()).toBeChecked();
      await stock.getByRole('radio', { name: 'Por encargo' }).check();
    }
    await apply.click();
    await expect(page).toHaveURL(/category=audio.*availability=on_order/);
    if (width <= 900) await filtersTitle(page).click();
    await expect(stock.getByRole('radio', { name: 'Por encargo' })).toBeChecked();
    await radios.first().check();
    await apply.click();
    await expect(page).toHaveURL(shop + '/buscar?category=audio');
    await fits(page);
  });
}
