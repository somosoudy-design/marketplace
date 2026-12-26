import type { Page } from '@playwright/test';

export const addressEndpoint = 'http://127.0.0.1:54832/rest/v1/addresses';
const buyer = 'a0a00000-0000-4000-8000-000000000990';
const id = 'a0a00000-0000-4000-8000-000000000770';
export const version = '2026-10-25T16:00:00.000Z';

export async function addresses(page: Page, mode: 'normal' | 'stale' | 'lost' | 'offline' = 'normal') {
  type Row = Record<string, unknown>;
  let list: Row[] = [
    {
      id,
      user_id: buyer,
      recipient: 'Comprador local',
      label: 'Casa de prueba',
      phone: '0412 000 0000',
      region_code: 'VE-G',
      city: 'Valencia',
      line1: 'Calle de ejemplo',
      country_code: 'VE',
      created_at: version,
      updated_at: version,
      is_default: true,
      municipality: null,
      reference: null,
      id_document: null,
    },
  ];
  const calls: { method: string; query: URLSearchParams; values: Row }[] = [];
  await page.route(addressEndpoint + '?**', async (r) => {
    const req = r.request(),
      method = req.method(),
      query = new URL(req.url()).searchParams;
    const byId = (row: Row) =>
      query.get('user_id') === 'eq.' + row.user_id && (!query.has('id') || query.get('id') === 'eq.' + row.id);
    if (method === 'GET') return r.fulfill({ json: list.filter(byId) });
    const values: Row = req.postData() ? req.postDataJSON() : {};
    calls.push({ method, query, values });
    if (mode === 'offline') return r.abort();
    const match = (a: Row) => byId(a) && query.get('updated_at') === 'eq.' + a.updated_at;
    if (method === 'POST' && values.user_id === buyer && values.id) {
      if (list.some((a) => a.id === values.id)) return r.fulfill({ status: 409, json: { message: 'Duplicate' } });
      const inserted = { ...values, created_at: version, updated_at: version };
      list = [...list, inserted];
      return mode === 'lost' ? r.abort() : r.fulfill({ json: inserted });
    }
    const row = list.find(match);
    if (!row || mode === 'stale') return r.fulfill({ json: [] });
    if (method === 'DELETE') {
      list = list.filter((a) => a !== row);
      return r.fulfill({ json: [{ id: row.id }] });
    }
    if (method === 'PATCH') {
      const updated = { ...row, ...values, updated_at: '2026-10-25T17:00:00.000Z' };
      list = list.map((a) => (a === row ? updated : a));
      return r.fulfill({ json: [updated] });
    }
    return r.abort();
  });
  return calls;
}
