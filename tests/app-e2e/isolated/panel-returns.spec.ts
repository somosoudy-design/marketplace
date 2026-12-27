import { expect, test } from '@playwright/test';
import { localPanelOnly, fits } from './panel-local';
localPanelOnly();

for (const [target, label, value] of [
  ['/admin/pedidos?estado=activos', 'Estado', 'activos'],
  ['/admin/pedidos?pago=refund_due', 'Pago', 'refund_due'],
  ['/vendedor/pedidos?etapa=prepare', 'Etapa de entrega', 'prepare'],
  ['/vendedor/pedidos?etapa=transit', 'Etapa de entrega', 'transit'],
  ['/vendedor/productos?estado=in_review', 'Estado del producto', 'in_review'],
  ['/vendedor/reclamos?estado=pendientes', 'Estado del reclamo', 'pendientes'],
  ['/vendedor/reclamos?tab=closed&estado=resolved', 'Estado del reclamo', 'resolved'],
  ['/admin/reclamos?estado=rejected&tab=closed', 'Estado del reclamo', 'rejected'],
] as const) {
  test('Volver a la tarea · ' + target, async ({ page }) => {
    const admin = target.startsWith('/admin/');
    await page.setViewportSize({ width: admin ? 1280 : 320, height: 710 });
    await page.goto(target + '&email=no-compartir&busqueda=pedido-local');
    await expect(page.getByLabel('Correo', { exact: true })).toBeVisible();
    const login = new URL(page.url());
    expect(login.pathname).toBe('/login');
    expect(login.searchParams.get('returnTo')).toBe(target);
    await page.getByLabel('Correo', { exact: true }).fill((admin ? 'admin' : 'seller') + '@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('LocalFixture-26');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    const select = page.getByRole('combobox', { name: label, exact: true });
    await expect(select).toHaveValue(value);
    const url = new URL(page.url());
    expect(url.pathname + url.search).toBe(target);
    await fits(page);
    if (target.includes('tab=closed')) {
      await page.reload();
      await expect(select).toHaveValue(value);
      await page.getByText('Abiertos', { exact: true }).first().click();
      await expect(select).toHaveValue('');
      await expect(page).not.toHaveURL(/tab=|estado=/);
    }
  });
}
