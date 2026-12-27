import { opinionFixture } from './review-controls';
import { interruptions, verifyInterruption } from './cart-recovery';
import { transfers, verifyTransfer } from './guest-transfer';
import { cartCases, quantityDemo, variantId } from './cart-quantity';
import { savedItems } from './saved-items';
import { sellerCatalog, storeEditor } from './store-editor';
import { avatarFixture, choosePhoto } from './avatar-fixture';
import { buyerPreferences } from './buyer-preferences';
import { accessFixture } from './mobile-access';
import { cancellationCases, observeCancel } from './buyer-cancel';
import { expect, test, type Page } from '@playwright/test';
import { intactLabels } from './control-labels';
import { addresses, version } from './address-fixture';
import { buyerSupport } from './buyer-claim-fixture';
import { simulateRatings } from './buyer-review-fixture';
import { noticeTarget } from '../../../apps/mobile/src/lib/notice-target';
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
  await intactLabels(page);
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
      await expect(page.getByRole('main')).toHaveCount(1);
      await expect(page.locator('img:visible:not([alt]):not([aria-label])')).toHaveCount(0);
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
    ['/claim/' + uuid(786), 'claim-form'],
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

test('posventa · motivo explícito y normas desde la entrega', async ({ page }) => {
  const { state, calls, order, delivery } = await buyerSupport(page);
  state.accepted = false;
  await signIn(page);
  await visit(page, [['/orders/' + order, 'claim-open-' + delivery]]);
  await page.getByTestId('claim-open-' + delivery).click();
  await expect(page.getByTestId('claim-form')).toBeVisible();
  await expect(page.getByTestId('claim-reason-not_received')).toHaveAttribute('aria-checked', 'false');
  await page.getByTestId('claim-description').fill('Falta un cable de los dos que incluye.');
  await page.getByTestId('claim-reason-missing_parts').click();
  const send = page.getByTestId('claim-submit');
  await expect(send).toBeDisabled();
  await page.getByTestId('community-agree').click();
  await expect(send).toBeEnabled();
  await checkPage(page);
  await send.click();
  await expect(page.getByTestId('claim-thread')).toBeVisible();
  await expect(page.getByTestId('claim-status')).toHaveText('Esperando a la tienda');
  await expect(page.getByTestId('claim-msg-11')).toContainText('Falta un cable');
  expect(calls.map((c) => c.method)).toEqual(['ugc_accept_policy', 'open_claim']);
  expect(calls[1]?.payload).toMatchObject({ p_fulfillment_id: delivery, p_reason: 'missing_parts' });
  await checkPage(page);
});
test('posventa · sin acceso y entrega pendiente no se puede presentar un reclamo', async ({ page }) => {
  const { calls, delivery } = await buyerSupport(page);
  await visit(page, [['/claim/' + delivery, /Inicia sesión para ver tus reclamos/]]);
  await signIn(page);
  await visit(page, [['/claim/' + uuid(782), 'claim-unavailable']]);
  await expect(page.getByTestId('claim-submit')).toHaveCount(0);
  expect(calls).toHaveLength(0);
});
test('posventa · conversación, audiencia e intervención', async ({ page }) => {
  const { calls, state, delivery } = await buyerSupport(page, true);
  state.history = true;
  await signIn(page);
  await visit(page, [['/claim/' + delivery, 'claim-thread']]);
  await expect(page.getByText(/Ya revisamos el empaque/)).toBeVisible();
  await expect(page.getByText(/Texto retirado|Privado del vendedor/)).toHaveCount(0);
  await expect(page.getByText('Mensaje retirado por moderación')).toBeVisible();
  await page.getByText('Cambiar de conversación').click();
  await page.getByText('R-2025', { exact: true }).click();
  await expect(page.getByText('La primera consulta quedó resuelta.')).toBeVisible();
  await expect(page.getByTestId('claim-send')).toHaveCount(0);
  await page.getByText('Ver reclamo más reciente').click();
  await page.getByTestId('claim-escalate').click();
  await expect(page.getByTestId('claim-escalate-confirm')).toBeVisible();
  expect(calls).toHaveLength(0);
  await page.getByTestId('claim-escalate-confirm').click();
  await expect(page.getByTestId('claim-status')).toContainText('En revisión');
  await page.getByTestId('claim-options').click();
  await page.getByTestId('claim-block').click();
  await page.getByTestId('claim-contact-confirm').click();
  await expect(page.getByText(/Solo MAYAMI recibirá/)).toBeVisible();
  await page.getByTestId('claim-message').fill('Este detalle va al equipo de MAYAMI.');
  await page.getByTestId('claim-send').click();
  await expect(page.getByText('Solo tú y MAYAMI')).toBeVisible();
  expect(calls.map((c) => c.method)).toEqual(['escalate_claim', 'claim_ugc_set_block', 'post_claim_message']);
  await checkPage(page);
});
for (const existing of [false, true])
  test('posventa · sin reenvíos al perder confirmación de ' + (existing ? 'mensaje' : 'reclamo'), async ({ page }) => {
    const { state, calls, delivery } = await buyerSupport(page, existing);
    state.fail = existing ? 'post_claim_message' : 'open_claim';
    await signIn(page);
    await visit(page, [['/claim/' + delivery, existing ? 'claim-thread' : 'claim-form']]);
    if (!existing) await page.getByTestId('claim-reason-wrong_item').click();
    const draft = page.getByTestId(existing ? 'claim-message' : 'claim-description');
    const summary = 'El color que llegó no es el que pedí.';
    await draft.fill(summary);
    const send = page.getByTestId(existing ? 'claim-send' : 'claim-submit');
    await send.click();
    await expect(page.getByTestId('claim-recover')).toBeVisible();
    await expect(draft).toHaveValue(summary);
    await expect(send).toBeDisabled();
    await page.getByTestId('claim-recover').click();
    await expect(page.getByText(/Tu mensaje ya figura/)).toBeVisible();
    await expect(page.getByTestId('claim-message')).toHaveValue('');
    expect(calls).toHaveLength(1);
    await checkPage(page);
  });
for (const foreign of [true, false])
  test('posventa · aviso vinculado al reclamo ' + (foreign ? 'ajeno' : 'propio'), async ({ page }) => {
    const { state, claim, delivery, calls } = await buyerSupport(page, true);
    state.foreign = foreign;
    const notice = {
      id: uuid(997),
      user_id: uuid(990),
      kind: 'claim_update',
      title: 'Tu tienda respondió en el reclamo del paquete de audífonos',
      body: 'Hay una respuesta de la tienda a tu consulta.',
      data: { claim_id: claim },
      created_at: '2026-12-20T10:00:00Z',
      read_at: null,
    };
    await page.route(api + '/rest/v1/notifications?**', (r) =>
      r.request().method() === 'HEAD'
        ? r.fulfill({ headers: { 'Content-Range': '0-0/1', 'Access-Control-Expose-Headers': 'Content-Range' } })
        : r.fulfill({
            json: [notice, { ...notice, id: uuid(998), user_id: uuid(999), title: 'Aviso de otra cuenta' }],
          }),
    );
    await signIn(page);
    await visit(page, [['/notifications', 'notification-' + notice.id]]);
    await expect(page.getByText('Aviso de otra cuenta')).toHaveCount(0);
    await page.getByText('Sin leer', { exact: true }).click();
    await page.getByTestId('notification-' + notice.id).click();
    if (foreign) {
      await expect(page.getByText(/No pudimos abrir este aviso/)).toBeVisible();
      expect(calls).toHaveLength(0);
      await expect(page).toHaveURL(base + '/notifications');
    } else {
      await expect(page.getByText(/Ya revisamos el empaque/)).toBeVisible();
      expect(page.url()).toContain('/claim/' + delivery);
      expect(calls.map((c) => c.method)).toEqual(['mark_notifications_read']);
      expect(calls[0]?.payload.p_ids).toEqual([notice.id]);
    }
    await checkPage(page);
  });
test('posventa · enlaces desde avisos de sistema, incluso si se abre la app desde cero', async ({ page }) => {
  const { claim } = await buyerSupport(page, true);
  const to = noticeTarget('claim_update', { claim_id: claim });
  expect(to).toEqual({ pathname: '/claim/[fulfillmentId]', params: { fulfillmentId: 'aviso', claimId: claim } });
  expect(noticeTarget('claim_update', { claim_id: claim, audience: 'store' })).toBeNull();
  expect(noticeTarget('claim_update', { claim_id: '../otro', order_id: 1 })).toBeNull();
  await signIn(page);
  await visit(page, [['/claim/aviso?claimId=' + claim, 'claim-thread']]);
  await expect(page.getByText(/Ya revisamos el empaque/)).toBeVisible();
});

test('avisos por páginas · sin marcar las siguientes páginas ni los que quedan fuera de vista', async ({ page }) => {
  const rows = Array.from({ length: 55 }, (_, i) => ({
    id: uuid(3010 + i),
    user_id: uuid(990),
    kind: 'system',
    title: 'Aviso de tu compra ' + i,
    body: 'Hay actualizaciones disponibles en los pedidos que estás siguiendo.',
    data: {},
    read_at: null as string | null,
    created_at: new Date(Date.UTC(2026, 11, 25, 12, -i)).toISOString(),
  }));
  const writes: string[][] = [];
  const requests: string[] = [];
  await page.route(api + '/rest/v1/notifications?**', (r) => {
    const q = new URL(r.request().url()).searchParams;
    requests.push(q.get('user_id') ?? '');
    if (r.request().method() === 'HEAD')
      return r.fulfill({
        headers: {
          'Content-Range': '*/' + rows.filter((n) => !n.read_at).length,
          'Access-Control-Expose-Headers': 'Content-Range',
        },
      });
    const i = Number(q.get('offset') ?? '0');
    return r.fulfill({ json: rows.slice(i, i + Number(q.get('limit') ?? '51')) });
  });
  await page.route(api + '/rest/v1/rpc/mark_notifications_read', (r) => {
    const ids: string[] = r.request().postDataJSON().p_ids;
    writes.push(ids);
    for (const n of rows) if (ids.includes(n.id)) n.read_at = new Date().toISOString();
    return r.fulfill({ json: ids.length });
  });
  await signIn(page);
  await visit(page, [['/notifications', 'notifications-list']]);
  await expect.poll(() => writes.length).toBeGreaterThan(0);
  const first = rows.filter((n) => n.read_at).length;
  expect(first).toBeGreaterThan(0);
  expect(first).toBeLessThan(20);
  await page.getByText('Sin leer', { exact: true }).click();
  await page.getByTestId('notifications-mark-loaded').click();
  await expect.poll(() => rows.filter((n) => !n.read_at).length).toBe(5);
  await page.getByTestId('notifications-more').click();
  await expect(page.getByTestId('notification-' + uuid(3064))).toBeVisible();
  expect(rows.filter((n) => !n.read_at)).toHaveLength(5);
  expect(requests.every((v) => v === 'eq.' + uuid(990))).toBe(true);
  expect(writes.flat().length).toBe(50);
  expect(new Set(writes.flat()).size).toBe(50);
  await checkPage(page);
});
test('posventa · volver con un mensaje sin enviar permite seguir escribiendo', async ({ page }) => {
  const { delivery, order, calls } = await buyerSupport(page);
  await signIn(page);
  await visit(page, [['/orders/' + order, 'claim-open-' + delivery]]);
  await page.getByTestId('claim-open-' + delivery).click();
  await page.getByTestId('claim-reason-damaged').click();
  const field = page.getByTestId('claim-description');
  await field.fill('Prueba de conservación.');
  await page.getByRole('link', { name: /back/i }).filter({ visible: true }).first().click();
  await page.getByRole('button', { name: 'Seguir aquí' }).click();
  await expect(field).toHaveValue('Prueba de conservación.');
  await page.getByRole('link', { name: /back/i }).filter({ visible: true }).first().click();
  await page.getByTestId('claim-discard-confirm').click();
  await expect(page.getByTestId('claim-open-' + delivery)).toBeVisible();
  expect(calls).toHaveLength(0);
});

