import { expect, type Page } from '@playwright/test';
import { id, origin } from './panel-local';
const server = 'http://127.0.0.1:54831';
export const localId = (i: number) => '10000000-0000-4000-8000-' + String(i).padStart(12, '0');
export const account = (i: number) => ({
  id: localId(i),
  email: i === 3 ? 'direccion.muy.larga.de.pruebas.de.operaciones@example.com' : 'cuenta' + i + '@example.com',
  full_name:
    i === 3
      ? 'Inés del Valle Moreno López'
      : i === 4
        ? 'Ana Torres'
        : i === 5
          ? 'Luis Vargas'
          : i === 6
            ? null
            : 'Cuenta ' + i,
  phone: null,
  created_at: '2026-10-19T14:00:00Z',
  last_sign_in_at: i === 3 ? null : '2026-12-20T14:00:00Z',
  blocked: i === 5,
  roles: i < 3 ? ['superadmin'] : i === 4 ? ['admin'] : [],
  stores:
    i === 3
      ? [
          { id, name: 'La Casa del Sonido', role: 'staff' },
          { id: localId(10), name: 'Diseño e Iluminación', role: 'owner' },
        ]
      : [],
  deletion_status: null,
});
export function closure(i: number) {
  return {
    id: localId(900 + i),
    user_id: localId(i),
    reason: 'Ya no uso esta cuenta de prueba ' + i + '.',
    status: 'requested',
    requested_at: '2026-12-03T15:18:16Z',
    processed_at: null,
    notes: null,
    cleanup_state: null as string | null,
  };
}
export async function panelAccounts(page: Page, superadmin = true) {
  const state = {
    users: Array.from({ length: 212 }, (_, i) => account(3 + i)).concat([account(1), account(2)]),
    requests: Array.from({ length: 27 }, (_, i) => closure(i + 3)),
    enabled: true,
    failRead: false,
    failRoles: false,
    failCheck: false,
    lostResponse: false,
    slow: 0,
    reply: 'completed',
    checks: [] as string[],
    writes: [] as { method: string; body: Record<string, unknown> }[],
  };
  const headers = {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'POST, GET, OPTIONS',
    'access-control-allow-headers': '*',
    'access-control-expose-headers': 'Content-Range',
  };
  await page.route(server + '/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      name = url.pathname.split('/').at(-1)!;
    if (
      ![
        'admin_users',
        'account_closure_capabilities',
        'account_deletion_requests',
        'user_roles',
        'set_user_role',
        'process_account_deletion',
        'account-close',
        'profiles',
      ].includes(name)
    )
      return route.fallback();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const body = req.method() === 'POST' ? req.postDataJSON() : {};
    const reply = (json: unknown, status = 200) => route.fulfill({ json, status, headers });
    const single = req.headers().accept?.includes('vnd.pgrst.object');
    if (name === 'user_roles') return superadmin ? reply([{ role: 'superadmin', user_id: id }]) : route.fallback();
    if (name === 'profiles') {
      if (!url.searchParams.get('id')?.includes('in.')) return route.fallback();
      return reply(
        state.users
          .map(({ id, full_name }) => ({ id, full_name }))
          .filter((u) => url.searchParams.get('id')?.includes(u.id)),
      );
    }
    if (name === 'admin_users') {
      const term = (body.p_query ?? '').toLowerCase();
      state.checks.push(term);
      if (state.failRead || (state.failCheck && term.length === 36)) return reply({ message: 'unavailable' }, 503);
      let hits = state.users
        .filter((u) => u.id === term || [u.email, u.full_name ?? ''].some((part) => part.toLowerCase().includes(term)))
        .slice(0, body.p_limit);
      if (state.slow) await new Promise((resolve) => setTimeout(resolve, state.slow));
      return reply(hits);
    }
    if (name === 'account_closure_capabilities') return reply(state.enabled);
    if (name === 'account_deletion_requests') {
      const offset = Number(url.searchParams.get('offset') || '0'),
        limit = Number(url.searchParams.get('limit') || '1000');
      const list = state.requests
        .filter(
          (r) =>
            (!url.searchParams.get('id') || url.searchParams.get('id') === 'eq.' + r.id) &&
            (!url.searchParams.get('status') || url.searchParams.get('status')?.includes(r.status)),
        )
        .slice(offset, offset + limit);
      return reply(single ? (list[0] ?? null) : list);
    }
    expect(req.method()).toBe('POST');
    state.writes.push({ method: name, body });
    if (state.slow) await new Promise((resolve) => setTimeout(resolve, state.slow));
    if (name === 'set_user_role') {
      if (state.failRoles) return reply({ message: 'failed' }, 403);
      const u = state.users.find((u) => u.id === body.p_user_id)!;
      u.roles = body.p_grant ? ['admin'] : [];
    } else if (name === 'process_account_deletion') {
      state.requests.find((r) => r.id === body.p_request_id)!.status = 'rejected';
    }
    if (state.lostResponse) return route.abort();
    if (name === 'account-close') return reply({ requestId: body.requestId, state: state.reply });
    return route.fulfill({ status: 204, headers });
  });
  return state;
}
