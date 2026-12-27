const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export function validPanelId(value: string | null): value is string {
  return !!value && uuid.test(value);
}

export const validStoreId = validPanelId;

// A return URL can be stored in browser history. Only known tabs and queue labels
// travel through login, never the text typed into a search or a customer field.
const moderation = ['pending', 'in_review', 'published', 'rejected', 'suspended'];
const queues: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  '/admin': { tab: ['settings'] },
  '/admin/configuracion': { tab: ['payments', 'plans', 'commissions', 'settings'] },
  '/admin/cuotas': { tab: ['overdue', 'upcoming', 'paid'] },
  '/admin/envios': { tab: ['batches', 'unassigned', 'active'] },
  '/admin/pagos': { tab: ['pending', 'confirmed', 'rejected'] },
  '/admin/pedidos': { estado: ['activos'], pago: ['refund_due'] },
  '/admin/productos': { tab: [...moderation, 'revision'] },
  '/admin/tiendas': { tab: ['all', 'pending', 'active', 'suspended'] },
  '/admin/tarifas': { tab: ['rates', 'methods', 'carriers', 'zones', 'pickup', 'lead'] },
  '/admin/usuarios': { tab: ['users', 'deletions'] },
  '/vendedor/pedidos': { tab: ['open', 'done'], etapa: ['prepare', 'transit'] },
  '/vendedor/productos': { tab: ['products', 'stock'], estado: moderation },
  '/admin/reclamos': { tab: ['open', 'closed'] },
  '/vendedor/reclamos': { tab: ['open', 'closed'] },
};

function returnFilter(path: string, args: URLSearchParams, name: string, value: string) {
  if (args.getAll(name).length !== 1) return false;
  const tab = args.getAll('tab').length === 1 ? args.get('tab') : null;
  if (name === 'estado' && (path === '/admin/reclamos' || path === '/vendedor/reclamos')) {
    if (tab === 'closed') return value === 'resolved' || value === 'rejected';
    return (
      ['open', 'seller_responded', 'escalated'].includes(value) ||
      (path === '/vendedor/reclamos' && value === 'pendientes')
    );
  }
  if (path === '/vendedor/pedidos' && name === 'etapa' && tab === 'done') return false;
  if (path === '/vendedor/productos' && name === 'estado' && tab === 'stock') return false;
  const filters = queues[path];
  return !!filters && Object.hasOwn(filters, name) && filters[name]!.includes(value);
}

// Only local panel pages and their known query fields survive authentication.
export function safePanelReturn(raw: string | null): string | null {
  if (!raw || !/^\/(admin|vendedor)(?:\/[a-z0-9-]+)*\/?(?:\?|$)/.test(raw) || raw.includes('\\') || raw.includes('#'))
    return null;
  const url = new URL(raw, 'https://panel.mayami.app');
  if (url.origin !== 'https://panel.mayami.app') return null;
  const result = new URLSearchParams();
  if (
    url.searchParams.has('id') &&
    (url.searchParams.getAll('id').length !== 1 || !validStoreId(url.searchParams.get('id')))
  ) {
    return '/sin-acceso';
  }
  const path = url.pathname.replace(/\/$/, '');
  const editor = path === '/admin/productos/editar';
  if (
    editor &&
    url.searchParams.has('store') &&
    (url.searchParams.getAll('store').length !== 1 || !validStoreId(url.searchParams.get('store')))
  )
    return '/sin-acceso';
  for (const [name, value] of url.searchParams) {
    if (name === 'id' && validStoreId(value)) result.set(name, value);
    else if (editor && name === 'store' && validStoreId(value)) result.set(name, value);
    else if (returnFilter(path, url.searchParams, name, value)) result.set(name, value);
  }
  return url.pathname + (result.size ? '?' + result : '');
}

export function panelLoginPath(location: { pathname: string; search: string }): string {
  const target = safePanelReturn(location.pathname + location.search);
  return target ? '/login?returnTo=' + encodeURIComponent(target) : '/login';
}

export function selectedStore<T extends { id: string }>(
  stores: T[],
  requested: string | null,
  preferred: string | null,
): T | null {
  if (requested !== null)
    return validStoreId(requested) ? (stores.find((store) => store.id === requested) ?? null) : null;
  return stores.find((store) => store.id === preferred) ?? stores[0] ?? null;
}

/** Only after the session and roles have loaded. A failed access lookup is retried on the index. */
export function panelHome(isAdmin: boolean, isSeller: boolean) {
  return isAdmin ? '/admin' : isSeller ? '/vendedor' : '/sin-acceso';
}