for (const kind of ['nueva', 'oculta', 'sin respuesta', 'otra versión', 'cambio de normas'])
  test('opinión de app · ' + kind, async ({ page }) => {
    const { state, calls, original, order, item } = await simulateRatings(page);
    if (['oculta', 'otra versión'].includes(kind))
      state.review = { ...original, status: kind === 'oculta' ? 'hidden' : 'published' };
    if (kind === 'sin respuesta') state.fail = 'after';
    state.accepted = kind !== 'nueva' && kind !== 'cambio de normas';
    await signIn(page);
    await visit(page, [['/orders/' + order, 'review-' + item]]);
    await page.getByTestId('review-' + item).click();
    await expect(page.getByTestId('review-sheet')).toBeVisible();
    const sheet = page.getByTestId('review-sheet');
    if (kind === 'oculta') await expect(sheet.getByText(/oculta por moderación/)).toBeVisible();
    const publish = page.getByTestId('review-submit');
    await expect(publish).toBeDisabled();
    await page.getByTestId('star-4').click();
    const input = page.getByTestId('review-body');
    await input.fill('El empaque llegó en buen estado.');
    if (!state.accepted) {
      await expect(publish).toBeDisabled();
      await sheet.getByTestId('community-agree').click();
    }
    await expect(publish).toBeEnabled();
    await intactLabels(sheet);
    if (kind === 'nueva') {
      await page.getByTestId('review-sheet-close').click();
      await sheet.getByText('Seguir editando').click();
      await expect(input).toHaveValue('El empaque llegó en buen estado.');
    }
    if (kind === 'cambio de normas') state.version = 'op-2';
    if (kind === 'otra versión') state.review!.body = 'Comentario guardado desde el teléfono.';
    await publish.click();
    if (['sin respuesta', 'cambio de normas', 'otra versión'].includes(kind)) {
      await expect(page.getByTestId('review-recover')).toBeVisible();
      await expect(input).toHaveValue('El empaque llegó en buen estado.');
      await page.getByTestId('review-recover').click();
    }
    if (kind === 'cambio de normas' || kind === 'otra versión') {
      await expect(input).toHaveValue('El empaque llegó en buen estado.');
      if (kind === 'cambio de normas')
        await expect(page.getByTestId('community-agree')).toHaveAttribute('aria-checked', 'false');
      else await expect(sheet.getByText(/Comentario guardado desde el teléfono/)).toBeVisible();
      expect(calls).toHaveLength(0);
    } else {
      await expect(page.getByTestId('review-sheet')).toHaveCount(0);
      await expect(
        page.getByText(kind === 'oculta' ? /Tu opinión sigue oculta/ : /Gracias por calificar/),
      ).toBeVisible();
      await expect(page.getByTestId('review-' + item)).toContainText('Editar');
      expect(calls.map((c) => c.method)).toEqual(
        kind === 'nueva' ? ['ugc_accept_policy', 'submit_review'] : ['submit_review'],
      );
      expect(calls.at(-1)?.payload).toEqual({
        p_order_item_id: item,
        p_rating: 4,
        p_body: 'El empaque llegó en buen estado.',
      });
    }
    await checkPage(page);
  });
test('opinión de app · una opinión fuera de plazo se puede leer sin mostrar Editar', async ({ page }) => {
  const { state, original, order, item } = await simulateRatings(page);
  state.review = { ...original, created_at: '2024-01-01T10:00:00Z' };
  await signIn(page);
  await visit(page, [['/orders/' + order, /Terminó el plazo de edición de 60 días/]]);
  await expect(page.getByTestId('review-' + item)).toHaveCount(0);
  await expect(page.getByTestId('order-rate')).toHaveCount(0);
});

for (const scenario of cancellationCases) {
  test('cancelación del comprador · ' + scenario, async ({ page }) => {
    await page.setViewportSize({ width: scenario === 'confirmar' ? 390 : 320, height: 740 });
    await signIn(page);
    await observeCancel(page, true, scenario, checkPage);
  });
}

for (const width of [320, 390, 768, 1280]) {
  test('colecciones en la app con orden editorial y título vigente a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 840 });
    await page.emulateMedia({ colorScheme: width === 390 || width === 1280 ? 'dark' : 'light' });
    await page.goto('/catalog?collection=sonido&title=Otro');
    await expect(page.getByTestId('collection-context')).toContainText('Sonido en casa');
    await expect(page.getByText('Otro', { exact: true })).toHaveCount(0);
    await expect(page.getByTestId('catalog-list').getByTestId('card-title')).toHaveCount(3);
    await expect(page.getByTestId('catalog-list').getByTestId('card-title').first()).toContainText('Parlante portátil');
    await checkPage(page);
    await page.getByTestId('chip-sort').click();
    await expect(page.getByText('Destacados', { exact: true })).toBeVisible();
    await page.getByText('Menor precio', { exact: true }).click();
    await expect(page.getByTestId('catalog-list').getByTestId('card-title').first()).toContainText(
      'Audífonos Bluetooth',
    );
    await page.getByTestId('catalog-reset-filters').click();
    await expect(page.getByTestId('catalog-list').getByTestId('card-title').first()).toContainText('Parlante portátil');
    await page.getByTestId('catalog-search').fill('impresora');
    await expect(page.getByText('No encontramos productos')).toBeVisible();
    await page.getByText('Restablecer búsqueda').click();
    await expect(page.getByTestId('catalog-list').getByTestId('card-title')).toHaveCount(3);
    await checkPage(page);
    await page.goto('/catalog?collection=vacia');
    await page.getByText('Ver todo el catálogo', { exact: true }).click();
    await expect(page.getByTestId('explore-list')).toBeVisible();
  });
}
for (const slug of ['proxima', 'oculta', 'finalizada', 'inexistente']) {
  test('colecciones no visibles en enlace de app · ' + slug, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/catalog?collection=' + slug + '&title=Privada');
    await expect(page.getByText('Esta colección no está disponible')).toBeVisible();
    await expect(page.getByTestId('catalog-list').getByTestId('card-title')).toHaveCount(0);
    await expect(page.getByTestId('catalog-list')).toHaveCount(0);
    await expect(page.getByText('Privada', { exact: true })).toHaveCount(0);
    await checkPage(page);
    await page.getByText('Ver todo el catálogo', { exact: true }).click();
    await expect(page.getByTestId('explore-list')).toBeVisible();
  });
}

for (const width of [320, 390, 768, 1280]) {
  test('app · enlace de ficha compacto al compartir una variante a ' + width, async ({ page, context }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await page.emulateMedia({ colorScheme: width === 390 || width === 1280 ? 'dark' : 'light' });
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (value: string) => {
            (window as Window & { testCopy?: string }).testCopy = value;
          },
        },
      });
    });
    await page.goto('/p/audifonos-anc-over-ear?variant=' + uuid(111));
    await expect(page.getByTestId('variant-Blanco')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('product-share').click();
    const url = 'https://mayami.app/p/i/oKAAAAAAQACAAAAAAAAAAQ?v=oKAAAAAAQACAAAAAAAABEQ';
    await expect(page.getByTestId('product-share-link')).toHaveText(url);
    await page.getByTestId('product-share-copy').click();
    await expect(page.getByTestId('product-share-copy')).toHaveText('Enlace copiado');
    const copy = await page.evaluate(() => (window as Window & { testCopy?: string }).testCopy);
    expect(copy).toBe(url);
    await checkPage(page);
    const target = new URL(copy!);
    await page.goto(target.pathname + target.search);
    await expect(page.getByTestId('variant-Blanco')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('variant-Azul').click();
    await page.getByTestId('product-share').click();
    await expect(page.getByTestId('product-share-link')).toHaveText(
      'https://mayami.app/p/i/oKAAAAAAQACAAAAAAAAAAQ?v=oKAAAAAAQACAAAAAAAABEg',
    );
    await page.goto('/p/i/oKAAAAAAQACAAAAAAAAAAQ?v=oKAAAAAAQACAAAAAAAABEg');
    await expect(page.getByTestId('variant-Azul')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('product-add')).toHaveCount(0);
    await checkPage(page);
  });
}
for (const width of [320, 1280]) {
  test('app · enlace de ficha con vendedor ambiguo, variante ajena y coincidencia a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/p/sonido-inalambrico');
    await expect(page.getByRole('heading', { name: 'Elige la tienda' })).toBeVisible();
    await expect(page.getByTestId('product-title')).toHaveCount(0);
    await checkPage(page);
    await page.getByRole('link', { name: /La Casa del Sonido, Audífonos/ }).click();
    await expect(page.getByTestId('product-title')).toContainText('Audífonos Bluetooth');
    await expect(page).toHaveURL(base + '/product/' + uuid(942));
    await page.goto('/p/sonido-inalambrico?v=oKAAAAAAQACAAAAAAAACkQ');
    await expect(page.getByTestId('variant-Blanco')).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(base + '/product/' + uuid(941) + '?variant=' + uuid(291));
    await page.goto('/p/sonido-inalambrico?v=oKAAAAAAQACAAAAAAAABEQ');
    await expect(page.getByText(/No encontramos la opción indicada/)).toBeVisible();
    await expect(page.getByTestId('product-title')).toHaveCount(0);
  });
}
test('app · enlace de ficha con código incorrecto y opciones en conflicto', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/p/i/oKAAAAAAQACAAAAAAAAAAB');
  await expect(page.getByText('Este producto no está disponible')).toBeVisible();
  await expect(page.getByTestId('product-title')).toHaveCount(0);
  await page.goto('/p/i/oKAAAAAAQACAAAAAAAAAAQ?v=invalido');
  await expect(page.getByText('No pudimos identificar la opción')).toBeVisible();
  await checkPage(page);
  await page.getByText('Ver todas las opciones').click();
  await expect(page.getByTestId('product-title')).toBeVisible();
  await page.goto('/p/audifonos-anc-over-ear?v=oKAAAAAAQACAAAAAAAABEQ&variant=' + uuid(110));
  await expect(page.getByText('No pudimos identificar la opción')).toBeVisible();
  await expect(page.getByTestId('product-title')).toHaveCount(0);
});

