import { test, expect, type Page, type Locator } from '@playwright/test';
import { fits, localPanelOnly, start, origin } from './panel-local';
import { directory } from './panel-directory';
import { localId } from './panel-accounts';
localPanelOnly();
const path = origin + '/admin/tiendas';
const dlg = (p: Page) => p.getByRole('dialog');
const button = (p: Page, name: string) => dlg(p).getByRole('button', { name, exact: true });
async function double(b: Locator) {
  await expect(b).toBeEnabled();
  await b.evaluate((node) => {
    (node as HTMLButtonElement).click();
    (node as HTMLButtonElement).click();
  });
}
const team = (p: Page) => p.getByRole('button', { name: /Equipo de Iluminación Valencia/ }).click();
const create = (p: Page) => p.getByRole('button', { name: 'Nueva tienda' }).click();
const setOwner = async (p: Page, email = 'cuenta4@example.com') => {
  await dlg(p).getByLabel('Nombre de la tienda').fill('Café y Sonido');
  await dlg(p)
    .getByLabel(/Correo del dueño/)
    .fill(email);
  await button(p, 'Revisar tienda').click();
};
for (const width of [320, 768, 1280])
  test(
    'Directorio en ' + width + ' · tienda antigua, equipo, estados y comisión con búsqueda sin acentos',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      const s = await directory(page, 1024);
      await start(page, path);
      const root = page.locator('main');
      await expect(root).toContainText('1024 tiendas');
      await expect(root).toContainText('7,5 %');
      await expect(root).toContainText('8 % general');
      await expect(root).toContainText('Tienda propia');
      await expect(root).toContainText('Equipo (2)');
      expect(s.readOffsets).toContain(1000);
      await fits(page);
      await root.getByRole('button', { name: /Siguiente/ }).click();
      await expect(root).toContainText('Página 2');
      const input = page.getByLabel('Buscar tienda');
      await input.fill('merida');
      await expect(root).toContainText('Tienda de los Andes Mérida');
      await expect(root).not.toContainText('Página 2');
      await page.getByLabel('Filtrar tiendas por estado').selectOption('active');
      await expect(root).toContainText('Sin coincidencias');
      await root.getByRole('button', { name: 'Ver todas las tiendas' }).click();
      await expect(input).toHaveValue('');
      await input.fill('https://mayami.app/tienda/prueba-1024?desde=prueba');
      await expect(root).toContainText('Tienda de los Andes Mérida');
      await expect(page).toHaveURL(path);
      await fits(page);
      expect(s.writes).toEqual([]);
    },
  );

test('Una consulta fallida de comisiones no muestra una tasa general engañosa', async ({ page }) => {
  const s = await directory(page, 4);
  s.missingRate = true;
  await start(page, path);
  const row = page.getByRole('listitem').filter({ hasText: 'Iluminación Valencia' }).last();
  await expect(page.getByText(/No pudimos consultar las comisiones/)).toBeVisible({ timeout: 12000 });
  await expect(row).toContainText('Sin datos');
  s.missingRate = false;
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(row).toContainText('7,5 %');
  expect(s.writes).toHaveLength(0);
});
for (const event of ['estable', 'cambió'])
  test('Estado de tienda · ' + event, async ({ page }) => {
    const s = await directory(page);
    await start(page, path);
    const select = page.getByLabel('Estado de Iluminación Valencia');
    await select.selectOption('suspended');
    const before = { ...s.stores[0]! };
    if (event === 'cambió') s.stores[0]!.updated_at = '2026-12-12T15:04:05Z';
    await double(button(page, 'Suspender tienda'));
    if (event === 'cambió') {
      await expect(dlg(page)).toContainText('No pudimos confirmar');
      await expect(button(page, 'Suspender tienda')).toBeDisabled();
      expect(s.stores[0]!.status).toBe('active');
    } else {
      await expect(dlg(page)).toHaveCount(0);
      await expect(select).toHaveValue('suspended');
    }
    expect(s.writes).toHaveLength(1);
    expect(s.writes[0]?.data).toEqual({ status: 'suspended' });
    expect(s.writes[0]?.url.searchParams.get('updated_at')).toBe('eq.' + before.updated_at);
  });
