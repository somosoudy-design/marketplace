import { test, expect, type Page, type Locator } from '@playwright/test';
import { fits, origin, localPanelOnly, start } from './panel-local';
import { panelAccounts, localId } from './panel-accounts';
localPanelOnly();
const accounts = origin + '/admin/usuarios';
const closures = accounts + '?tab=deletions';
const modal = (page: Page) => page.getByRole('dialog');
const openFirst = (page: Page) => page.getByRole('button', { name: /Revisar solicitud de Inés/ }).click();
const double = async (button: Locator) => {
  await expect(button).toBeEnabled();
  await button.evaluate((node) => {
    (node as HTMLButtonElement).click();
    (node as HTMLButtonElement).click();
  });
};
for (const width of [320, 768, 1280])
  test('Cuentas y búsquedas que incluyen usuarios anteriores a las últimas 200 · ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 710 });
    const state = await panelAccounts(page);
    await start(page, accounts);
    const root = page.locator('main');
    await expect(root).toContainText('200 cuentas recientes');
    await expect(root.getByRole('listitem').filter({ hasText: /cuenta2[0-7]@example.com/ })).toHaveCount(8);
    await expect(root).toContainText('Diseño e Iluminación');
    await expect(root).toContainText('Bloqueada');
    await fits(page);
    await page.getByRole('button', { name: /Siguiente/ }).click();
    await expect(root).toContainText('Página 2');
    await expect(root).toContainText('cuenta28@example.com');
    const input = page.getByRole('searchbox', { name: 'Buscar usuarios' });
    await input.fill('cuenta214@example.com');
    await expect(root).toContainText('cuenta214@example.com');
    await expect(root).not.toContainText('cuenta28@example.com');
    await expect(root).not.toContainText('Página 2');
    await expect(page).toHaveURL(accounts);
    await input.fill('sincoincidencias');
    await expect(root).toContainText('No encontramos esa cuenta');
    await page.getByRole('button', { name: 'Ver cuentas recientes' }).click();
    await expect(input).toHaveValue('');
    await input.fill(localId(1));
    await expect(root).toContainText('Tu cuenta');
    await expect(root.getByRole('button', { name: /Dar acceso|Retirar acceso/ })).toHaveCount(0);
    await input.fill(localId(2));
    await expect(root).toContainText('cuenta2@example.com');
    await expect(root.getByRole('button', { name: /Dar acceso|Retirar acceso/ })).toHaveCount(0);
    await fits(page);
    expect(state.writes).toEqual([]);
  });
test('Cuentas · un administrador corriente puede consultar, sin ofrecer acciones de superadministración', async ({
  page,
}) => {
  const s = await panelAccounts(page, false);
  await start(page, accounts);
  await expect(page.locator('main')).toContainText('Solo un superadministrador');
  await expect(page.locator('main')).toContainText('cuenta4@example.com');
  await expect(page.getByRole('button', { name: /Dar acceso|Retirar acceso/ })).toHaveCount(0);
  expect(s.writes).toEqual([]);
});
for (const mode of ['asignar', 'retirar', 'cambio externo', 'error de lectura', 'respuesta perdida', 'denegado']) {
  test('Acceso de plataforma · ' + mode, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const s = await panelAccounts(page);
    await start(page, accounts);
    const grant = mode !== 'retirar';
    const open = page.getByRole('button', {
      name: grant ? /Dar acceso de admin a Inés/ : /Retirar acceso de admin a Ana/,
    });
    await open.click();
    const dlg = modal(page);
    const user = grant ? s.users[0]! : s.users[1]!;
    await expect(dlg).toContainText(user.id);
    await expect(dlg).toContainText(user.email);
    await fits(page);
    await dlg.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dlg).toHaveCount(0);
    expect(s.writes).toEqual([]);
    await open.click();
    if (mode === 'cambio externo') user.roles = ['admin'];
    s.failRoles = mode === 'denegado';
    s.lostResponse = mode === 'respuesta perdida';
    s.failCheck = mode === 'error de lectura';
    await double(dlg.getByRole('button', { name: grant ? 'Dar acceso' : 'Retirar acceso', exact: true }));
    if (['asignar', 'retirar'].includes(mode)) {
      await expect(dlg).toHaveCount(0);
      await expect(
        page.getByRole('button', { name: grant ? /Retirar acceso de admin a Inés/ : /Dar acceso de admin a Ana/ }),
      ).toBeVisible();
    } else {
      await expect(dlg).toContainText(
        mode === 'cambio externo'
          ? 'permisos cambiaron'
          : mode === 'error de lectura'
            ? 'No se envió'
            : 'No pudimos comprobar el resultado',
      );
      await expect(dlg.getByRole('button', { name: grant ? 'Dar acceso' : 'Retirar acceso', exact: true })).toHaveCount(
        0,
      );
      await fits(page);
    }
    expect(s.checks).toContain(user.id);
    expect(s.writes).toEqual(
      ['cambio externo', 'error de lectura'].includes(mode)
        ? []
        : [{ method: 'set_user_role', body: { p_user_id: user.id, p_role: 'admin', p_grant: grant } }],
    );
  });
}
for (const width of [320, 1280])
  test(
    'Páginas de solicitudes, cancelar, revisar la identidad y evitar copiar una nota a otro usuario · ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 685 });
      const s = await panelAccounts(page);
      s.requests[26]!.status = 'rejected';
      await start(page, closures);
      const root = page.locator('main');
      await expect(root).toContainText('Ya no uso esta cuenta de prueba 3.');
      await fits(page);
      await page.getByRole('button', { name: /Siguiente/ }).click();
      await expect(root).toContainText('Ya no uso esta cuenta de prueba 29.');
      await root.getByRole('button', { name: /Ver solicitud/ }).click();
      await expect(modal(page)).toContainText('cuenta29@example.com');
      await expect(modal(page).getByRole('button', { name: /Procesar cierre|Rechazar/ })).toHaveCount(0);
      await page.keyboard.press('Escape');
      await page.getByLabel('Filtrar solicitudes').selectOption('active');
      await openFirst(page);
      const dlg = modal(page);
      await expect(dlg).toContainText(s.users[0]!.email);
      await dlg.getByRole('button', { name: 'Rechazar' }).click();
      await dlg.getByRole('textbox').fill('Nota solo de la primera persona');
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: /Revisar solicitud de Ana/ }).click();
      await expect(dlg).toContainText('cuenta4@example.com');
      await dlg.getByRole('button', { name: 'Procesar cierre' }).click();
      await expect(dlg.getByRole('textbox')).toHaveValue('');
      await fits(page);
      await dlg.getByRole('button', { name: 'Volver' }).click();
      await dlg.getByRole('button', { name: 'Rechazar' }).click();
      await expect(dlg.getByRole('textbox')).toHaveValue('');
      expect(s.writes).toEqual([]);
    },
  );

