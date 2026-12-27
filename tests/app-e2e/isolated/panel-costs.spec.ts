import { test, expect, type Page } from '@playwright/test';
import { localPanelOnly, start, fits, id } from './panel-local';
localPanelOnly();
const endpoint = 'http://127.0.0.1:54831/rest/v1/rpc/seller_product_editor_reviewed';
const other = 'Edición especial · gris y violeta con estuche';
async function openCosts(page: Page, role: 'seller' | 'admin', validFor = 3600000) {
  const writes: string[] = [];
  page.on('request', (r) => {
    const path = new URL(r.url()).pathname;
    if (
      path.startsWith('/rest/v1/') &&
      !['HEAD', 'GET', 'OPTIONS'].includes(r.method()) &&
      /save|update|set_product|insert|delete/.test(path)
    )
      writes.push(path);
  });
  await page.route(endpoint, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.continue();
    const res = await route.fetch();
    const json = await res.json();
    json.pricing = {
      ...json.pricing,
      rule: { markup_pct: 30, per_kg_usd: 5, fixed_usd: 2, round_to: 0.99 },
      costs: { source: 'amazon', auto_price: false },
      snapshot: {
        taken_at: new Date(Date.now() - 60000),
        valid_until: new Date(Date.now() + validFor),
        bcv_rate: 100,
        usdt_ves_rate: 101.5,
        usd_usdt_rate: 1,
        gap_pct: 1.5,
      },
      variants: ['Verde', other].map((t, i) => ({
        variant_id: i ? id.slice(0, -1) + '2' : id,
        title: t,
        price_usd: i ? 79.9 : 29.9,
        cost_usd: i ? 48.5 : 40,
        breakdown: null,
      })),
    };
    await route.fulfill({ response: res, json });
  });
  await start(
    page,
    role === 'admin' ? '/admin/productos/editar?id=' + id + '&store=' + id : '/vendedor/productos/editar?id=' + id,
    role,
  );
  await expect(page.getByTestId('product-costs')).toBeVisible();
  return writes;
}
for (const width of [320, 1280])
  test('Costos por variante y revisión sin guardar con ' + width + ' px', async ({ page }) => {
    await page.setViewportSize({ width, height: 805 });
    const writes = await openCosts(page, width === 320 ? 'seller' : 'admin');
    const block = page.getByTestId('product-costs');
    const field = block.getByTestId('costs-variant-Verde');
    const price = block.getByTestId('costs-price-Verde');
    const review = block.getByTestId('costs-save');
    const nextPrice = block.getByTestId('costs-price-' + other);
    await expect(field).toHaveAccessibleName('Costo de compra (USD) de Verde');
    await expect(block.getByTestId('costs-variant-' + other)).toHaveValue('48,5');
    await expect(price).toHaveText(/62,99\s*USD/);
    await expect(block).toContainText('29,90');
    await expect(block).toContainText('47,00');
    await expect(block).toContainText('61,10');
    await expect(block).toContainText('62,06');
    await expect(block).toContainText('se mantiene manual');
    await field.fill('8,234');
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription(/dos decimales/);
    await expect(price).toHaveCount(0);
    await expect(nextPrice).toBeVisible();
    await expect(review).toBeDisabled();
    await field.fill('1000000,01');
    await expect(field).toHaveAccessibleDescription(/máximo/);
    await field.fill('1000000');
    await expect(price).toBeVisible();
    await fits(page);
    await field.fill('');
    await expect(block).toContainText('Escribe el costo');
    await expect(nextPrice).toBeVisible();
    await field.fill('40,00');
    await expect(price).toHaveText(/62,99/);
    await block.getByTestId('costs-auto').getByRole('switch').click();
    await expect(block).toContainText('se actualiza el precio');
    await block.getByTestId('costs-freight').fill('-2');
    await expect(nextPrice).toHaveCount(0);
    await expect(review).toBeDisabled();
    await block.getByTestId('costs-freight').fill('5,00');
    await expect(price).toHaveText(/62,99/);
    await block.getByText('Cómo se calcula el precio', { exact: true }).click();
    await expect(block.getByText(/El costo total incluye/)).toBeVisible();
    await review.click();
    await expect(review).toHaveText('Costos revisados');
    await expect(page.getByRole('button', { name: 'Guardar cambios', exact: true }).first()).toBeVisible();
    await fits(page);
    expect(writes).toEqual([]);
  });
test('Al vencer la tasa con el editor abierto retira la sugerencia y conserva el costo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 810 });
  await page.clock.install({ time: new Date() });
  const writes = await openCosts(page, 'seller', 30000);
  const price = page.getByTestId('costs-price-Verde');
  const field = page.getByTestId('costs-variant-Verde');
  await expect(price).toHaveText(/62,99/);
  await field.fill('40,50');
  await expect(price).toBeVisible();
  await page.clock.fastForward(60_000);
  await expect(price).toHaveCount(0);
  await expect(page.getByTestId('costs-price-' + other)).toHaveCount(0);
  await expect(field).toHaveValue('40,50');
  await expect(page.getByTestId('product-costs')).toContainText('47,50');
  await expect(page.getByText(/Falta una brecha vigente/)).toBeVisible();
  await fits(page);
  expect(writes).toEqual([]);
});

test('La barra deja visible el campo activo al rotar y al avanzar con el teclado', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 320, height: 672 });
  await openCosts(page, 'seller');
  const field = page.getByTestId('costs-variant-Verde');
  await field.fill('9,001');
  const visibleFocus = () =>
    page.evaluate(() => {
      const el = document.activeElement!.getBoundingClientRect();
      return (
        el.top > document.querySelector('.product-tools')!.getBoundingClientRect().bottom && el.bottom <= innerHeight
      );
    });
  await expect(field).toBeFocused();
  await expect.poll(visibleFocus).toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(visibleFocus).toBe(true);
  // Mac WebKit may restrict Tab to text fields. Option+Tab includes all controls.
  const allControls = process.platform === 'darwin' && browserName === 'webkit' ? 'Alt+' : '';
  await page.keyboard.press(allControls + 'Shift+Tab');
  await expect(page.getByTestId('costs-auto').getByRole('switch')).toBeFocused();
  await expect.poll(visibleFocus).toBe(true);
  const rows = await page
    .locator('.cost-parameters input')
    .evaluateAll((inputs) => inputs.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(rows).toHaveLength(3);
  expect(new Set(rows).size).toBe(1);
  const beside = await page
    .locator('.cost-line')
    .evaluateAll((cards) => cards.map((c) => c.getBoundingClientRect().top));
  expect(beside).toHaveLength(2);
  expect(beside[0]).toBe(beside[1]);
  await page.keyboard.press(allControls + 'Tab');
  await expect(field).toBeFocused();
  await expect.poll(visibleFocus).toBe(true);
  // The wide layout must keep disabled-fieldset semantics during submission.
  await field.evaluate((e) => {
    e.closest('fieldset')!.disabled = true;
  });
  await expect(field).toBeDisabled();
  await expect(page.getByTestId('costs-save')).toBeDisabled();
  await field.evaluate((e) => {
    e.closest('fieldset')!.disabled = false;
  });
});
