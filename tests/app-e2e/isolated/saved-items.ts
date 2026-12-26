import { expect, type Page } from '@playwright/test';
const api = 'http://127.0.0.1:54832';
const uuid = (n: number) => 'a0a00000-0000-4000-8000-' + String(n).padStart(12, '0');
const user = uuid(990);
export async function savedItems(page: Page, ids: number[], client: 'mobile' | 'web') {
  const headers = {
    'access-control-allow-origin': client === 'mobile' ? 'http://127.0.0.1:8089' : 'http://127.0.0.1:3226',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
  };
  const state = {
    ids: ids.map(uuid),
    reads: 0,
    changes: [] as string[],
    offline: false,
    loseResponse: false,
    delay: 0,
  };
  await page.route(api + '/rest/v1/favorites?**', async (route) => {
    const req = route.request(),
      method = req.method(),
      url = new URL(req.url()),
      p = url.searchParams;
    if (method === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    expect(req.headers().authorization).toBe('Bearer local-test-buyer');
    if (method === 'GET') {
      expect(p.get('user_id')).toBe('eq.' + user);
      state.reads++;
      const offset = Number(p.get('offset') || 0);
      return route.fulfill({
        headers,
        json: state.ids
          .slice(offset, offset + Number(p.get('limit') || 200))
          .map((product_id, index) => ({
            product_id,
            created_at: new Date(1769999000000 - index * 1000).toISOString(),
          })),
      });
    }
    expect(method).toBe('DELETE');
    expect(p.get('user_id')).toBe('eq.' + user);
    const product = p.get('product_id')?.replace(/^eq\./, '');
    expect(product).toMatch(/^a0a00000-/);
    state.changes.push('remove-' + product);
    if (state.delay) await new Promise((resolve) => setTimeout(resolve, state.delay));
    if (state.offline) return route.abort('failed');
    state.ids = state.ids.filter((id) => id !== product);
    if (state.loseResponse) return route.abort('failed');
    await route.fulfill({ headers, status: 204 });
  });
  await page.route(api + '/rest/v1/favorites', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    expect(req.headers().authorization).toBe('Bearer local-test-buyer');
    expect(req.method()).toBe('POST');
    expect(req.postDataJSON().user_id).toBe(user);
    const product = req.postDataJSON().product_id;
    state.changes.push('add-' + product);
    if (state.offline) return route.abort('failed');
    state.ids = [product, ...state.ids.filter((x) => x !== product)];
    if (state.loseResponse) return route.abort('failed');
    await route.fulfill({ headers, status: 201 });
  });
  return state;
}