test('enlace de ficha · una visita directa no solicita la portada oculta', async ({ page }) => {
  const paths: string[] = [];
  page.on('request', (r) => {
    if (r.url().startsWith(api) && r.method() === 'POST') paths.push(new URL(r.url()).pathname);
  });
  await page.goto('/p/i/oKAAAAAAQACAAAAAAAAAAQ?v=oKAAAAAAQACAAAAAAAABEQ');
  await expect(page.getByTestId('variant-Blanco')).toHaveAttribute('aria-pressed', 'true');
  await page.waitForLoadState('networkidle');
  expect(paths.filter((p) => p.endsWith('/home_feed'))).toHaveLength(0);
  await expect(page.getByTestId('home-masthead')).toHaveCount(0);
  await page.getByRole('button', { name: 'Volver', exact: true }).click();
  await expect(page.getByTestId('home-masthead')).toBeVisible();
  await expect(page.getByTestId('home-category-bridge')).toBeVisible();
  expect(paths.filter((p) => p.endsWith('/home_feed'))).toHaveLength(1);
});

test('app · regresar desde una ficha conserva el lugar de Inicio y sus colecciones', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const shelf = page.getByTestId('collection-sonido');
  const result = shelf.getByRole('link', { name: /Parlante portátil/ });
  await expect(result).toBeVisible();
  await page.waitForLoadState('networkidle');
  await result.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await expect(result).toBeInViewport();
  const before = await result.boundingBox();
  expect(before).toBeTruthy();
  await result.click();
  await expect(page.getByTestId('product-title')).toContainText('Parlante portátil');
  await page.getByTestId('product-back').click();
  await expect(result).toBeInViewport();
  await expect.poll(async () => Math.abs(((await result.boundingBox())?.y ?? -1000) - before!.y)).toBeLessThan(15);
  await shelf.getByRole('link', { name: 'Ver todo: Sonido en casa' }).click();
  await expect(page.getByTestId('collection-context')).toContainText('Sonido en casa');
  await expect(page.getByTestId('catalog-list').getByTestId('card-title')).toHaveCount(3);
});

for (const size of [
  { width: 320, height: 540 },
  { width: 740, height: 360 },
  { width: 1280, height: 860 },
]) {
  test('acceso seguro · logo centrado, correcciones y regreso desde compra ' + size.width, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/sign-in?returnTo=%2Fcheckout');
    for (const field of ['sign-in-email', 'sign-up-name', 'forgot-email']) {
      await expect(page.getByTestId(field)).toBeVisible();
      const mark = page.getByTestId('brand-mark').filter({ visible: true }).last();
      const box = (await mark.boundingBox())!;
      const back = await page.getByTestId('auth-back').filter({ visible: true }).last().boundingBox();
      expect(Math.abs(box.x + box.width / 2 - size.width / 2)).toBeLessThan(2);
      expect(back!.x + back!.width).toBeLessThan(box.x);
      await checkPage(page);
      if (field === 'sign-in-email') {
        await page.getByTestId('sign-in-submit').click();
        await expect(page.getByTestId(field)).toBeFocused();
        await expect(page.getByTestId(field)).toHaveAttribute('aria-invalid', 'true');
        await page.getByRole('button', { name: 'Crear una cuenta' }).click();
        await expect(page).toHaveURL(/sign-up\?returnTo=%2Fcheckout/i);
      } else if (field === 'sign-up-name') {
        await page.getByTestId('sign-up-submit').click();
        await expect(page.getByTestId(field)).toBeFocused();
        await page.getByRole('link', { name: 'Inicia sesión', exact: true }).click();
        await page.getByRole('link', { name: 'Olvidé mi contraseña' }).click();
        await expect(page).toHaveURL(/forgot-password\?returnTo=%2Fcheckout/i);
      } else {
        await page.getByRole('button', { name: 'Volver a iniciar sesión' }).click();
        await expect(page).toHaveURL(/sign-in\?returnTo=%2Fcheckout/i);
      }
    }
  });
}
test('acceso seguro · un enlace recibido nunca envía códigos ni toma una sesión', async ({ page }) => {
  const local = await accessFixture(page);
  await visit(page, [
    [
      '/verify-email?email=buyer%40example.com&resend=1&verification=falso&returnTo=%2F%2Fexample.com',
      /Falta tu correo/,
    ],
    ['/auth-callback?code=ajeno', 'confirm-invalid'],
    ['/reset-password?code=ajeno', 'reset-link-invalid'],
  ]);
  expect(local.calls).toEqual([]);
  await page.getByRole('button', { name: 'Pedir un código' }).click();
  await page.getByTestId('auth-back').filter({ visible: true }).last().click();
  await expect(page.getByTestId('sign-in-email')).toBeVisible();
  expect(local.calls).toEqual([]);
});
for (const register of [true, false]) {
  test(
    'acceso seguro · verificación privada al ' + (register ? 'registrar' : 'iniciar sesión sin confirmar'),
    async ({ page }) => {
      const local = await accessFixture(page);
      const form = register ? 'sign-up' : 'sign-in';
      await page.goto('/' + form + '?returnTo=%2Ffavorites');
      if (register) await page.getByTestId('sign-up-name').fill('Cliente de prueba');
      await page.getByTestId(form + '-email').fill(local.email);
      await page.getByTestId(form + '-password').fill('LocalFixture-26');
      await page.getByTestId(form + '-submit').click();
      await expect(page.getByTestId('code-input')).toBeVisible();
      await expect(page.getByText(local.email, { exact: true })).toBeVisible();
      const address = new URL(page.url());
      expect(address.pathname).toBe('/verify-email');
      expect(decodeURIComponent(address.href)).not.toMatch(/@|email=|resend|LocalFixture/);
      expect(address.searchParams.get('returnTo')).toBe('/favorites');
      expect(local.calls).toEqual(register ? ['signup'] : ['token', 'resend']);
      if (!register) {
        expect(status.get(page)!.splice(0)).toEqual(['400 /auth/v1/token']);
        await expect(page.getByText(/Tu correo aún no está confirmado/)).toBeVisible();
      }
      await checkPage(page);
      await expect(page.getByTestId('code-resend-wait')).toBeVisible();
      await page.getByTestId('code-input').fill('12345678');
      await expect(page.getByTestId('code-error')).toBeVisible();
      expect(status.get(page)!.splice(0)).toEqual(['403 /auth/v1/verify']);
      await page.getByTestId('code-input').fill('87654321');
      await expect(page.getByTestId('verify-done')).toBeVisible();
      expect(local.calls.filter((x) => x === 'verify')).toHaveLength(2);
      await page.getByRole('button', { name: 'Continuar', exact: true }).click();
      await expect(page).toHaveURL(/\/favorites$/);
      // Verify the destination before replacing the document with the old verification URL.
      await expect(page.getByTestId('favorites-list')).toBeVisible();
      await expect(page.getByTestId('favorites-count')).toBeVisible();
      await page.waitForLoadState('networkidle');
      await page.goto(address.href);
      await expect(page.getByText('Falta tu correo')).toBeVisible();
      expect(local.calls.filter((x) => x === 'resend')).toHaveLength(register ? 0 : 1);
    },
  );
}
test('acceso seguro · recuperación, envío único, error y cambio de contraseña simulado', async ({ page }) => {
  const local = await accessFixture(page);
  local.delay();
  await page.goto('/forgot-password?returnTo=%2Faccount');
  const input = page.getByTestId('forgot-email');
  await input.fill('usuario@');
  await input.press('Enter');
  await expect(page.getByText('Escribe un correo válido.')).toBeVisible();
  expect(local.calls).toEqual([]);
  await input.fill(local.email);
  await input.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('code-input')).toBeVisible();
  expect(local.calls).toEqual(['recover']);
  await page.getByTestId('code-input').fill('87654321');
  await page.getByTestId('reset-password').fill('Cambio-local-26');
  await page.getByTestId('reset-password-repeat').fill('Otro-valor-123');
  await expect(page.getByText('Las contraseñas no coinciden.').first()).toBeVisible();
  expect(local.calls).toEqual(['recover', 'verify']);
  await page.getByTestId('reset-password-repeat').fill('Cambio-local-26');
  await page.getByTestId('reset-submit').click();
  await expect(page.getByTestId('reset-done')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
  expect(local.calls).toEqual(['recover', 'verify', 'user']);
});

test('acceso seguro · pedir otro código espera su turno y volver limpia el anterior', async ({ page }) => {
  const local = await accessFixture(page);
  await page.clock.install();
  await page.goto('/forgot-password?returnTo=%2Fcart');
  await page.getByTestId('forgot-email').fill(local.email);
  await page.getByTestId('forgot-submit').click();
  await expect(page.getByTestId('code-resend-wait')).toBeVisible();
  const code = page.getByTestId('code-input');
  await code.fill('456');
  await page.clock.fastForward(61_000);
  local.delay();
  await page.getByTestId('code-resend').click();
  await expect(code).not.toBeEditable();
  await expect(page.getByTestId('code-change-email')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByText(/Te enviamos un código nuevo/)).toBeVisible();
  await expect(code).toHaveValue('');
  await expect(page.getByTestId('code-resend-wait')).toBeVisible();
  await page.getByTestId('code-change-email').click();
  await expect(page.getByTestId('forgot-email')).toHaveValue(local.email);
  expect(local.calls).toEqual(['recover', 'recover']);
});