test('Alta · validación de datos y dirección reservada antes de revisar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 625 });
  const s = await directory(page);
  await start(page, path);
  await create(page);
  const d = dlg(page);
  const name = d.getByLabel('Nombre de la tienda');
  await name.fill('X');
  await button(page, 'Revisar tienda').click();
  await expect(name).toBeFocused();
  await expect(d).toContainText('2 a 60');
  await name.fill('MAYAMI');
  await d.getByLabel('Correo del dueño (opcional)').fill('correo');
  await button(page, 'Revisar tienda').click();
  await expect(d).toContainText('reservada');
  await expect(d).toContainText('Revisa el correo del dueño');
  const slug = d.getByLabel('Dirección web', { exact: true });
  await slug.fill('prueba-1');
  await d.getByLabel(/Correo del dueño/).fill('');
  await button(page, 'Revisar tienda').click();
  await expect(d).toContainText('ya corresponde a otra tienda');
  await button(page, 'Volver al formulario').click();
  await slug.fill('mi-nueva');
  await setOwner(page, 'inexistente@example.com');
  await expect(d).toContainText('No encontramos una cuenta');
  await button(page, 'Volver al formulario').click();
  await expect(name).toHaveValue('Café y Sonido');
  await expect(slug).toHaveValue('mi-nueva');
  await fits(page);
  expect(s.writes).toHaveLength(0);
});

for (const event of [
  'con dueño',
  'sin dueño',
  'respuesta perdida',
  'asignación fallida',
  'asignación incierta',
  'otro dueño',
  'alta rechazada',
  'correo reasignado',
  'dirección en uso',
] as const)
  test('Nueva tienda · ' + event, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 632 });
    const s = await directory(page);
    await start(page, path);
    await create(page);
    const d = dlg(page);
    await setOwner(page, event === 'sin dueño' ? '' : 'cuenta4@example.com');
    await expect(d).toContainText('mayami.app/tienda/cafe-y-sonido');
    if (event !== 'sin dueño') await expect(d).toContainText('Ana Torres');
    else await expect(d).toContainText('Sin dueño asignado');
    await fits(page);
    expect(s.writes).toHaveLength(0);
    s.loseCreate = event === 'respuesta perdida';
    s.blocked = event === 'asignación fallida';
    s.loseInvite = event === 'asignación incierta';
    s.badReply = event === 'otro dueño';
    s.denyCreate = event === 'alta rechazada';
    if (event === 'correo reasignado') s.world.users[1]!.email = 'otro@example.com';
    if (event === 'dirección en uso') s.stores[0]!.slug = 'cafe-y-sonido';
    await double(button(page, 'Crear tienda'));
    if (event === 'correo reasignado' || event === 'dirección en uso') {
      await expect(d).toContainText('No se creó otra tienda');
      expect(s.writes).toHaveLength(0);
      return;
    }
    if (event === 'alta rechazada') {
      await expect(d).toContainText('No pudimos comprobar el resultado');
      expect(s.writes.map((w) => w.operation)).toEqual(['create']);
      await expect(button(page, 'Crear tienda')).toHaveCount(0);
      return;
    }
    await expect(d).toContainText('Tienda creada');
    await expect(d).toContainText('pendiente de aprobación');
    const id = s.writes[0]!.data.id;
    expect(id).toMatch(/^[\da-f-]{36}$/);
    expect(s.writes[0]!.data).toMatchObject({
      slug: 'cafe-y-sonido',
      name: 'Café y Sonido',
      kind: 'seller',
      status: 'pending',
    });
    expect(s.stores.filter((row) => row.slug === 'cafe-y-sonido')).toHaveLength(1);
    expect(s.writes.map((w) => w.operation)).toEqual(event === 'sin dueño' ? ['create'] : ['create', 'assign']);
    if (event !== 'sin dueño')
      expect(s.writes[1]!.data).toEqual({ p_email: 'cuenta4@example.com', p_role: 'owner', p_store_id: id });
    if (['asignación fallida', 'asignación incierta', 'otro dueño'].includes(event)) {
      await expect(d).toContainText('Revisa el acceso del dueño');
      await expect(button(page, 'Crear tienda')).toHaveCount(0);
      await button(page, 'Revisar equipo').click();
      await expect(d.getByLabel('Correo de la cuenta')).toHaveValue('cuenta4@example.com');
      await expect(d.getByLabel('Rol en esta tienda')).toHaveValue('owner');
      await button(page, 'Revisar acceso').click();
      if (event === 'asignación fallida') {
        s.blocked = false;
        await button(page, 'Agregar al equipo').click();
        await expect(d).toHaveCount(0);
        expect(s.writes.map((w) => w.operation)).toEqual(['create', 'assign', 'assign']);
      } else {
        await expect(d).toContainText('Ya tiene este acceso');
        await expect(button(page, 'Agregar al equipo')).toHaveCount(0);
        expect(s.writes).toHaveLength(2);
      }
    } else {
      if (event !== 'sin dueño') await expect(d).toContainText('Dueño confirmado');
      await button(page, 'Ver tienda').click();
      await expect(page.getByLabel('Buscar tienda')).toHaveValue('cafe-y-sonido');
      await expect(page.getByLabel('Estado de Café y Sonido')).toHaveValue('pending');
    }
    await fits(page);
  });

