import { describe, expect, it } from 'vitest';
import { panelHome, panelLoginPath, safePanelReturn, selectedStore } from '../src/lib/panel-navigation';

const a = '11111111-1111-4111-8111-111111111111';
const b = '22222222-2222-4222-8222-222222222222';

describe('panel navigation', () => {
  it('resolves a single landing route after role lookup, including dual profiles', () => {
    expect(panelHome(true, true)).toBe('/admin');
    expect(panelHome(true, false)).toBe('/admin');
    expect(panelHome(false, true)).toBe('/vendedor');
    expect(panelHome(false, false)).toBe('/sin-acceso');
  });
  it('restores the requested seller or platform profile after login', () => {
    for (const path of ['/vendedor/tienda', '/admin/tiendas/perfil']) {
      const search = '?id=' + b;
      const login = new URL(panelLoginPath({ pathname: path, search }), 'https://panel.mayami.app');
      expect(login.pathname).toBe('/login');
      expect(safePanelReturn(login.searchParams.get('returnTo'))).toBe(path + search);
    }
  });
  it('restores the product and store together only in the admin editor', () => {
    const pathname = '/admin/productos/editar';
    const search = '?id=' + a + '&store=' + b;
    const login = new URL(panelLoginPath({ pathname, search: search + '&email=private' }), 'https://panel.mayami.app');
    expect(safePanelReturn(login.searchParams.get('returnTo'))).toBe(pathname + search);
    expect(safePanelReturn(pathname + search + '&store=' + a)).toBe('/sin-acceso');
    expect(safePanelReturn(pathname + '?id=' + a + '&store=invalid')).toBe('/sin-acceso');
    expect(safePanelReturn('/vendedor/productos/editar' + search)).toBe('/vendedor/productos/editar?id=' + a);
  });
  it('only preserves recognized panel URLs and parameters', () => {
    for (const raw of ['//other.example', 'https://other.example', '/admin/../login', '/login', '/vendedor#session']) {
      expect(safePanelReturn(raw)).toBeNull();
    }
    expect(safePanelReturn('/admin?code=private&tab=settings')).toBe('/admin?tab=settings');
    expect(safePanelReturn('/vendedor/tienda?id=bad')).toBe('/sin-acceso');
  });
  it('an explicitly requested shop cannot fall back to a different membership', () => {
    const first = { id: a },
      second = { id: b };
    expect(selectedStore([first, second], b, a)).toBe(second);
    expect(selectedStore([first], b, a)).toBeNull();
    expect(selectedStore([first], '', a)).toBeNull();
    expect(selectedStore([first, second], null, b)).toBe(second);
  });
});

describe('restoring queues after signing in', () => {
  it.each([
    '/admin/pedidos?pago=refund_due&estado=activos',
    '/admin/productos?tab=in_review',
    '/admin/productos?tab=revision',
    '/admin/tiendas?tab=pending',
    '/admin/usuarios?tab=deletions',
    '/admin/envios?tab=unassigned',
    '/admin/tarifas?tab=zones',
    '/admin/reclamos?estado=seller_responded',
    '/admin/reclamos?estado=rejected&tab=closed',
    '/vendedor/reclamos?tab=closed&estado=resolved',
    '/vendedor/reclamos?estado=pendientes',
    '/vendedor/productos?estado=in_review',
    '/vendedor/pedidos?etapa=transit',
    '/vendedor/pedidos?etapa=prepare',
    '/vendedor/productos?tab=stock',
  ])('returns to the exact view at %s', (path) => {
    const source = new URL(path + '&q=buyer&telefono=123&name=Persona&email=private', 'https://panel.mayami.app');
    const login = new URL(panelLoginPath(source), source.origin);
    expect(login.pathname).toBe('/login');
    expect(login.searchParams.get('returnTo')).toBe(path);
    expect(safePanelReturn(login.searchParams.get('returnTo'))).toBe(path);
  });
  it.each([
    ['/admin/pedidos?estado=rejected&pago=pendiente', '/admin/pedidos'],
    ['/vendedor/pedidos?etapa=transit&etapa=prepare', '/vendedor/pedidos'],
    ['/vendedor/productos?estado=suspended&tab=stock', '/vendedor/productos?tab=stock'],
    ['/vendedor/pedidos?tab=done&etapa=prepare', '/vendedor/pedidos?tab=done'],
    ['/vendedor/reclamos?tab=closed&estado=pendientes', '/vendedor/reclamos?tab=closed'],
    ['/admin/reclamos?estado=pendientes', '/admin/reclamos'],
    ['/admin/configuracion?tab=settings&tab=unknown', '/admin/configuracion'],
    ['/admin/usuarios?tab=personal-data&code=U&text=secret', '/admin/usuarios'],
    ['/vendedor/reclamos?constructor=orders&__proto__=yes&estado=toString', '/vendedor/reclamos'],
    ['/vendedor/productos?etapa=transit&estado=activos&pago=refund_due', '/vendedor/productos'],
  ])('drops unknown, repeated, and incompatible fields from %s', (url, expected) => {
    expect(safePanelReturn(url)).toBe(expected);
  });
});
