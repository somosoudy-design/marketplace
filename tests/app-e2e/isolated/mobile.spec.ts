import { expect, test, type Page } from '@playwright/test';
import { addresses, version } from './address-fixture';
import { optionPreviousPrice } from '../../../apps/mobile/src/lib/option-price';
import { redirectSystemPath } from '../../../apps/mobile/src/app/+native-intent';

const api = 'http://127.0.0.1:54832';
const base = 'http://127.0.0.1:8089';
const uuid = (n: number) => 'a0a00000-0000-4000-8000-' + String(n).padStart(12, '0');
const slug = 'ugreen-cable-usb-c-100w';
const status = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page, context }) => {
  const issues: string[] = [];
  status.set(page, issues);
  page.on('pageerror', (err) => issues.push(new URL(page.url()).pathname + ' - ' + err.message.slice(0, 140)));
  page.on('response', (r) => {
    if (r.url().startsWith(api) && r.status() >= 400) issues.push(r.status() + ' ' + new URL(r.url()).pathname);
  });
  await context.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if ([base, api].includes(u.origin)) return route.continue();
    return route.abort();
  });
});
test.afterEach(async ({ page }) => {
  expect([...new Set(status.get(page))]).toEqual([]);
});

async function signIn(page: Page, actor = 'buyer') {
  await page.goto('/sign-in');
  await page.getByTestId('sign-in-email').fill(actor + '@example.com');
  await page.getByTestId('sign-in-password').fill('LocalFixture-26');
  // The app replaces the login route without loading a new document. Wait for the
  // destination's data before starting the next direct visit, even on a busy WebKit run.
  const initialCatalog = page.waitForResponse(
    (r) => r.url() === api + '/rest/v1/rpc/catalog_metadata' && r.request().method() === 'POST',
    { timeout: 12_000 },
  );
  const home = page.waitForResponse(
    (r) => r.url() === api + '/rest/v1/rpc/home_feed' && r.request().method() === 'POST',
  );
  await page.getByTestId('sign-in-submit').click();
  await expect(page).not.toHaveURL(/\/sign-in/);
  await expect(page.getByTestId('home-masthead')).toBeVisible();
  expect((await home).ok()).toBe(true);
  await expect(page.getByTestId('home-category-bridge')).toBeVisible();
  const metadata = await initialCatalog;
  expect(metadata.ok()).toBe(true);
  await metadata.finished();
  await page.waitForLoadState('networkidle');
}

async function checkPage(page: Page) {
  const result = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    missing: document.body.innerText.match(
      /\b(undefined|NaN|null|Invalid Date|[Oo]bject Object)\b|Something went wrong|Unmatched Route/g,
    ),
  }));
  expect(result).toEqual({ overflow: 0, missing: null });
}

async function visit(page: Page, pages: [string, string | RegExp][]) {
  for (const [url, goal] of pages) {
    await test.step(url, async () => {
      await page.goto(url);
      if (url === '/diagnostico') await expect(page.getByText(/responde en \d+ ms/)).toBeVisible();
      else await page.waitForLoadState('networkidle', { timeout: 10_000 });
      if (typeof goal === 'string')
        await expect(page.getByTestId(goal).filter({ visible: true }).first()).toBeVisible();
      else await expect(page.getByText(goal).first()).toBeVisible();
      await checkPage(page);
    });
  }
}