test('preferencias de la app · visitante conserva el tema sin ver los datos de otra cuenta', async ({ page }) => {
  const local = await buyerPreferences(page);
  await page.goto('/settings');
  await expect(page.getByText('Apariencia', { exact: true })).toBeVisible();
  await expect(page.getByRole('switch')).toHaveCount(0);
  await expect(page.getByTestId('request-deletion')).toHaveCount(0);
  await expect(page.getByTestId('clear-history')).toHaveCount(0);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/sign-in\?returnTo=%2Fsettings/i);
  expect(local.permissionChecks).toBe(0);
  await page.getByTestId('sign-in-email').fill('buyer@example.com');
  await page.getByTestId('sign-in-password').fill('LocalFixture-26');
  await page.getByTestId('sign-in-submit').click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByTestId('settings-news')).toBeVisible();
  await checkPage(page);
});
for (const width of [320, 1280]) {
  test('preferencias de la app · elección guardada, historial y regreso a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    const prefs = await buyerPreferences(page);
    await signIn(page);
    await page.goto('/settings');
    const push = page.getByRole('switch', { name: 'Avisos de la app' });
    const news = page.getByRole('switch', { name: 'Novedades por correo' });
    const personal = page.getByRole('switch', { name: 'Recomendaciones personalizadas' });
    await expect(news).not.toBeChecked();
    await news.click();
    await expect(news).toBeChecked();
    await expect(page.getByText('Preferencia guardada.')).toBeVisible();
    await push.click();
    await expect(push).not.toBeChecked();
    await personal.click();
    await expect(personal).not.toBeChecked();
    await checkPage(page);
    expect(prefs.changes).toEqual([
      { marketing_opt_in: true },
      { preferences: { notifications: { push: false, order: true }, other: 'kept' } },
      { personalization_enabled: false },
    ]);
    await page.getByTestId('clear-history').click();
    await page.getByRole('button', { name: 'Conservar historial' }).click();
    await expect(page.getByTestId('clear-history-sheet')).toHaveCount(0);
    expect(prefs.cleared).toBe(0);
    await page.getByTestId('clear-history').click();
    await page.getByTestId('clear-history-sheet-confirm').click();
    await expect(page.getByText('Historial borrado.')).toBeVisible();
    expect(prefs.cleared).toBe(1);
    expect(prefs.deletion).toBe(0);
    const reads = prefs.reads;
    await page.reload();
    await expect.poll(() => prefs.reads).toBeGreaterThan(reads);
    await expect(news).toBeChecked();
    await expect(personal).not.toBeChecked();
  });
}
for (const scenario of [
  'solicitud pendiente',
  'cancelar',
  'solicitud simulada',
  'conflicto',
  'respuesta perdida',
  'desconexión',
]) {
  test('preferencias de la app · ' + scenario, async ({ page, context }) => {
    const local = await buyerPreferences(page);
    local.pending = scenario === 'solicitud pendiente';
    await signIn(page);
    await page.goto('/settings');
    const deletion = page.getByTestId('request-deletion');
    const news = page.getByRole('switch', { name: 'Novedades por correo' });
    await expect(news).toBeVisible();
    if (local.pending) {
      await expect(page.getByText('Solicitud recibida')).toBeVisible();
      await expect(deletion).toHaveCount(0);
    } else if (scenario === 'cancelar' || scenario === 'solicitud simulada') {
      await page.getByRole('textbox', { name: 'Motivo (opcional)' }).fill('Prueba local de cancelación');
      await deletion.click();
      await expect(page.getByTestId('request-deletion-sheet')).toBeVisible();
      if (scenario === 'cancelar') {
        await page.getByRole('button', { name: 'Conservar mi cuenta' }).click();
        await expect(deletion).toBeVisible();
        await expect(page.getByRole('textbox', { name: 'Motivo (opcional)' })).toHaveValue(
          'Prueba local de cancelación',
        );
      } else {
        await page.getByTestId('request-deletion-sheet-confirm').click();
        await expect(page.getByText('Solicitud recibida')).toBeVisible();
        await page.reload();
        await expect(page.getByText('Solicitud recibida')).toBeVisible();
        await expect(deletion).toHaveCount(0);
      }
    } else if (scenario === 'desconexión') {
      await context.setOffline(true);
      try {
        await expect(page.getByText(/Conéctate para cambiar las preferencias/)).toBeVisible();
        await expect(news).toBeDisabled();
        await expect(page.getByTestId('clear-history')).toHaveAttribute('aria-disabled', 'true');
      } finally {
        await context.setOffline(false);
      }
      await expect(news).toBeEnabled();
    } else {
      local.conflict = scenario === 'conflicto';
      local.lost = scenario === 'respuesta perdida';
      await news.click();
      if (local.conflict) {
        await expect(page.getByText(/Tus preferencias cambiaron/)).toBeVisible();
        await page.getByRole('button', { name: 'Actualizar preferencias' }).click();
        await expect(news).toBeEnabled();
        await expect(news).not.toBeChecked();
      } else {
        await expect(page.getByText('Preferencia guardada.')).toBeVisible();
        await expect(news).toBeChecked();
      }
    }
    await checkPage(page);
    expect(local.changes).toHaveLength(local.lost || local.conflict ? 1 : 0);
    expect(local.cleared).toBe(0);
    expect(local.deletion).toBe(scenario === 'solicitud simulada' ? 1 : 0);
  });
}

for (const scenario of [
  'foto y confirmación',
  'respuesta perdida',
  'operación sin confirmar',
  'otra foto',
  'imagen ausente',
]) {
  test('foto de perfil · ' + scenario, async ({ page }) => {
    const local = await avatarFixture(page);
    if (scenario === 'imagen ausente') {
      local.broken = true;
      local.active = uuid(990) + '/anterior.png';
    }
    await signIn(page);
    await page.goto('/account');
    const photo = page.getByTestId('account-photo');
    const sheet = page.getByTestId('photo-sheet');
    await expect(page.getByTestId('account-name')).toHaveText('Cliente de prueba');
    if (local.broken) {
      await expect(photo.getByText('CD')).toBeVisible();
      return;
    }
    await choosePhoto(page);
    await expect(sheet.getByText('Así se verá tu foto.')).toBeVisible();
    await page.getByTestId('photo-cancel').click();
    await expect(sheet).toHaveCount(0);
    expect(local.uploads).toBe(0);
    await choosePhoto(page);
    local.lose = scenario === 'respuesta perdida';
    local.loseBefore = scenario === 'operación sin confirmar';
    if (scenario === 'otra foto') local.active = uuid(990) + '/actual.png';
    await page.getByTestId('photo-save').click();
    if (scenario === 'otra foto' || local.loseBefore) {
      await expect(page.getByTestId('photo-error')).toContainText(
        local.loseBefore ? 'No pudimos confirmar' : 'cambió en otro lugar',
      );
      expect(local.changes).toBe(local.loseBefore ? 1 : 0);
      expect(local.folders).toEqual([]);
      await page.getByRole('button', { name: 'Revisar perfil' }).click();
      await expect(sheet).toHaveCount(0);
      return;
    }
    await expect(sheet).toHaveCount(0);
    await expect(photo.getByTestId('avatar-photo')).toBeVisible();
    expect(local.changes).toBe(1);
    expect(local.uploads).toBe(1);
    expect(local.folders).toEqual([]);
    const first = local.active;
    expect(first).toBeTruthy();
    await photo.click();
    await page.getByTestId('photo-remove').click();
    await page.getByTestId('photo-remove-cancel').click();
    expect(local.changes).toBe(1);
    await page.getByTestId('photo-remove').click();
    local.lose = false;
    await page.getByTestId('photo-remove-confirm').click();
    await expect(sheet).toHaveCount(0);
    await expect(photo.getByText('CD')).toBeVisible();
    expect(local.changes).toBe(2);
    expect(local.active).toBeNull();
    expect(local.folders).toEqual([first]);
    await checkPage(page);
  });
}

for (const width of [320, 412])
  test('Mis productos por nombre y estado en todo el catálogo · ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await signIn(page, 'seller');
    const queries = await sellerCatalog(page);
    await page.goto('/my-store/products');
    const find = page.getByTestId('seller-find');
    const items = page.locator('[data-testid^="seller-product-"]:visible');
    await expect(items).toHaveCount(30);
    await page.getByTestId('seller-products-more').click();
    await expect(items).toHaveCount(60);
    await expect(page.getByTestId('seller-products-more')).toHaveCount(0);
    expect(queries.some((q) => q.offset === 30)).toBe(true);
    await page.getByRole('button', { name: 'Volver al buscador' }).click();
    await expect(find).toBeInViewport();
    await find.fill('USB-C');
    await expect(items).toHaveCount(2);
    await page.getByTestId('seller-status').click();
    await checkPage(page);
    await page.getByTestId('seller-filter-rejected').click();
    await expect(items).toHaveCount(1);
    await expect(items.first()).toContainText('Falta la foto del conector');
    await expect(items.first()).toContainText('Sin foto');
    await find.fill('100%_');
    await expect.poll(() => queries.at(-1)?.term).toBe('100\\%\\_');
    await expect(items).toHaveCount(1);
    await checkPage(page);
    await find.fill('12345');
    await expect(page.getByText('Sin coincidencias', { exact: true })).toBeVisible();
    await expect(page.getByText('Aún no tienes productos', { exact: true })).toHaveCount(0);
    await page.getByTestId('seller-clear').click();
    await expect(items).toHaveCount(60); // Keep both previously loaded pages when clearing the filters.
    await expect(items.first()).toContainText('Producto de prueba 1');
    await expect(find).toHaveValue('');
    await find.fill('USB');
    await expect(items).toHaveCount(2);
    await page.getByTestId('seller-find-clear').click();
    await expect(find).toBeFocused();
    await expect(items).toHaveCount(60);
  });

