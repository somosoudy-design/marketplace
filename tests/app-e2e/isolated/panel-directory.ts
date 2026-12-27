import { expect, type Page } from '@playwright/test';
import { origin } from './panel-local';
import { panelAccounts, localId } from './panel-accounts';

function storeRow(i: number) {
  return {
    id: localId(i + 1200),
    name:
      i === 1
        ? 'Iluminación Valencia'
        : i === 2
          ? 'Zapatería Central'
          : i === 3
            ? 'MAYAMI'
            : i === 1024
              ? 'Tienda de los Andes Mérida'
              : 'Tienda ' + i,
    slug: 'prueba-' + i,
    kind: i === 3 ? 'platform' : 'seller',
    status: i === 1 ? 'active' : i === 2 ? 'suspended' : 'pending',
    logo_path: null,
    tagline: null,
    contact_email: null,
    is_demo: false,
    created_at: '2026-11-03T17:15:10Z',
    updated_at: '2026-11-25T17:55:03Z',
    products: [{ count: i === 1 ? 30 : 0 }],
  };
}
export async function directory(page: Page, count = 32) {
  const world = await panelAccounts(page);
  const stores = Array.from({ length: count }, (_, i) => storeRow(i + 1));
  const members = [
    { store_id: stores[0]!.id, user_id: localId(3), role: 'owner' },
    { store_id: stores[0]!.id, user_id: localId(4), role: 'staff' },
  ];
  const s = {
    stores,
    members,
    world,
    blocked: false,
    loseCreate: false,
    loseInvite: false,
    badReply: false,
    denyCreate: false,
    denyRemove: false,
    slow: 0,
    missingRate: false,
    readOffsets: [] as number[],
    writes: [] as { operation: string; url: URL; data: Record<string, unknown> }[],
  };
  const headers = {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'POST, GET, PATCH, DELETE, OPTIONS',
    'access-control-allow-headers': '*',
    'access-control-expose-headers': 'Content-Range',
  };
  await page.route('http://127.0.0.1:54831/rest/v1/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      name = url.pathname.split('/').at(-1)!,
      q = url.searchParams,
      method = req.method();
    if (!['stores', 'store_members', 'add_store_member', 'commission_rules', 'app_settings'].includes(name))
      return route.fallback();
    if (method === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    const single = req.headers().accept?.includes('vnd.pgrst.object');
    const reply = (json: unknown, status = 200) => route.fulfill({ json, status, headers });
    const filter = (arr: any[]) => {
      const offset = Number(q.get('offset') || 0),
        limit = Number(q.get('limit') || 1000);
      return arr
        .filter((row) =>
          Array.from(q.entries()).every(([key, v]) =>
            v.startsWith('eq.')
              ? String(row[key]) === v.slice(3)
              : !v.startsWith('in.') || v.slice(4, -1).split(',').includes(row[key]),
          ),
        )
        .slice(offset, offset + limit);
    };
    const rows = (arr: any[]) => reply(single ? (arr[0] ?? null) : arr);
    const memberRows = (sid: string) => members.filter((m) => m.store_id === sid);
    const decorate = (store: ReturnType<typeof storeRow>) => {
      const team = memberRows(store.id);
      return {
        ...store,
        store_members: q.get('select')?.includes('store_members(count)') ? [{ count: team.length }] : team,
      };
    };
    if (method === 'GET') {
      if (name === 'commission_rules')
        return s.missingRate
          ? reply({ message: 'sin datos' }, 503)
          : reply([{ id: localId(50), store_id: stores[0]!.id, rate_pct: 7.5, category_id: null, active: true }]);
      if (name === 'app_settings' && q.get('key') === 'eq.commission.default_pct') return rows([{ value: 8 }]);
      if (name === 'stores') {
        s.readOffsets.push(Number(q.get('offset') || '0'));
        return rows(filter(stores).map(decorate));
      }
      if (name === 'store_members' && q.has('store_id')) return rows(filter(members));
      return route.fallback();
    }
    const data = req.postData() ? req.postDataJSON() : {};
    const op =
      name === 'stores' ? (method === 'POST' ? 'create' : 'status') : name === 'add_store_member' ? 'assign' : 'remove';
    s.writes.push({ operation: op, url, data });
    if (s.slow) await new Promise((r) => setTimeout(r, s.slow));
    if (name === 'stores' && method === 'POST') {
      if (s.denyCreate || stores.find((r) => r.slug === data.slug))
        return reply({ code: '23505', message: 'already exists' }, 409);
      const newRow = { ...storeRow(10000 + stores.length), ...data };
      stores.unshift(newRow);
      if (s.loseCreate) return route.abort();
      return rows([decorate(newRow)]);
    }
    if (name === 'stores' && method === 'PATCH') {
      const hit = filter(stores)[0];
      if (hit) Object.assign(hit, data);
      return rows(hit ? [hit] : []);
    }
    if (name === 'add_store_member') {
      expect(method).toBe('POST');
      const acc = world.users.find((row) => row.email.toLowerCase() === data.p_email.toLowerCase());
      if (!acc || s.blocked) return reply({ code: 'P0002', message: 'unavailable' }, 400);
      const prior = memberRows(data.p_store_id).find((m) => m.user_id === acc.id);
      if (prior) prior.role = data.p_role;
      else members.push({ user_id: acc.id, role: data.p_role, store_id: data.p_store_id });
      if (s.loseInvite) return route.abort();
      return reply(s.badReply ? localId(100) : acc.id);
    }
    expect(name).toBe('store_members');
    expect(method).toBe('DELETE');
    const member = filter(members)[0];
    if (member && !s.denyRemove) members.splice(members.indexOf(member), 1);
    return rows(member && !s.denyRemove ? [member] : []);
  });
  return s;
}