for (const event of [
  'agregar',
  'misma persona',
  'nuevo rol',
  'ya cambió',
  'sin dueño',
  'quitar',
  'conflicto al quitar',
  'quitar rechazado',
  'incertidumbre',
  'vacío',
] as const)
  test('Equipo de tienda · ' + event, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 630 });
    const s = await directory(page);
    await start(page, path);
    await team(page);
    const d = dlg(page);
    await expect(d).toContainText('Ana Torres');
    await expect(d).toContainText('Inés del Valle');
    await fits(page);
    const removing = ['quitar', 'conflicto al quitar', 'quitar rechazado', 'sin dueño'].includes(event);
    if (removing) {
      const owner = event === 'sin dueño';
      await d.getByRole('button', { name: owner ? /Quitar a Inés/ : /Quitar a Ana/ }).click();
      await expect(d).toContainText(owner ? s.world.users[0]!.email : 'cuenta4@example.com');
      if (owner) await expect(d).toContainText('sin dueño');
      await fits(page);
      expect(s.writes).toHaveLength(0);
      await button(page, 'Volver').click();
      await expect(d).toContainText('Personas con acceso');
      expect(s.writes).toHaveLength(0);
      if (owner) return;
      await d.getByRole('button', { name: /Quitar a Ana/ }).click();
      await expect(d).toContainText('cuenta4@example.com');
      if (event === 'conflicto al quitar') s.members[1]!.role = 'owner';
      s.denyRemove = event === 'quitar rechazado';
      await double(button(page, 'Quitar acceso'));
      if (event === 'conflicto al quitar') {
        await expect(d).toContainText('No se envió la operación');
        expect(s.writes).toHaveLength(0);
        return;
      }
      if (event === 'quitar rechazado') {
        await expect(d).toContainText('No pudimos comprobar el resultado');
        await expect(button(page, 'Quitar acceso')).toHaveCount(0);
      } else {
        await expect(d).toHaveCount(0);
        await expect(page.getByRole('button', { name: /Equipo de Iluminación/ })).toContainText('Equipo (1)');
      }
      expect(s.writes.map((w) => w.operation)).toEqual(['remove']);
      const q = s.writes[0]!.url.searchParams;
      expect(q.get('store_id')).toBe('eq.' + s.stores[0]!.id);
      expect(q.get('user_id')).toBe('eq.' + localId(4));
      expect(q.get('role')).toBe('eq.staff');
      return;
    }
    const input = d.getByLabel('Correo de la cuenta');
    await input.fill('no-valido@');
    await expect(button(page, 'Revisar acceso')).toBeDisabled();
    const change = event === 'nuevo rol' || event === 'ya cambió';
    await input.fill(
      event === 'vacío'
        ? 'noexiste@example.com'
        : change || event === 'misma persona'
          ? 'cuenta4@example.com'
          : 'cuenta7@example.com',
    );
    if (change) await d.getByLabel('Rol en esta tienda').selectOption('owner');
    await button(page, 'Revisar acceso').click();
    expect(s.writes).toHaveLength(0);
    if (event === 'vacío' || event === 'misma persona') {
      await expect(d).toContainText(event === 'vacío' ? 'No encontramos una cuenta' : 'Ya tiene este acceso');
      await expect(button(page, 'Agregar al equipo')).toHaveCount(0);
      await expect(button(page, 'Cambiar rol')).toHaveCount(0);
      expect(s.writes).toEqual([]);
      return;
    }
    if (change) {
      await expect(d).toContainText('De Equipo a Dueño');
      if (event === 'ya cambió') s.members[1]!.role = 'owner';
    }
    s.loseInvite = event === 'incertidumbre';
    await double(button(page, change ? 'Cambiar rol' : 'Agregar al equipo'));
    if (event === 'ya cambió') {
      await expect(d).toContainText('No se envió la operación');
      expect(s.writes).toHaveLength(0);
      return;
    }
    if (s.loseInvite) {
      await expect(d).toContainText('No pudimos comprobar el resultado');
      await expect(button(page, 'Agregar al equipo')).toHaveCount(0);
    } else {
      await expect(d).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Equipo de Iluminación/ })).toContainText(
        change ? 'Equipo (2)' : 'Equipo (3)',
      );
    }
    expect(s.writes.map((w) => w.operation)).toEqual(['assign']);
    expect(s.writes[0]!.data).toEqual({
      p_store_id: s.stores[0]!.id,
      p_email: change ? 'cuenta4@example.com' : 'cuenta7@example.com',
      p_role: change ? 'owner' : 'staff',
    });
  });

