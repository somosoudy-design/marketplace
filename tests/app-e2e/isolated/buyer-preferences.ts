import { expect, type Page } from '@playwright/test';

export async function buyerPreferences(page: Page) {
  const user = 'a0a00000-0000-4000-8000-000000000990';
  let revision = 0;
  const stamp = () => new Date(Date.UTC(2026, 11, 20, 0, 0, revision)).toISOString();
  let record = {
    id: user,
    full_name: 'Cliente de prueba',
    updated_at: stamp(),
    preferences: { notifications: { push: true, order: true }, other: 'kept' },
    marketing_opt_in: false,
    personalization_enabled: true,
  };
  const state = {
    changes: [] as Record<string, unknown>[],
    cleared: 0,
    deletion: 0,
    pending: false,
    conflict: false,
    lost: false,
    historyLost: false,
    actor: user,
    permissionChecks: 0,
    delayed: 0,
    reads: 0,
    updateElsewhere() {
      revision++;
      record = { ...record, updated_at: stamp() };
    },
  };
  await page.route(
    /^http:\/\/127\.0\.0\.1:54832\/rest\/v1\/(?:profiles|account_deletion_requests|rpc\/(?:clear_my_activity|request_account_deletion))(?:\?|$)/,
    async (route) => {
      const req = route.request(),
        url = new URL(req.url()),
        method = req.method();
      const headers = {
        'access-control-allow-origin': req.headers().origin ?? '*',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS',
      };
      const send = (json: unknown) => route.fulfill({ headers, json });
      if (method === 'OPTIONS') return route.fulfill({ headers, status: 204 });
      expect(req.headers().authorization).toBe('Bearer local-test-buyer');
      state.permissionChecks++;
      if (url.pathname.endsWith('/profiles')) {
        expect(url.searchParams.get('id')).toBe('eq.' + user);
        if (method === 'GET') {
          state.reads++;
          return send([{ ...record, id: state.actor }]);
        }
        expect(method).toBe('PATCH');
        expect(url.searchParams.get('updated_at')).toBe('eq.' + record.updated_at);
        const body = req.postDataJSON();
        state.changes.push(body);
        if (state.conflict) {
          state.updateElsewhere();
          return send(null);
        }
        if (state.delayed) await new Promise((r) => setTimeout(r, state.delayed));
        revision++;
        record = { ...record, ...body, updated_at: stamp() };
        if (state.lost) return route.abort('failed');
        return send(record);
      }
      if (url.pathname.endsWith('/account_deletion_requests')) {
        expect(url.searchParams.get('user_id')).toBe('eq.' + user);
        expect(url.searchParams.get('select')).toBe('status');
        return send(state.pending ? [{ status: 'requested' }] : []);
      }
      expect(method).toBe('POST');
      if (url.pathname.endsWith('/clear_my_activity')) {
        state.cleared++;
        if (state.historyLost) return route.abort('failed');
        return route.fulfill({ status: 204, headers });
      }
      expect(url.pathname.endsWith('/request_account_deletion')).toBe(true);
      state.deletion++;
      state.pending = true;
      return send('a0a00000-0000-4000-8000-000000000950');
    },
  );
  return state;
}
