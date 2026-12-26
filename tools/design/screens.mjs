// Screenshots of the main screens of the web build (pnpm test:ui serves it on 8089) at phone size, for design
// review. Usage: node tools/design/screens.mjs <out-dir> [light|dark]
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../../tests/app-e2e/package.json', import.meta.url));
const { chromium, devices } = require('@playwright/test');
const out = process.argv[2] ?? 'screens';
const scheme = process.argv[3] ?? 'light';
mkdirSync(out, { recursive: true });

const base = 'http://127.0.0.1:8089';
const isolated = process.env.MAYAMI_LOCAL_REVIEW === '1';
const executablePath = process.env.PW_CHROMIUM_PATH ?? (process.env.PLAYWRIGHT_BROWSERS_PATH ? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' : undefined);
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const page = await browser.newPage({ ...devices['Pixel 7'], locale: 'es-VE', colorScheme: scheme });

if (isolated) {
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return [base, 'http://127.0.0.1:54832'].includes(url.origin) ? route.continue() : route.abort();
  });
}

async function shot(name, url, { scroll = 0, wait = 1200, full = false } = {}) {
  if (url) await page.goto(base + url);
  await page.waitForTimeout(wait);
  if (scroll) {
    await page.mouse.move(200, 500);
    await page.mouse.wheel(0, scroll);
    await page.waitForTimeout(700);
  }
  if (isolated) {
    await page.evaluate(() => document.fonts.ready.then(() => true));
    if (await page.locator('body').innerText().then(text => /Unmatched Route|Something went wrong|NaN\b|Invalid Date/.test(text))) {
      throw new Error('Pantalla incompleta ' + name);
    }
  }
  await page.screenshot({ ...(isolated ? { scale: 'css' } : {}), path: `${out}/${name}.png`, fullPage: full });
}

await shot('01-home', '/', { wait: 2500 });
await shot('02-home-2', null, { scroll: 900 });
await shot('03-home-3', null, { scroll: 1200 });
await shot('04-explore', '/explore', { wait: 2000 });
await shot('05-product', '/p/ugreen-cable-usb-c-100w', { wait: 2000 });
await shot('06-product-2', null, { scroll: 800 });
await shot('07-store', isolated ? '/tienda/tienda-de-prueba' : '/tienda/kora', { wait: 2000 });
await shot('08-cart', '/cart', { wait: 1500 });
await shot('09-account', '/account', { wait: 1500 });
await shot('10-sign-in', '/sign-in', { wait: 1200 });
await shot('11-sign-up', '/sign-up', { wait: 1200 });

if (isolated) {
  await shot('21-ficha-compartida', '/p/i/oKAAAAAAQACAAAAAAAAAAQ?v=oKAAAAAAQACAAAAAAAABEQ');
  await page.getByTestId('product-share').click();
  await shot('22-compartir-opcion', null, {wait: 550});
  await shot('23-elegir-tienda', '/p/sonido-inalambrico');
  await shot('24-seleccion', '/catalog?collection=sonido');
  await shot('25-acceso-desde-compra', '/sign-in?returnTo=%2Fcheckout');
  await shot('26-recuperar', '/forgot-password');
  await shot('27-verificar', '/verify-email');
  await shot('28-codigo', '/auth-callback');
  await shot('29-clave', '/reset-password');
}
// signed in as the local seed's demo buyer (local stack only; these accounts never exist remotely)
await page.goto(base + '/sign-in');
await page.getByTestId('sign-in-email').fill(isolated ? 'buyer@example.com' : 'comprador@example.com');
await page.getByTestId('sign-in-password').fill(isolated ? 'LocalFixture-26' : 'Demo-1234');
await page.getByTestId('sign-in-submit').click();
await page.waitForURL((u) => !u.pathname.startsWith('/sign-in'));
if (!isolated) {
  await page.goto(base + '/p/ugreen-cable-usb-c-100w');
  await page.getByTestId('product-cta').click();
  await page.waitForTimeout(800);
}
await shot('12-cart-filled', '/cart', { wait: 2000 });
await shot('13-checkout', '/checkout', { wait: 2500 });
await shot('14-orders', '/orders', { wait: 2000 });
if (isolated) await page.locator('[data-testid^="order-"]').first().click();
else await page.locator('[data-testid^="order-"]').first().click().catch(() => undefined);
await shot('15-order', null, { wait: 2000 });
await shot('16-order-2', null, { scroll: 900 });
await shot('17-favorites', '/favorites', { wait: 2000 });
await shot('18-account-signed', '/account', { wait: 2000 });
await shot('19-notifications', '/notifications', { wait: 1500 });
await shot('20-addresses', '/addresses', { wait: 1500 });
if (isolated) {
  await shot('30-ajustes', '/settings');
  await shot('31-ajustes-mas', null, {scroll: 620});
  const vendor = await browser.newPage({ ...devices['Pixel 7'], locale:'es-VE', colorScheme:scheme });
  await vendor.route('**/*',route=>[base,'http://127.0.0.1:54832'].includes(new URL(route.request().url()).origin)?route.continue():route.abort());
  await vendor.goto(base+'/sign-in');
  await vendor.getByTestId('sign-in-email').fill('seller@example.com');
  await vendor.getByTestId('sign-in-password').fill('LocalFixture-26');
  await vendor.getByTestId('sign-in-submit').click();
  await vendor.waitForURL(u=>!u.pathname.startsWith('/sign-in'));
  await vendor.waitForLoadState('networkidle');
  for (const [path,goal,name] of [['/my-store','seller-product-count','32-mi-tienda'],['/my-store/products','seller-product-a0a00000-0000-4000-8000-000000000001','33-productos'],['/my-store/settings','store-name','34-perfil-tienda']]){
    await vendor.goto(base+path);
    await vendor.getByTestId(goal).first().waitFor({state:'visible'});
    await vendor.waitForLoadState('networkidle');
    await vendor.screenshot({scale:'css',path:out+'/'+name+'.png'});
  }
}
await browser.close();
console.log(`screens in ${out}`);