for (const width of [320, 1280])
  test('Selector de tienda · más de mil, dos nombres iguales y regresar al catálogo a ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    const state = await directory(page, 1024);
    state.stores[1]!.name = state.stores[0]!.name;
    const requests: string[] = [];
    page.on('request', (req) => {
      const u = new URL(req.url());
      if (u.pathname.endsWith('/products') && req.method() === 'GET')
        requests.push(u.searchParams.get('store_id') ?? '');
    });
    await start(page, origin + '/admin/productos');
    const button = page.locator('main').getByRole('button', { name: /Tienda · Todas las tiendas/ });
    await button.click();
    const d = dlg(page);
    await expect(d).toContainText('1024 tiendas');
    const search = d.getByRole('searchbox', { name: 'Buscar una tienda' });
    await d.getByRole('button', { name: 'Ver más tiendas' }).click();
    await expect(d.getByText('Tienda 47', { exact: true })).toBeVisible();
    await search.fill('merida');
    const target = d.getByRole('button', { name: /Andes Mérida/ });
    await expect(target).toBeInViewport();
    await search.fill('no aparece');
    await d.getByRole('button', { name: 'Borrar búsqueda' }).click();
    await search.fill('iluminacion');
    await expect(d.getByRole('button', { name: /Iluminación Valencia/ })).toHaveCount(2);
    await fits(page);
    await d.getByRole('button', { name: /prueba-2/ }).click();
    await expect.poll(() => requests.includes('eq.' + state.stores[1]!.id)).toBe(true);
    const selected = page.locator('main').getByRole('button', { name: /Tienda · Iluminación/ });
    await expect(selected).toContainText('prueba-2');
    await selected.click();
    await search.fill('https://mayami.app/tienda/prueba-1024');
    await target.click();
    await expect.poll(() => requests.includes('eq.' + state.stores[1023]!.id)).toBe(true);
    const last = page.locator('main').getByRole('button', { name: /Tienda · Tienda de los Andes/ });
    await last.click();
    await d.getByRole('button', { name: 'Quitar selección' }).click();
    await expect(button).toBeVisible();
    await fits(page);
    expect(state.writes).toEqual([]);
  });
test('Selector de tienda · inventario no pierde la edición al cancelar el cambio de tienda', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 676 });
  const state = await directory(page);
  await start(page, origin + '/admin/inventario');
  const input = page.getByRole('spinbutton', { name: /Inventario de/ });
  await input.fill('9');
  const d = dlg(page);
  const choose = async () => {
    await page.getByRole('button', { name: /Tienda · Todas las tiendas/ }).click();
    await d.getByRole('button', { name: /Iluminación Valencia/ }).click();
    await expect(d).toContainText('¿Salir sin guardar?');
  };
  await choose();
  await button(page, 'Seguir editando').click();
  await expect(input).toHaveValue('9');
  await choose();
  await button(page, 'Salir sin guardar').click();
  await expect(d).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Tienda · Iluminación/ })).toBeVisible();
  expect(state.writes).toEqual([]);
});