for (const scenario of [
  'perfil',
  'deshacer',
  'campo compartido',
  'otra versión',
  'llegó tarde',
  'respuesta perdida',
  'sin respuesta',
  'sin acceso',
  'imágenes',
] as const) {
  test('Perfil móvil del vendedor · ' + scenario, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await signIn(page, 'seller');
    const state = await storeEditor(page);
    await page.goto('/my-store/settings');
    const id = (key: string) => page.getByTestId('store-' + key);
    const name = id('name'),
      save = id('save');
    await expect(name).toHaveValue('Mundo de prueba');
    await expect(id('preview-name')).toHaveText('Mundo de prueba');
    const ok = page.getByText('Perfil guardado. Los datos de tu tienda quedaron actualizados.', { exact: true });
    await name.fill('Mi nombre');
    await expect(id('preview-name')).toHaveText('Mi nombre');
    await expect(save).toBeInViewport();
    await checkPage(page);
    if (scenario === 'perfil') {
      await id('email').fill('mal');
      await expect(save).toBeDisabled();
      await id('email').fill('negocio@example.com');
      await id('accent-plum').click();
      await expect(id('accent-plum')).toHaveAttribute('aria-pressed', 'true');
      await id('returns').fill('Días hábiles');
      state.row.policies.warranty = 'Nueva garantía';
      state.row.tagline = 'Otra sesión';
      state.row.updated_at = '2026-12-12T13:20:14.000Z';
      await save.click();
      await expect(ok).toBeVisible();
      expect(state.attempts).toEqual([
        {
          name: 'Mi nombre',
          accent: 'plum',
          policies: { returns: 'Días hábiles', warranty: 'Nueva garantía', custom: { visible: true } },
        },
      ]);
      await expect(id('tagline')).toHaveValue('Otra sesión');
      await expect(id('warranty')).toHaveValue('Nueva garantía');
      await expect(id('dirty')).toHaveCount(0);
      await page.reload();
      await expect(name).toHaveValue('Mi nombre');
      await expect(id('accent-plum')).toHaveAttribute('aria-pressed', 'true');
      await id('open-public').click();
      await expect(page).toHaveURL(/\/store\/tienda-de-prueba/);
      return;
    }
    if (scenario === 'deshacer') {
      await id('discard').click();
      await page.getByRole('button', { name: 'Seguir editando' }).click();
      await expect(name).toHaveValue('Mi nombre');
      await id('discard').click();
      await id('discard-changes-confirm').click();
      await expect(name).toHaveValue('Mundo de prueba');
      await expect(save).toHaveCount(0);
      expect(state.attempts).toEqual([]);
      return;
    }
    if (scenario === 'campo compartido' || scenario === 'otra versión' || scenario === 'llegó tarde') {
      await id('tagline').fill('Otra frase');
      if (scenario === 'llegó tarde') state.late = true;
      else {
        state.row.name = 'Del panel';
        state.row.updated_at = '2026-12-12T13:20:14.000Z';
      }
      await save.click();
      await expect(id('changes')).toBeVisible();
      await expect(id('choose-name-local')).toContainText('Mi nombre');
      await expect(id('choose-name-current')).toContainText(state.row.name);
      expect(state.attempts.length).toBe(scenario === 'llegó tarde' ? 1 : 0);
      await expect(id('merge')).toBeDisabled();
      await checkPage(page);
      const mine = scenario !== 'otra versión';
      await id(mine ? 'choose-name-local' : 'choose-name-current').click();
      await id('merge').click();
      await expect(name).toHaveValue(mine ? 'Mi nombre' : 'Del panel');
      await save.click();
      await expect(ok).toBeVisible();
      expect(state.attempts.at(-1)).toEqual({ ...(mine ? { name: 'Mi nombre' } : {}), tagline: 'Otra frase' });
      return;
    }
    if (scenario === 'sin acceso') {
      state.allowed = false;
      await save.click();
      await expect(page.getByText(/Comprueba el acceso a tu tienda/)).toBeVisible();
      expect(state.attempts.length).toBe(0);
      return;
    }
    if (scenario === 'imágenes') {
      await choosePhoto(page, 'store-pick-cover');
      await id('undo-cover').click();
      await choosePhoto(page, 'store-pick-logo');
      await expect(id('undo-logo')).toBeVisible();
    }
    state.loss = scenario === 'respuesta perdida';
    state.down = !state.loss;
    await save.click();
    if (state.down) {
      await expect(page.getByText('Tu borrador sigue aquí', { exact: true })).toBeVisible();
      await expect(name).toHaveValue('Mi nombre');
      state.down = false;
      await save.click();
    }
    await expect(ok).toBeVisible();
    expect(state.attempts).toHaveLength(state.loss ? 1 : 2);
    if (scenario === 'imágenes') {
      expect(state.uploads.length).toBe(1);
      expect(state.attempts[0]).toEqual(state.attempts[1]);
      expect(state.row.cover_path).toBeNull();
      expect(state.row.logo_path).toContain('/logo-');
      await expect.poll(() => state.views.some((path) => path.endsWith('/' + state.row.logo_path))).toBe(true);
    }
    await checkPage(page);
  });
}

function searchRequests(page: Page) {
  const reads: Record<string, unknown>[] = [];
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url() === api + '/rest/v1/rpc/search_products') reads.push(req.postDataJSON());
  });
  return reads;
}
for (const width of [320, 390, 768, 1280]) {
  test('Filtro de precio en una tienda · ' + width, async ({ page }) => {
    const reads = searchRequests(page);
    await page.setViewportSize({ width, height: width === 320 ? 620 : 844 });
    await page.goto(
      '/tienda/tienda-de-prueba?category=audio&q=bluetooth&availability=on_order&sort=price_desc&min=19%2C90&max=25&store=otra&token=ignorar',
    );
    const cards = page.getByTestId('store-catalog').getByTestId('card-title');
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText('Audífonos Bluetooth');
    await expect(page).toHaveURL(/\/store\/tienda-de-prueba\?/);
    expect(page.url()).not.toMatch(/ignorar|otra/);
    expect(reads.length).toBeGreaterThan(0);
    for (const read of reads)
      expect(read).toMatchObject({
        p_query: 'bluetooth',
        p_category: 'audio',
        p_store: 'tienda-de-prueba',
        p_min_price: 19.9,
        p_max_price: 25,
        p_availability: ['on_order'],
        p_sort: 'price_desc',
      });
    await expect(page.getByTestId('catalog-filter')).toHaveAccessibleName('Filtrar, 2 activos');
    await checkPage(page);
    const open = page.getByTestId('catalog-filter'),
      min = page.getByTestId('catalog-min'),
      max = page.getByTestId('catalog-max'),
      apply = page.getByTestId('catalog-apply-filters');
    await open.click();
    await expect(min).toHaveValue('19,90');
    await expect(max).toHaveValue('25');
    await min.fill('28,51');
    await expect(apply).toBeDisabled();
    await expect(page.getByTestId('catalog-price-issue')).toContainText('máximo');
    await expect(max).toHaveAttribute('aria-invalid', 'true');
    await checkPage(page);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('catalog-filters')).toHaveCount(0);
    await open.click();
    await expect(min).toHaveValue('19,90');
    await min.fill('7e8');
    await expect(apply).toBeDisabled();
    await min.fill('20,19');
    await max.fill('20.20');
    await expect(apply).toBeEnabled();
    await apply.click();
    await expect(page.getByText('No encontramos productos', { exact: true })).toBeVisible();
    expect(reads.at(-1)).toMatchObject({ p_min_price: 20.19, p_max_price: 20.2 });
    await page.getByTestId('catalog-reset-filters').click();
    await expect(cards).toHaveCount(2);
    expect(reads.at(-1)).toMatchObject({
      p_query: 'bluetooth',
      p_category: null,
      p_store: 'tienda-de-prueba',
      p_sort: 'relevance',
      p_availability: null,
      p_min_price: null,
      p_max_price: null,
    });
    await expect(page.getByTestId('catalog-search')).toHaveValue('bluetooth');
    await checkPage(page);
  });
}
test('Enlace de tienda y colección · contexto vencido, inexistente o inválido', async ({ page }) => {
  const reads = searchRequests(page);
  for (const [path, title] of [
    ['/tienda/inexistente', 'Esta tienda no está disponible'],
    ['/tienda/tienda-de-prueba?min=20&max=5', 'Revisa los filtros del enlace'],
    ['/catalog?min=desconocido', 'No pudimos aplicar los filtros'],
    ['/tienda/tienda-de-prueba?collection=terminada', 'Esta colección no está disponible'],
  ] as const) {
    await page.goto(path);
    await expect(page.getByText(title, { exact: true })).toBeVisible();
    await expect(page.getByTestId('card-title')).toHaveCount(0);
  }
  expect(reads).toHaveLength(0);
  await page.getByRole('button', { name: 'Ver la tienda sin filtros' }).click();
  await expect(page.getByTestId('store-name')).toBeVisible();
  await expect(page.getByTestId('card-title').first()).toBeVisible();
  expect(reads.at(-1)).toMatchObject({ p_store: 'tienda-de-prueba', p_collection: null });
  // Option prices are a separate request. A direct document navigation would abort it in WebKit.
  await expect(page.getByRole('button', { name: 'Color Verde', exact: true }).first()).toBeVisible();
  await page.waitForLoadState('networkidle');
});
test('Enlace de tienda y colección · selección de productos y precio', async ({ page }) => {
  const reads = searchRequests(page);
  await page.goto('/tienda/tienda-de-prueba?collection=sonido&min=15');
  await expect(page.getByTestId('store-collection')).toContainText('Sonido en casa');
  await expect(page.getByTestId('card-title').first()).toBeVisible();
  expect(reads.at(-1)).toMatchObject({ p_store: 'tienda-de-prueba', p_collection: 'sonido', p_min_price: 15 });
});

test('Resultados móviles completos sin sugerir otra página y sin filas anteriores al escribir', async ({ page }) => {
  await page.route(api + '/rest/v1/rpc/search_products', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    const body = route.request().postDataJSON();
    if (body.p_query) return route.continue();
    const response = await route.fetch();
    const rows = await response.json();
    expect(body.p_limit).toBe(21);
    expect(body.p_offset).toBe(0);
    const more = [1, 2].map((n) => ({ ...rows[0], id: uuid(30 + n), slug: 'extra-' + n }));
    await route.fulfill({ response, json: [...rows, ...more] });
  });
  await page.goto('/explore');
  const count = page.getByTestId('catalog-count');
  await expect(count).toHaveText('20 productos');
  const input = page.getByTestId('catalog-search');
  await input.fill('sin resultados 784');
  await expect(page.getByTestId('card-title')).toHaveCount(0);
  await expect(input).toBeFocused();
  await expect(count).toHaveText('Sin resultados');
  await page.getByRole('button', { name: 'Borrar búsqueda' }).click();
  await expect(count).toHaveText('20 productos');
  await expect(input).toBeFocused();
  await expect(page.getByRole('button', { name: 'Color Verde', exact: true }).first()).toBeVisible();
});
test('Tienda móvil sin conexión y recuperación del enlace', async ({ page, context }) => {
  await page.route(api + '/rest/v1/rpc/store_profile', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    const response = await route.fetch();
    const store = await response.json();
    await route.fulfill({
      response,
      json: {
        ...store,
        policies: { warranty: 'Presenta la factura de compra', custom: { ok: true } },
        reviews: [
          {
            id: uuid(52),
            rating: 5,
            author: 'Comprador',
            body: 'Comentario de ejemplo',
            created_at: '2026-12-25T12:00:00.000Z',
            product_title: 'Artículo uno',
          },
        ],
      },
    });
  });
  await page.goto('/store/tienda-de-prueba');
  await expect(page.getByTestId('store-name')).toBeVisible();
  await expect(page.getByText('Comentario de ejemplo')).toHaveCount(0);
  await page.getByTestId('store-reviews').click();
  await expect(page.getByText('Comentario de ejemplo')).toBeVisible();
  await page.getByRole('button', { name: 'Ver productos' }).click();
  await page.getByTestId('store-policies').click();
  await expect(page.getByText('Presenta la factura de compra', { exact: true })).toBeVisible();
  await checkPage(page);
  await page.getByRole('button', { name: 'Entendido' }).click();
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await expect(page.getByTestId('store-name')).toBeVisible();
  // The cached card can be visible while the account-specific store profile is still refreshing.
  const updated = page.waitForResponse(
    (res) => res.url() === api + '/rest/v1/rpc/store_profile' && res.request().method() === 'POST',
  );
  await context.setOffline(false);
  const profile = await updated;
  expect(profile.ok()).toBe(true);
  await profile.finished();
  await expect(page.getByTestId('store-name')).toBeVisible();
  await expect(page.getByTestId('card-title').first()).toBeVisible();
});