test('Navegación pública, enlaces directos, producto y tienda sin imágenes corporativas', async ({ page }) => {
  await visit(page, [
    ['/', 'home-masthead'],
    ['/explore', 'explore-list'],
    ['/catalog', 'catalog-list'],
    ['/p/' + slug, 'product-title'],
    ['/product/' + uuid(1), 'product-title'],
    ['/tienda/tienda-de-prueba', 'store-name'],
    ['/store/tienda-de-prueba', 'store-initials'],
    ['/cart', 'cart-empty'],
    ['/account', 'account-sign-in'],
  ]);
  await expect(page.getByTestId('account-help')).toContainText('soporte@mayami.app');
  await expect(page.getByTestId('account-admin')).toHaveCount(0);
});
test('Acceso, registro, recuperación y ayuda para enlaces sin clave', async ({ page }) => {
  await visit(page, [
    ['/sign-in', 'sign-in-email'],
    ['/sign-up', 'sign-up-name'],
    ['/forgot-password', 'forgot-email'],
    ['/auth-callback', 'confirm-invalid'],
    ['/reset-password', 'reset-link-invalid'],
    ['/verify-email', /Falta tu correo/],
    ['/diagnostico', /Sesión cifrada/],
  ]);
});
test('Comprador, preferencias, direcciones, favoritos y notificaciones', async ({ page }) => {
  await signIn(page);
  await visit(page, [
    ['/account', 'account-orders'],
    ['/settings', 'request-deletion'],
    ['/addresses', 'address-add'],
    ['/addresses/edit', 'addr-recipient'],
    ['/notifications', /Todo al día/],
    ['/favorites', 'favorites-count'],
  ]);
  await page.goto('/account');
  await expect(page.getByTestId('account-help')).toContainText('soporte@mayami.app');
  await expect(page.getByTestId('account-my-store')).toHaveCount(0);
});
test('Compra, pago sin método, pedidos, entrega sin etiquetas y reclamo sin enviar', async ({ page }) => {
  await signIn(page);
  await visit(page, [
    ['/cart', 'cart-products'],
    ['/checkout', 'checkout-stage-address'],
    ['/orders', /PR-1024/],
    ['/orders/' + uuid(801), 'fulfillment-status-0'],
  ]);
  await expect(page.getByTestId('fulfillment-status-0')).toHaveText('Entrega por coordinar');
  await visit(page, [
    ['/pay/' + uuid(801), /No hay métodos disponibles/],
    ['/claim/' + uuid(782), 'claim-form'],
  ]);
  await expect(page.getByTestId('claim-submit')).toBeDisabled();
});
test('Venta, catálogo, entregas y configuración con un perfil de tienda', async ({ page }) => {
  await signIn(page, 'seller');
  await visit(page, [
    ['/account', 'account-my-store'],
    ['/my-store', 'seller-product-count'],
    ['/my-store/products', 'seller-product-' + uuid(1)],
    ['/my-store/product?id=' + uuid(1), 'product-edit-title'],
    ['/my-store/product', 'product-edit-title'],
    ['/my-store/settings', 'store-name'],
    ['/my-store/orders', 'seller-order-' + uuid(782)],
    ['/my-store/order?id=' + uuid(782), /PR-1024/],
  ]);
});
test('Seguimiento de un color en catálogo y ficha. Nunca hereda otra foto o precio', async ({ page }) => {
  await page.goto('/explore');
  const white = page.getByRole('button', { name: 'Color Blanco', exact: true });
  const green = page.getByRole('button', { name: 'Color Verde', exact: true });
  const blue = page.getByRole('button', { name: 'Color Azul, agotado', exact: true });
  await expect(green).toHaveAttribute('aria-pressed', 'true');
  await expect(green.getByTestId('color-swatch')).toHaveCSS('background-color', 'rgb(48, 128, 81)');
  await expect(white.getByTestId('color-swatch')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  for (const btn of [green, white, blue]) {
    const r = await btn.boundingBox();
    expect(r?.width).toBeGreaterThanOrEqual(44);
    expect((r?.x ?? 0) + (r?.width ?? 0)).toBeLessThanOrEqual(page.viewportSize()!.width / 2);
  }
  await white.click();
  await expect(white).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Sin foto de esta opción', { exact: true }).first()).toBeVisible();
  await page.getByRole('link', { name: /Audífonos inalámbricos.*37,50/ }).click();
  await expect(page.getByTestId('variant-Blanco')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('product-color-Blanco')).toHaveCount(0);
  await page.getByTestId('variant-Azul').click();
  await expect(page.getByTestId('variant-Azul')).toHaveAttribute('aria-pressed', 'true');
  await checkPage(page);
});
test('Búsqueda de modelos con guiones y teclado', async ({ page }) => {
  await page.goto('/explore');
  const search = page.getByRole('textbox', { name: 'Buscar productos, marcas o tiendas' });
  const match = page.waitForRequest(
    (r) => r.url().includes('rpc/search_products') && r.method() === 'POST' && r.postDataJSON().p_query === 'USB C',
    { timeout: 12000 },
  );
  await search.fill('USB‑C');
  await match;
  await expect(search).toHaveValue('USB‑C');
  await expect(page.getByTestId('product-card-' + slug)).toBeVisible();
  await page.getByRole('button', { name: 'Filtrar', exact: true }).click();
  await expect(page.getByText('Aplicar filtros', { exact: true })).toBeVisible();
  await checkPage(page);
});
test('Arranque de enlaces y comparación de precio limitada a la propia opción', () => {
  const path = 'kora://auth-callback?google_flow=test';
  expect(redirectSystemPath({ path, initial: true })).toBe('/sign-in?googleRetry=1');
  expect(redirectSystemPath({ path, initial: false })).toBeNull();
  expect(redirectSystemPath({ path: '/p/audio', initial: true })).toBe('/p/audio');
  const parent = { price_usd: 10, compare_at_usd: 20 };
  const selected = { price_usd: 10, stock: 3, active: true };
  expect(optionPreviousPrice(parent, selected, 1)).toBe(20);
  expect(optionPreviousPrice(parent, selected, 3)).toBeNull();
  expect(optionPreviousPrice(parent, { ...selected, compare_at_usd: null }, 1)).toBeNull();
  expect(optionPreviousPrice(parent, { ...selected, compare_at_usd: 14 }, 3)).toBe(14);
  expect(optionPreviousPrice(parent, { ...selected, compare_at_usd: 14, stock: 0 }, 3)).toBeNull();
});

test('búsqueda del comprador con pago en revisión y pedido cancelado', async ({ page }) => {
  await signIn(page);
  await page.route(api + '/rest/v1/orders?*', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const res = await route.fetch({ maxRedirects: 0 });
    const data = await res.json();
    const order = Array.isArray(data) ? data[0] : data;
    const pending = {
      ...order,
      payments: [
        {
          status: 'pending_verification',
          number: 'PC-00',
          id: 'p1',
          currency: 'USD',
          amount: 33.9,
          created_at: order.placed_at,
        },
      ],
    };
    if (new URL(route.request().url()).searchParams.has('id'))
      return route.fulfill({ response: res, json: Array.isArray(data) ? [pending] : pending });
    return route.fulfill({
      response: res,
      json: [
        pending,
        { ...order, id: 'ab1', number: 'PR-1025', status: 'cancelled' },
        { ...order, id: 'ab2', number: 'PR-1026', status: 'completed', payment_status: 'paid' },
        {
          ...order,
          id: 'ab3',
          number: 'PR-1027',
          order_items: [{ ...order.order_items[0], title: 'Cable USB-C', quantity: 6 }],
        },
      ],
    });
  });
  await page.goto('/orders');
  const search = page.getByTestId('orders-search');
  const pending = page.getByTestId('order-PR-1024');
  await expect(pending).toContainText('Pago en revisión');
  await expect(page.getByTestId('order-PR-1025')).not.toContainText('Pendiente de pago');
  await checkPage(page);
  await search.fill('USB C');
  await expect(page.getByTestId('order-PR-1027')).toContainText('6 unidades');
  await expect(pending).toHaveCount(0);
  await search.fill('PR1024');
  await pending.click();
  await expect(page.getByTestId('order-pay')).toBeDisabled();
  await expect(page.getByTestId('order-cancel')).toHaveCount(0);
  await checkPage(page);
});