for (const mode of [
  'rechazar',
  'sin soporte',
  'cambió',
  'bloqueo',
  'en proceso',
  'completado',
  'perdida',
  'inesperado',
  'recuperar',
]) {
  test('Cierre de cuenta sin exponer acciones ni confirmar un resultado incierto · ' + mode, async ({ page }) => {
    const s = await panelAccounts(page);
    const r = s.requests[0]!;
    if (mode === 'sin soporte') s.enabled = false;
    if (mode === 'recuperar') r.cleanup_state = 'failed';
    await start(page, closures);
    await openFirst(page);
    const dlg = modal(page);
    await expect(dlg).toContainText(s.users[0]!.email);
    const reject = dlg.getByRole('button', { name: 'Rechazar' });
    const close = dlg.getByRole('button', { name: /Procesar cierre|Reintentar cierre/ });
    if (mode === 'sin soporte') {
      await expect(close).toBeDisabled();
      await expect(reject).toBeEnabled();
      expect(s.writes).toEqual([]);
      return;
    }
    if (mode === 'rechazar') {
      await reject.click();
      const confirm = dlg.getByRole('button', { name: 'Confirmar rechazo' });
      await expect(confirm).toBeDisabled();
      await dlg.getByRole('textbox').fill('  Motivo de prueba  ');
      await double(confirm);
      await expect(dlg).toHaveCount(0);
      await expect(page.locator('main')).toContainText('Rechazada');
      expect(s.writes).toEqual([
        {
          method: 'process_account_deletion',
          body: { p_request_id: r.id, p_approve: false, p_notes: 'Motivo de prueba' },
        },
      ]);
      return;
    }
    if (mode === 'recuperar') await expect(reject).toHaveCount(0);
    await close.click();
    await expect(dlg).toContainText('No se puede deshacer');
    await expect(dlg).toContainText('Ya no uso esta cuenta de prueba 3.');
    if (mode === 'cambió') r.status = 'rejected';
    if (mode === 'bloqueo') s.enabled = false;
    if (mode === 'inesperado') s.reply = 'ok';
    if (mode === 'perdida') s.lostResponse = true;
    if (mode === 'en proceso') s.reply = 'processing';
    await double(dlg.getByRole('button', { name: 'Confirmar cierre' }));
    const stopped = ['cambió', 'bloqueo'].includes(mode);
    if (stopped || mode === 'perdida' || mode === 'inesperado') {
      await expect(dlg).toContainText(stopped ? 'No se envió la decisión' : 'No pudimos comprobar el resultado');
      await expect(dlg.getByRole('button', { name: 'Confirmar cierre' })).toHaveCount(0);
      await expect(page.getByText(/Cierre verificado/)).toHaveCount(0);
    } else {
      await expect(dlg).toHaveCount(0);
      await expect(
        page.getByText(mode === 'en proceso' ? /El cierre sigue en proceso/ : /Cierre verificado/).first(),
      ).toBeVisible();
    }
    expect(s.writes).toEqual(stopped ? [] : [{ method: 'account-close', body: { requestId: r.id, notes: null } }]);
  });
}