for (const width of [320, 768])
  test('Elegir una categoría fuera de vista y ajustar el precio · ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 680 });
    const requests = searchRequests(page);
    await page.goto('/explore');
    await page.getByTestId('all-categories').click();
    await page.getByRole('radio', { name: 'Odontología', exact: true }).click();
    await expect(page.getByTestId('catalog-count')).toContainText('Odontología');
    await expect(page.getByTestId('catalog-count')).toContainText('2 productos');
    await expect(page.getByTestId('card-title')).toContainText(['Espejos dentales', 'Guantes de nitrilo']);
    await expect(page.getByTestId('chip-category-odontologia')).toHaveAttribute('aria-pressed', 'true');
    await checkPage(page);
    await page.getByTestId('catalog-filter').click();
    await page.getByRole('radio', { name: '15 a 50 USD', exact: true }).click();
    await expect(page.getByTestId('catalog-min')).toHaveValue('15');
    await expect(page.getByTestId('catalog-max')).toHaveValue('50');
    await page.getByTestId('catalog-apply-filters').click();
    await expect.poll(() => requests.at(-1)?.p_max_price).toBe(50);
    expect(requests.at(-1)).toMatchObject({ p_min_price: 15, p_category: 'odontologia' });
    await expect(page.getByTestId('card-title')).toHaveCount(1);
    await expect(page.getByTestId('card-title')).toContainText('Espejos dentales');
    await page.getByTestId('catalog-filter').click();
    await page.getByRole('button', { name: 'Restablecer precio y disponibilidad' }).click();
    await expect(page.getByRole('radio', { name: 'Cualquier precio' })).toHaveAttribute('aria-checked', 'true');
    await page.getByTestId('catalog-apply-filters').click();
    await expect(page.getByTestId('catalog-filter')).toHaveAccessibleName('Filtrar');
    await expect(page.getByTestId('catalog-count')).toContainText('Odontología');
    await page.getByTestId('all-categories').click();
    await page.getByRole('radio', { name: 'Todo', exact: true }).click();
    await expect(page.getByTestId('catalog-count')).toHaveText('18 productos');
    await expect(page.getByRole('button', { name: 'Color Verde', exact: true }).first()).toBeVisible();
  });

for (const kind of ['normal', 'pérdida', 'fallo', 'sin ficha', 'búsqueda'] as const)
  test('Lista de favoritos en la app · ' + kind, async ({ page }) => {
    const state = await savedItems(
      page,
      kind === 'sin ficha' ? [978] : kind === 'búsqueda' ? [1, 2, 3, 4, 5, 978] : [1],
      'mobile',
    );
    await signIn(page);
    const before = state.reads;
    await page.goto('/favorites');
    const heart = page.getByTestId('card-favorite-audifonos-anc-over-ear'),
      count = page.getByTestId('favorites-count');
    if (kind === 'sin ficha') {
      await expect(page.getByTestId('favorites-unlisted')).toContainText('Sigue en tu lista');
      await expect(page.getByText('Aún no tienes favoritos')).toHaveCount(0);
      expect(state.changes).toHaveLength(0);
      return;
    }
    await expect(heart).toBeVisible();
    await expect(heart).toHaveAttribute('aria-pressed', 'true');
    await expect(count).toContainText(kind === 'búsqueda' ? '6 productos' : '1 producto');
    await checkPage(page);
    expect(state.reads - before).toBe(1);
    if (kind === 'búsqueda') {
      const input = page.getByTestId('favorites-search');
      await input.fill('audifonos bluetooth');
      await expect(page.getByTestId('card-title')).toHaveCount(1);
      await expect(page.getByTestId('card-title')).toContainText('Audífonos Bluetooth');
      await input.fill('sin una coincidencia');
      await expect(page.getByText('Sin coincidencias', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Ver todos', exact: true }).click();
      await expect(input).toHaveValue('');
      await expect(page.getByTestId('card-title')).toHaveCount(5);
      await expect(page.getByTestId('favorites-unlisted')).toBeVisible();
      expect(state.changes).toHaveLength(0);
      return;
    }
    state.offline = kind === 'fallo';
    state.loseResponse = kind === 'pérdida';
    state.delay = 230;
    await heart.click();
    await expect(heart).toBeDisabled();
    await expect(heart).toBeVisible();
    if (state.offline) {
      await expect(page.getByTestId('favorite-error')).toBeVisible();
      await expect(heart).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByTestId('favorite-undo')).toHaveCount(0);
      state.offline = false;
      await page.getByTestId('favorite-error').getByRole('button', { name: 'Reintentar', exact: true }).click();
    }
    await expect(page.getByText('Aún no tienes favoritos', { exact: true })).toBeVisible();
    expect(state.ids).toEqual([]);
    await page.getByTestId('favorite-undo').click();
    await expect(heart).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('favorite-undo')).toHaveCount(0);
    expect(state.ids).toEqual([uuid(1)]);
    expect(state.changes).toHaveLength(kind === 'fallo' ? 3 : 2);
    await checkPage(page);
  });
test('Visitante en la app · guardar, deshacer y volver desde el acceso', async ({ page }) => {
  await page.goto('/favorites');
  await expect(page.getByText('Guarda lo que te gusta', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Explorar', exact: true }).click();
  const first = page.getByTestId('explore-list').getByTestId('card-favorite-audifonos-anc-over-ear');
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await page.waitForLoadState('networkidle');
  await page.goto('/favorites');
  const heart = page.getByTestId('favorites-list').getByTestId('card-favorite-audifonos-anc-over-ear');
  await expect(page.getByTestId('favorites-count')).toContainText('1 producto');
  await heart.click();
  await page.getByTestId('favorite-undo').click();
  await expect(heart).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page).toHaveURL(/sign-in/);
  expect(new URL(page.url()).searchParams.get('returnTo')).toBe('/favorites');
});

for (const kind of cartCases)
  test('Carrito app · ' + kind, async ({ page }) => {
    await signIn(page);
    const state = await quantityDemo(page, 'mobile', kind);
    await page.goto('/cart');
    const id = (name: string) => page.getByTestId(name);
    const row = id('cart-line-' + variantId);
    const next = id('cart-continue');
    const total = id('cart-subtotal');
    const amount = id('cart-item-total-' + variantId);
    await expect(row).toBeVisible();
    await page.waitForLoadState('networkidle');
    await checkPage(page);
    if (kind === 'dos entregas') {
      await expect(id('cart-deliveries')).toContainText('2 entregas');
      await expect(total).toContainText('10.030,91');
      await expect(id('cart-bs')).toContainText('100.309,10');
      const t = await total.boundingBox(),
        c = await next.boundingBox();
      expect(t!.x + t!.width <= c!.x || t!.y + t!.height <= c!.y).toBe(true);
      await row.getByRole('link').click();
      await expect(page).toHaveURL(base + '/product/' + uuid(1) + '?variant=' + variantId);
      return;
    }
    if (kind === 'sin plan') {
      await expect(next).toBeDisabled();
      await expect(page.getByText(/No hay planes de pago disponibles/)).toBeVisible();
      state.plans = 1;
      await page.getByRole('button', { name: 'Actualizar carrito' }).click();
      await expect(next).toBeEnabled();
    }
    if (kind === 'dos planes') {
      await expect(id('cart-single-plan')).toHaveCount(0);
      await id('cart-plan-three_parts').click();
      await expect(page).toHaveURL(/plan=three_parts/);
      await expect(next).toBeEnabled();
      expect(state.requests).toEqual([]);
      return;
    }
    await expect(id('cart-single-plan')).toContainText('Pago completo');
    await expect(id('cart-plan-full')).toHaveCount(0);
    const add = row.getByRole('button', { name: 'Aumentar cantidad' });
    if (kind === 'agotado') {
      await expect(add).toBeDisabled();
      await expect(next).toBeDisabled();
    } else {
      await expect(next).toBeEnabled();
      await expect(id('cart-bs')).toContainText('299,00');
      await add.click();
      await expect(row.getByTestId('cart-change-pending')).toBeVisible();
      await expect(next).toBeDisabled();
      await expect(total).toContainText('29,90');
      await expect(amount).toContainText('29,90');
      if (kind === 'sin guardar') {
        await expect(id('cart-change-error')).toBeVisible();
        await expect(total).toContainText('29,90');
        await expect(add).toBeEnabled();
        state.offline = false;
        await add.click();
      }
      if (kind === 'límite') {
        await expect(id('cart-change-limit')).toContainText('1 unidad.');
        await expect(total).toContainText('29,90');
        await expect(add).toBeDisabled();
        await expect(next).toBeEnabled();
        await checkPage(page);
        expect(state.requests).toEqual([2]);
        return;
      }
      await expect(total).toContainText('59,79');
      await expect(amount).toContainText('59,79');
      await expect(id('cart-unit-' + variantId)).toContainText('29,90');
      await expect(id('cart-deliveries')).toContainText('2 unidades');
      await expect(next).toBeEnabled();
      await checkPage(page);
    }
    const remove = id('cart-remove-' + variantId);
    await remove.click();
    await page.getByRole('button', { name: 'Conservar producto', exact: true }).click();
    await expect(row).toBeVisible();
    expect(state.requests).not.toContain(0);
    await remove.click();
    await id('cart-remove-sheet-confirm').click();
    await expect(id('cart-empty')).toBeVisible();
    expect(state.requests).toEqual(kind === 'agotado' ? [0] : kind === 'sin guardar' ? [2, 2, 0] : [2, 0]);
    await checkPage(page);
    await id('cart-favorites').click();
    await expect(page).toHaveURL(/favorites/);
  });
test('Carrito app · visita sin cuenta y cantidad local', async ({ page }) => {
  await page.goto('/cart');
  await page.getByTestId('cart-empty-login').click();
  await expect(page).toHaveURL(/sign-in/);
  expect(new URL(page.url()).searchParams.get('returnTo')).toBe('/cart');
  await page.goto('/product/' + uuid(1));
  await page.getByTestId('product-cta').click();
  await expect(page).toHaveURL(/\/cart/);
  const row = page.getByTestId('cart-line-' + variantId);
  await row.getByRole('button', { name: 'Aumentar cantidad' }).click();
  await expect(page.getByTestId('cart-deliveries')).toContainText('2 unidades');
  await expect(page.getByTestId('cart-subtotal')).toContainText('59,80');
  await expect(page.getByTestId('cart-continue')).toHaveText('Iniciar sesión para continuar');
  await checkPage(page);
  await page.getByTestId('cart-continue').click();
  await expect(page).toHaveURL(/sign-in/);
  expect(new URL(page.url()).searchParams.get('returnTo')).toBe('/cart');
});

test('Nombres de acciones y detalle de compra con lector de pantalla', async ({ page }) => {
  await signIn(page);
  const tab = page.getByTestId('buyer-tab-cart');
  await expect(tab).toHaveAccessibleName('Carrito, 1 unidad');
  await page.goto('/addresses');
  const address = page.getByTestId('addr-row-' + uuid(770));
  await expect(address).toHaveAccessibleName(/Casa de prueba Principal.*Valencia.*Cliente de prueba.*Editar dirección/);
  await page.getByTestId('address-add').click();
  await expect(page.getByTestId('addr-region')).toHaveAccessibleName('Elige el estado');
  const toggle = page.getByRole('switch', { name: 'Usar como dirección principal' });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await page.goto('/orders');
  const order = page.getByTestId('order-PR-1024');
  await expect(order).toHaveAccessibleName(/PR-1024.*33,90.*USD.*Audífonos.*1 unidad.*Recibido.*Pendiente de pago/);
  await order.click();
  await expect(page.getByRole('link', { name: /Ver Audífonos.*Nuevo.*Verde.*1 × .*29,90/ })).toBeVisible();
  await checkPage(page);
});

test('Carrito app · repetir la misma opción respeta el máximo y conserva el subtotal', async ({ page }) => {
  const path = '/product/' + uuid(1);
  await page.goto(path);
  await page.getByTestId('product-cta').click();
  await expect(page).toHaveURL(/\/cart/);
  const row = page.getByTestId('cart-line-' + variantId);
  const plus = row.getByRole('button', { name: 'Aumentar cantidad' });
  await plus.click();
  await expect(page.getByTestId('cart-deliveries')).toContainText('2 unidades');
  await plus.click();
  await expect(page.getByTestId('cart-subtotal')).toContainText('89,70');
  await page.goto(path);
  await page.getByTestId('product-cta').click();
  await expect(page.getByText(/Ya tienes 3 unidades en el carrito/)).toBeVisible();
  await expect(page).toHaveURL(new RegExp(path));
  await checkPage(page);
  await page.goto('/cart');
  await expect(page.getByTestId('cart-subtotal')).toContainText('89,70');
  await expect(page.getByTestId('cart-deliveries')).toContainText('3 unidades');
});

for (const scenario of transfers)
  test('Visitante a cuenta · ' + scenario, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 620 });
    await verifyTransfer(page, 'app', scenario, signIn, checkPage);
  });

