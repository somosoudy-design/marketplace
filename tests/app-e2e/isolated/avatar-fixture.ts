import { expect, type Page } from '@playwright/test';
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);
const api = 'http://127.0.0.1:54832';
export async function choosePhoto(page: Page, action = 'account-photo') {
  const result = page.waitForEvent('filechooser');
  await page.getByTestId(action).click();
  await (await result).setFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: PNG });
}

export async function avatarFixture(page: Page) {
  const owner = 'a0a00000-0000-4000-8000-000000000990';
  const state = {
    uploads: 0,
    changes: 0,
    folders: [] as string[],
    active: null as string | null,
    lose: false,
    loseBefore: false,
    broken: false,
  };
  const headers = {
    'access-control-allow-origin': 'http://127.0.0.1:8089',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  };
  const profile = () => ({
    id: owner,
    full_name: 'Cliente de prueba',
    avatar_path: state.active,
    updated_at: '2026-11-22T12:00:00.000Z',
    preferences: {},
    personalization_enabled: true,
    marketing_opt_in: false,
  });
  await page.route(api + '/rest/v1/profiles?**', async (route) => {
    const req = route.request(),
      method = req.method(),
      url = new URL(req.url());
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    expect(req.headers().authorization).toBe('Bearer local-test-buyer');
    expect(url.searchParams.get('id')).toBe('eq.' + owner);
    if (method === 'GET') return route.fulfill({ json: [profile()], headers });
    expect(method).toBe('PATCH');
    expect(url.searchParams.get('avatar_path')).toBe(state.active === null ? 'is.null' : 'eq.' + state.active);
    state.changes++;
    if (state.loseBefore) return route.abort('failed');
    state.active = req.postDataJSON().avatar_path;
    if (state.lose) return route.abort('failed');
    return route.fulfill({ json: profile(), headers });
  });
  await page.route(api + '/storage/v1/**', async (route) => {
    const req = route.request(),
      method = req.method(),
      url = new URL(req.url());
    const json = (value: unknown) => route.fulfill({ headers, json: value });
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const path = url.pathname.slice('/storage/v1/object/'.length);
    if (!/^(sign\/)?avatars(\/|$)/.test(path)) return route.fallback();
    if (method === 'GET' && path.startsWith('sign/avatars/')) {
      if (state.broken) return route.abort('failed');
      return route.fulfill({ headers, contentType: 'image/png', body: PNG });
    }
    expect(req.headers().authorization).toBe('Bearer local-test-buyer');
    if (method === 'POST' && path.startsWith('sign/avatars/' + owner + '/'))
      return json({ signedURL: '/object/' + path + '?token=demo' });
    if (method === 'POST' && path.startsWith('avatars/' + owner + '/')) {
      state.uploads++;
      return json({ Id: 'local', Key: path });
    }
    if (method === 'DELETE' && path === 'avatars') {
      for (const removed of req.postDataJSON().prefixes) {
        expect(removed).not.toEqual(state.active);
        state.folders.push(removed);
      }
      return json([]);
    }
    throw Error('Unexpected operation ' + method + ' ' + path);
  });
  return state;
}