test('no descuenta el mismo reembolso dos veces en el pedido ni al entrar a pagar', async ({ page }) => {
  await signIn(page);
  await page.route(api + '/rest/v1/orders?*', async (route) => {
    if (!new URL(route.request().url()).searchParams.has('id')) return route.continue();
    const sample = await (await route.fetch()).json();
    const order = {
      ...(Array.isArray(sample) ? sample[0] : sample),
      number: 'PR-1024',
      total_usd: '80.00',
      paid_usd: '30.00',
      refunded_usd: '20',
      payment_status: 'partially_paid',
      items_usd: '96',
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
      shipping_usd: '4',
      payment_obligations: [
        {
          seq: 1,
          id: uuid(803),
          status: 'partially_paid',
          kind: 'full',
          paid_usd: 30,
          waived_usd: 20,
          amount_usd: 100,
        },
      ],
    };
    return route.fulfill({ json: Array.isArray(sample) ? [order] : order });
  });
  await visit(page, [['/orders/' + uuid(801), 'order-outstanding']]);
  await expect(page.getByTestId('order-outstanding')).toContainText('50,00');
  await expect(page.getByTestId('payment-PG-926')).toContainText(/Recibido.*30,00/);
  await expect(page.getByTestId('payment-PG-926')).toContainText(/Reportaste.*100,00/);
  await visit(page, [['/pay/' + uuid(801), 'pay-outstanding']]);
  await expect(page.getByTestId('pay-outstanding')).toContainText('50,00');
});