for (const scenario of interruptions)
  test('Cambio interrumpido · ' + scenario, async ({ page }) => {
    await page.setViewportSize({ width: scenario === 'sin guardar' ? 390 : 320, height: 650 });
    await verifyInterruption(page, 'app', scenario, signIn, checkPage);
  });

for (const section of ['/cart', '/explore', '/favorites', '/'])
  test('Opciones en carga · ' + section, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 790 });
    if (section === '/favorites') {
      await savedItems(page, [1, 2, 3, 4], 'mobile');
      await signIn(page);
    }
    let release!: () => void;
    const wait = new Promise<void>((r) => {
      release = r;
    });
    const endpoint = api + '/rest/v1/rpc/catalog_metadata';
    await page.route(endpoint, async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      await wait;
      return route.continue();
    });
    try {
      await page.goto(section);
      const item = page.locator('[data-testid^="product-pending-"]').first();
      await expect(item).toBeVisible();
      await expect(item).toContainText('Cargando opciones');
      await expect(item).not.toContainText(/No disponible|Agotado|Por encargo|Quedan|USD/);
      await expect(item.getByRole('link')).toBeEnabled();
      const id = (await item.getAttribute('data-testid'))!.slice('product-pending-'.length);
      if (section === '/cart') {
        await expect(page.getByTestId('cart-empty-picks')).not.toContainText('No disponible');
        await item.getByTestId('card-favorite-' + id).click();
        await expect(item.getByTestId('card-favorite-' + id)).toHaveAttribute('aria-pressed', 'true');
      }
      release();
      const card = page.getByTestId('product-surface-' + id).first();
      await expect(card).toBeVisible();
      await expect(card).toContainText('USD');
      if (section === '/cart') {
        await expect(page.getByTestId('cart-empty-picks')).toContainText('Por encargo');
        await expect(card.getByTestId('card-favorite-' + id)).toHaveAttribute('aria-pressed', 'true');
      }
      await checkPage(page);
    } finally {
      release();
    }
  });

test('Opciones en carga · el fallo de conexión permite volver a pedir la opción sin mostrarla agotada', async ({
  page,
}) => {
  let cut = true;
  await page.route(api + '/rest/v1/rpc/catalog_metadata', (r) =>
    cut && r.request().method() === 'POST' ? r.abort() : r.continue(),
  );
  await page.goto('/cart');
  const title = 'audifonos-in-ear-estuche';
  const pending = page.getByTestId('product-pending-' + title);
  const retry = pending.getByRole('button', { name: /Reintentar opciones/ });
  await expect(retry).toBeVisible({ timeout: 16000 });
  await expect(pending).not.toContainText(/No disponible|Agotado|USD/);
  cut = false;
  await retry.click();
  const good = page.getByTestId('product-surface-' + title);
  await expect(good).toContainText('Por encargo');
  await expect(good).toContainText('USD');
  await checkPage(page);
});

test.describe('Controles de opiniones', () => {
  const product = '/product/' + uuid(1);
  const option = (page: Page, source: 'review' | 'reply' = 'review') =>
    page.getByTestId('options-' + source + '-' + uuid(3790));
  const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
  async function open(page: Page) {
    const fixture = await opinionFixture(page);
    await signIn(page);
    await page.goto(product);
    await expect(option(page)).toBeVisible();
    await expect(page.getByTestId('options-review-' + fixture.mine.id)).toHaveCount(0);
    await expect(page.getByRole('img', { name: '4,5 de 5 estrellas' })).toBeVisible();
    return fixture;
  }
  test('invitado regresa a la variante sin efectuar ninguna acción', async ({ page }) => {
    const { calls } = await opinionFixture(page);
    const address = product + '?variant=' + variantId;
    await page.goto(address);
    await option(page).click();
    await expect(page.getByTestId('review-access')).toBeVisible();
    await expect(button(page, 'Denunciar opinión')).toHaveCount(0);
    await page.getByTestId('review-access').click();
    await expect(page.getByTestId('sign-in-email')).toBeVisible();
    expect(new URL(page.url()).searchParams.get('returnTo')).toBe(address);
    await page.getByTestId('sign-in-email').fill('buyer@example.com');
    await page.getByTestId('sign-in-password').fill('LocalFixture-26');
    await page.getByTestId('sign-in-submit').click();
    await expect(page.getByTestId('product-title').filter({ visible: true })).toBeVisible();
    await expect(page.getByTestId('review-options')).toHaveCount(0);
    expect(calls).toHaveLength(0);
    await checkPage(page);
  });
  test('denuncia sin acuse mantiene el contenido y la clave al reabrir', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const { state, calls, other } = await open(page);
    await option(page).click();
    await button(page, 'Denunciar opinión').click();
    await expect(page.getByTestId('send-report')).toBeDisabled();
    await page.getByTestId('review-reason').click();
    await expect(page.getByTestId('review-reason-other')).toBeInViewport({ ratio: 0.95 });
    await page.getByTestId('review-reason-spam').click();
    await page.getByTestId('review-reason').click();
    await expect(page.getByTestId('review-reason-spam')).toHaveAccessibleName(/seleccionado/);
    await expect(page.getByRole('dialog', { name: 'Motivo de la denuncia' })).toBeVisible();
    await page.getByTestId('review-reason-spam').focus();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Denunciar opinión' })).toBeVisible();
    await page.getByTestId('review-detail').fill('Contenido repetido');
    state.miss = true;
    await page.getByTestId('send-report').click();
    await expect(button(page, 'Reintentar envío')).toBeVisible();
    await expect(page.getByText(/No pudimos confirmar el envío/)).toBeInViewport();
    await checkPage(page);
    await button(page, 'Cancelar').click();
    await page.getByTestId('review-options-close').click();
    await expect(page.getByTestId('review-options')).toHaveCount(0);
    await option(page).click();
    await button(page, 'Denunciar opinión').click();
    await expect(page.getByTestId('review-summary')).toContainText('Contenido repetido');
    await expect(page.getByTestId('review-summary')).toContainText('Spam o publicidad');
    await expect(page.getByTestId('review-detail')).toHaveCount(0);
    await button(page, 'Reintentar envío').click();
    await expect(page.getByText('Denuncia recibida')).toBeVisible();
    await button(page, 'Listo').click();
    expect(calls).toHaveLength(2);
    expect(calls[0]).toMatchObject({
      method: 'ugc_report',
      payload: { p_review_id: other.id, p_target: 'review', p_reason: 'spam', p_detail: 'Contenido repetido' },
    });
    expect(calls[1]).toEqual(calls[0]);
  });
  test('el bloqueo de respuestas se confirma, se cancela y puede retirarse', async ({ page }) => {
    const { calls, blocks, other } = await open(page);
    await option(page, 'reply').click();
    await button(page, 'Bloquear respuestas').click();
    await button(page, 'Cancelar').click();
    expect(calls).toHaveLength(0);
    await button(page, 'Bloquear respuestas').click();
    await button(page, 'Bloquear respuestas').click();
    await expect(page.getByText('Bloqueo aplicado')).toBeVisible();
    await expect(option(page, 'reply')).toHaveCount(0);
    await expect(option(page)).toHaveCount(1);
    expect(calls[0]).toMatchObject({
      method: 'ugc_block',
      payload: { p_review_id: other.id, p_target: 'store_author' },
    });
    await button(page, 'Gestionar bloqueos').click();
    await page.getByTestId('manage-review-blocks').click();
    const key = uuid(3261);
    await page.getByTestId('review-unblock-' + key).click();
    await button(page, 'Cancelar').click();
    expect(calls).toHaveLength(1);
    await page.getByTestId('review-unblock-' + key).click();
    await button(page, 'Retirar bloqueo').click();
    await expect(page.getByText('No tienes bloqueos de opiniones.')).toBeVisible();
    expect(calls[1]).toMatchObject({ method: 'ugc_unblock', payload: { p_block_id: key } });
    expect(blocks.size).toBe(0);
    await checkPage(page);
    await button(page, 'Listo').click();
    await page.goto(product);
    await expect(option(page, 'reply')).toBeVisible();
  });
  test('un bloqueo de autor sin confirmación permite comprobarlo sin repetirlo', async ({ page }) => {
    const { state, calls, blocks } = await open(page);
    state.lost = true;
    await option(page).click();
    await button(page, 'Bloquear autor').click();
    await button(page, 'Bloquear autor').click();
    await expect(page.getByRole('heading', { name: 'Revisa tus bloqueos', exact: true })).toBeVisible();
    await expect(option(page)).toHaveCount(0);
    await button(page, 'Gestionar bloqueos').click();
    await page.getByTestId('manage-review-blocks').click();
    await expect(page.getByTestId('review-unblock-' + uuid(3260))).toBeVisible();
    expect(blocks.size).toBe(1);
    expect(calls).toHaveLength(1);
    await checkPage(page);
  });
  test('una tienda mantiene una sola ventana y permite volver a sus opiniones', async ({ page }) => {
    const { calls, reviewList } = await opinionFixture(page);
    await page.route(api + '/rest/v1/rpc/store_profile', async (r) => {
      if (r.request().method() !== 'POST') return r.fallback();
      const origin = await r.fetch();
      const store = await origin.json();
      await r.fulfill({
        response: origin,
        json: {
          ...store,
          rating_avg: 4.5,
          rating_count: 2,
          reviews: reviewList().map((x) => ({ ...x, product_title: 'Audífonos', reply_body: null })),
        },
      });
    });
    await signIn(page);
    await page.goto('/store/tienda-de-prueba');
    await page.getByTestId('store-reviews').click();
    await expect(page.getByTestId('store-review-list')).toBeVisible();
    await option(page).click();
    await expect(page.getByTestId('store-review-list')).toHaveCount(0);
    await button(page, 'Denunciar autor').click();
    await button(page, 'Cancelar').click();
    await button(page, 'Volver a las opiniones').click();
    await expect(page.getByTestId('review-options')).toHaveCount(0);
    await expect(option(page)).toBeVisible();
    await checkPage(page);
    await button(page, 'Ver productos').click();
    expect(calls).toHaveLength(0);
  });
  test('sin conexión ni permiso no se habilita el envío', async ({ page, context }) => {
    const { state, calls } = await open(page);
    state.fail = true;
    await option(page).click();
    await expect(page.getByText(/No pudimos consultar tus opciones/)).toBeVisible();
    state.fail = false;
    state.enabled = false;
    await button(page, 'Volver a intentar').click();
    await expect(page.getByText(/Los controles de opiniones no están disponibles/)).toBeVisible();
    state.enabled = true;
    await button(page, 'Volver a intentar').click();
    await button(page, 'Denunciar autor').click();
    await page.getByTestId('review-reason').click();
    await page.getByTestId('review-reason-other').click();
    await context.setOffline(true);
    await expect(page.getByText(/Vuelve a conectarte para continuar/)).toBeVisible();
    await expect(page.getByTestId('send-report')).toHaveCount(0);
    await context.setOffline(false);
    await expect(page.getByTestId('send-report')).toBeEnabled();
    expect(calls).toHaveLength(0);
  });
  for (const [name, kind] of [
    ['Denunciar respuesta', 'reply'],
    ['Denunciar tienda', 'store_author'],
  ] as const) {
    test(name + ' conserva el destinatario al pulsar dos veces', async ({ page }) => {
      const { state, calls, other } = await open(page);
      await option(page, 'reply').click();
      await button(page, name).click();
      await page.getByTestId('review-reason').click();
      await page.getByTestId('review-reason-fraud').click();
      state.slow = 350;
      await page.getByTestId('send-report').evaluate((el: HTMLElement) => {
        el.click();
        el.click();
      });
      await expect(page.getByText('Denuncia recibida')).toBeVisible();
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({
        method: 'ugc_report',
        payload: { p_review_id: other.id, p_target: kind, p_reason: 'fraud' },
      });
      await checkPage(page);
    });
  }
});

