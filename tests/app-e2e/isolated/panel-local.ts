import { test, expect, type Page } from '@playwright/test';
import { intactLabels } from './control-labels';

export const origin = 'http://127.0.0.1:3126';
export const id = '10000000-0000-4000-8000-000000000001';
export function localPanelOnly() {
  test.beforeEach(async ({ context }) => {
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url());
      return [origin, 'http://127.0.0.1:54831'].includes(url.origin) ? route.continue() : route.abort();
    });
  });
}
export async function start(page: Page, url: string, who = 'both') {
  await page.goto(url);
  await expect(page.getByRole('heading', { name: 'Accede a tu panel' })).toBeVisible();
  await page.getByLabel('Correo', { exact: true }).fill(who + '@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('LocalFixture-26');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/);
}
export async function fits(page: Page) {
  await intactLabels(page);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(1);
}