test('los enlaces de pago de un pedido cancelado no abren otro intento', async ({ page }) => {
  await signIn(page);
  await page.route(api + '/rest/v1/orders?*', async (route) => {
    if (!new URL(route.request().url()).searchParams.has('id')) return route.continue();
    const sample = await (await route.fetch()).json();
    const closed = {
      ...(Array.isArray(sample) ? sample[0] : sample),
      status: 'cancelled',
      payment_status: 'refunded',
      total_usd: 0,
      refunded_usd: 33.9,
    };
    return route.fulfill({ json: Array.isArray(sample) ? [closed] : closed });
  });
  await visit(page, [['/pay/' + uuid(801), 'pay-outstanding']]);
  await expect(page.getByText('Este pedido fue cancelado')).toBeVisible();
  await expect(page.getByTestId('pay-quote')).toHaveCount(0);
  await expect(page.getByTestId('pay-base-amount')).toHaveCount(0);
});

test('vendedor encuentra una variante y entiende por qué aún no puede preparar la entrega', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 730 });
  await signIn(page, 'seller');
  await visit(page, [['/my-store/orders', 'seller-order-' + uuid(782)]]);
  const input = page.getByTestId('seller-order-filter');
  await input.fill('verde pr1024');
  await expect(page.getByTestId('seller-order-' + uuid(782))).toBeVisible();
  await input.fill('otro pedido');
  await expect(page.getByText('Sin coincidencias')).toBeVisible();
  await page.getByText('Limpiar búsqueda').click();
  await expect(page).not.toHaveURL(/otro|verde/);
  await page.getByTestId('seller-open-delivery-' + uuid(782)).click();
  await expect(page.getByTestId('seller-next-action')).toContainText('Espera a que la plataforma');
  await expect(page.getByTestId('delivery-review')).toHaveCount(0);
  await checkPage(page);
});

for (const change of [false, true]) {
  test(
    'vendedor, guía requerida y ' + (change ? 'control de cambios antes de guardar' : 'solo se envían campos visibles'),
    async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 790 });
      await signIn(page, 'seller');
      const sent: unknown[] = [];
      let changed = false;
      await page.route(api + '/rest/v1/rpc/seller_fulfillment_detail', async (route) => {
        const response = await route.fetch();
        const sample = await response.json();
        const row = {
          ...sample,
          payment_level: 'full',
          tracking_number: changed ? 'GUIA-NUEVA' : null,
          status: sent.length ? 'preparing' : 'received',
        };
        await route.fulfill({ response, json: row });
      });
      await page.route(api + '/rest/v1/rpc/advance_fulfillment', (route) => {
        sent.push(route.request().postDataJSON());
        return route.fulfill({ status: 204 });
      });
      await visit(page, [['/my-store/order?id=' + uuid(782), 'seller-next-action']]);
      const review = page.getByTestId('delivery-review');
      await expect(review).toBeDisabled();
      await page.getByTestId('delivery-step').click();
      await page.getByTestId('delivery-step-dispatched').click();
      await review.click();
      await expect(page.getByText('Agrega el número de guía para despachar.')).toBeVisible();
      await page.getByTestId('delivery-tracking').fill('GUIA-PRUEBA');
      await page.getByTestId('delivery-step').click();
      await page.getByTestId('delivery-step-preparing').click();
      await expect(page.getByTestId('delivery-tracking')).toHaveCount(0);
      await page.getByTestId('delivery-note').fill('Preparando');
      await review.click();
      await expect(page.getByTestId('delivery-confirm')).toBeVisible();
      await expect(page.getByTestId('delivery-confirm')).not.toContainText('GUIA-PRUEBA');
      await checkPage(page);
      changed = change;
      await page.getByTestId('delivery-confirm-confirm').click();
      if (change) {
        await expect(page.getByTestId('delivery-confirm')).toContainText('Esta acción ya no está permitida');
        expect(sent).toEqual([]);
      } else {
        await expect(page.getByText(/Estado confirmado.*Preparando/)).toBeVisible();
        expect(sent).toEqual([
          { p_fulfillment_id: uuid(782), p_step: 'preparing', p_note: 'Preparando', p_tracking: null, p_carrier: null },
        ]);
      }
    },
  );
}