for (const form of ['sign-in', 'sign-up', 'forgot']) {
  test('acceso sin conexión · espera una nueva acción en ' + form, async ({ page, context }) => {
    const local = await accessFixture(page);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/' + (form === 'forgot' ? 'forgot-password' : form));
    if (form === 'sign-up') await page.getByTestId('sign-up-name').fill('Cliente de prueba');
    const email = page.getByTestId(form + '-email');
    await email.fill(local.email);
    if (form !== 'forgot') await page.getByTestId(form + '-password').fill('LocalFixture-26');
    const action = page.getByTestId(form + '-submit');
    try {
      await context.setOffline(true);
      await action.click();
      await expect(page.getByText(/Cuando vuelva internet, pulsa/)).toBeVisible();
      await expect(page.getByTestId('offline-notice')).toBeVisible();
      await expect(action).toBeInViewport({ ratio: 1 });
      await checkPage(page);
      expect(local.calls).toEqual([]);
    } finally {
      await context.setOffline(false);
    }
    await expect(page.getByText(/Ya tienes conexión. Pulsa/)).toBeVisible();
    await expect(action).toBeInViewport({ ratio: 1 });
    await expect(email).toHaveValue(local.email);
    expect(local.calls).toEqual([]);
    await action.click();
    await expect(page.getByTestId('code-input')).toBeVisible();
    if (form === 'sign-in') expect(status.get(page)!.splice(0)).toEqual(['400 /auth/v1/token']);
    expect(local.calls).toEqual(
      form === 'sign-in' ? ['token', 'resend'] : form === 'sign-up' ? ['signup'] : ['recover'],
    );
    expect(decodeURIComponent(page.url())).not.toContain(local.email);
  });
}

test('acceso sin conexión · rechaza un código ambiguo y conserva los datos hasta volver a pulsar', async ({
  page,
  context,
}) => {
  const local = await accessFixture(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/forgot-password');
  await page.getByTestId('forgot-email').fill(local.email);
  await page.getByTestId('forgot-submit').click();
  const code = page.getByTestId('code-input');
  for (const pasted of ['876543210', '87654321 o 12345678', '8765a4321']) {
    await code.fill(pasted);
    await expect(page.getByText('Pega solo los 6 a 8 dígitos del código.')).toBeVisible();
    await expect(code).toHaveValue('');
    await expect(page.getByTestId('code-submit')).toHaveAttribute('aria-disabled', 'true');
    expect(local.calls).toEqual(['recover']);
  }
  try {
    await context.setOffline(true);
    await code.fill('8765-4321');
    await expect(page.getByText('Cuando vuelva internet, pulsa «Continuar».')).toBeVisible();
    await expect(code).toHaveValue('87654321');
    await checkPage(page);
  } finally {
    await context.setOffline(false);
  }
  await expect(page.getByText('Ya tienes conexión. Pulsa «Continuar».')).toBeVisible();
  expect(local.calls).toEqual(['recover']);
  await page.getByTestId('code-submit').click();
  await page.getByTestId('reset-password').fill('Cambio-local-26');
  await page.getByTestId('reset-password-repeat').fill('Cambio-local-26');
  const save = page.getByTestId('reset-submit');
  try {
    await context.setOffline(true);
    await save.click();
    await expect(page.getByText('Cuando vuelva internet, pulsa «Guardar contraseña».')).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
  await expect(page.getByText('Ya tienes conexión. Pulsa «Guardar contraseña».')).toBeVisible();
  expect(local.calls).toEqual(['recover', 'verify']);
  await save.click();
  await expect(page.getByTestId('reset-done')).toBeVisible();
  expect(local.calls).toEqual(['recover', 'verify', 'user']);
});

test('acceso sin conexión · reenviar un código requiere confirmación manual al reconectar', async ({
  page,
  context,
}) => {
  const local = await accessFixture(page);
  await page.clock.install();
  await page.goto('/forgot-password');
  await page.getByTestId('forgot-email').fill(local.email);
  await page.getByTestId('forgot-submit').click();
  await expect(page.getByTestId('code-resend-wait')).toBeVisible();
  const code = page.getByTestId('code-input');
  await code.fill('123-456');
  await expect(code).toHaveValue('123456');
  await page.clock.fastForward(61_000);
  const resend = page.getByTestId('code-resend');
  try {
    await context.setOffline(true);
    await resend.click();
    await expect(page.getByText(/Cuando vuelva internet, pulsa/)).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
  await expect(page.getByText('Ya tienes conexión. Pulsa «Reenviar código».')).toBeVisible();
  await expect(code).toHaveValue('123456');
  expect(local.calls).toEqual(['recover']);
  await resend.click();
  await expect(code).toHaveValue('');
  await expect(page.getByTestId('code-resend-wait')).toBeVisible();
  expect(local.calls).toEqual(['recover', 'recover']);
});

for (const closed of [true, false]) {
  test(
    'salida de la app · ' + (closed ? 'cierre confirmado' : 'avisa sobre el cierre solo local'),
    async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await signIn(page);
      await page.goto('/account');
      let attempts = 0;
      await page.route(api + '/auth/v1/logout**', async (route) => {
        if (route.request().method() !== 'POST') return route.fallback();
        attempts++;
        await new Promise((r) => setTimeout(r, 250));
        return route.fulfill({
          status: closed ? 200 : 400,
          headers: { 'access-control-allow-origin': '*' },
          json: closed ? {} : { message: 'local test' },
        });
      });
      const leave = page.getByTestId('account-sign-out');
      await leave.click();
      await expect(leave).toHaveCount(0);
      await expect(page.getByText('Entra para comprar y seguir tus pedidos')).toBeInViewport();
      await expect(page.getByText('buyer@example.com')).toHaveCount(0);
      if (!closed) {
        await expect(page.getByTestId('account-exit-local')).toBeInViewport();
        await expect(page.getByText('No pudimos confirmar el cierre en otros dispositivos.')).toBeVisible();
        expect(status.get(page)!.splice(0)).toEqual(['400 /auth/v1/logout']);
      } else await expect(page.getByTestId('account-exit-local')).toHaveCount(0);
      expect(attempts).toBe(1);
      await checkPage(page);
      await page.reload();
      await expect(page.getByText('Entra para comprar y seguir tus pedidos')).toBeVisible();
      await expect(page.getByTestId('account-exit-local')).toHaveCount(0);
    },
  );
}
