import { expect, test } from '@playwright/test';
import { verifyAssetRecovery, ignorePhotoFailure } from './static-transition';
for (const type of ['js', 'css'] as const)
  test('Cambio de versión del panel · ' + type, async ({ page }) => verifyAssetRecovery(page, 'panel', type));

test('Cambio de versión del panel · acceso sin scripts y sin enviar cuentas', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    await page.route('**/*', (r) =>
      new URL(r.request().url()).origin === 'http://127.0.0.1:3126' ? r.continue() : r.abort(),
    );
    await page.goto('http://127.0.0.1:3126/login');
    await expect(page.locator('#panel-password')).toBeDisabled();
    await expect(page.locator('#panel-email')).toBeDisabled();
    await expect(page.getByText(/activa JavaScript/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeDisabled();
  } finally {
    await page.close();
  }
});
test('Cambio de versión del panel · imagen interrumpida', async ({ page }) => {
  await page.route('**/*', (r) =>
    ['http://127.0.0.1:3126', 'http://127.0.0.1:54831'].includes(new URL(r.request().url()).origin)
      ? r.continue()
      : r.abort(),
  );
  await page.goto('/login');
  await expect(page.locator('#panel-email')).toBeEnabled();
  await ignorePhotoFailure(page);
});