for (const width of [320, 1280]) {
  test('direcciones de la app, guardar otra entrega y volver a la compra a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ colorScheme: width === 320 ? 'dark' : 'light', reducedMotion: 'reduce' });
    const calls = await addresses(page, 'lost');
    const selected: string[] = [];
    await page.route(api + '/rest/v1/rpc/checkout_preview_reviewed', async (route) => {
      const req = route.request().postDataJSON();
      selected.push(req.p_address_id);
      const res = await route.fetch({ postData: { ...req, p_address_id: uuid(770) } });
      const summary = await res.json();
      if (calls.length && req.p_address_id === calls[0]!.values.id) summary.address = calls[0]!.values;
      await route.fulfill({ response: res, json: summary });
    });
    await signIn(page);
    await page.goto('/checkout');
    await page.getByTestId('checkout-change-address').click();
    await page.getByTestId('checkout-add-address').click();
    await page.getByTestId('addr-recipient').fill('Persona local');
    await page.getByTestId('addr-phone').fill('+58 (412) 123 45 67');
    await page.getByTestId('addr-region').click();
    await page.getByText('Mérida', { exact: true }).click();
    await page.getByTestId('addr-city').fill('meri');
    await page.getByTestId('addr-city-Mérida').click();
    await page.getByTestId('addr-line1').fill('Calle de ejemplo 88');
    await page.getByTestId('addr-label-Oficina').click();
    await checkPage(page);
    await page.getByTestId('addr-save').click();
    const row = page.getByTestId('checkout-address');
    await expect(row).toContainText('Calle de ejemplo 88', { timeout: 9500 });
    await expect(row).toContainText('Oficina');
    await expect(page.getByTestId('checkout-edit-address')).toBeEnabled();
    expect(calls).toHaveLength(1);
    expect(calls[0]?.values).toMatchObject({ phone: '+584121234567', city: 'Mérida', is_default: false });
    expect(selected.at(-1)).toBe(calls[0]?.values.id);
    expect(page.url()).not.toContain('Persona');
    await page.waitForLoadState('networkidle');
    await checkPage(page);
  });
}
test('direcciones de la app, edición desde la compra conserva la versión de la dirección', async ({ page }) => {
  const calls = await addresses(page, 'stale');
  await signIn(page);
  await page.goto('/checkout');
  await page.getByTestId('checkout-edit-address').click();
  await expect(page.getByTestId('addr-delete')).toHaveCount(0);
  await expect(page.getByTestId('addr-label')).not.toBeFocused();
  await expect(page.getByTestId('addr-recipient')).toBeInViewport();
  await page.getByTestId('addr-line1').fill('Calle nueva, quinta 34');
  await page.getByTestId('addr-save').click();
  await expect(page.getByText(/Esta dirección cambió/)).toBeVisible();
  await expect(page.getByTestId('addr-line1')).toHaveValue('Calle nueva, quinta 34');
  expect(calls.map((c) => c.method)).toEqual(['PATCH']);
  expect(calls[0]?.query.get('updated_at')).toBe('eq.' + version);
  await checkPage(page);
});
test('direcciones de la app, enlace ajeno o borrado nunca abre un formulario nuevo', async ({ page }) => {
  await signIn(page);
  await page.goto('/addresses/edit?id=' + uuid(778));
  await expect(page.getByText('Dirección no disponible', { exact: true })).toBeVisible();
  await expect(page.getByTestId('addr-save')).toHaveCount(0);
  await expect(page.getByTestId('addr-delete')).toHaveCount(0);
});
