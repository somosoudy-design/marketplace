import { expect, type Page } from '@playwright/test';

// Replies exist only inside this Playwright page. No real account, email or password.
export async function accessFixture(page: Page) {
  const api = 'http://127.0.0.1:54832';
  const calls: string[] = [];
  let pending = false;
  const user = {
    id: 'a0a00000-0000-4000-8000-000000000990',
    email: 'buyer@example.com',
    aud: 'authenticated',
    role: 'authenticated',
    created_at: new Date().toISOString(),
    user_metadata: { full_name: 'Cliente de prueba' },
    app_metadata: {},
  };
  const reply = {
    user,
    access_token: 'local-test-buyer',
    refresh_token: 'local-only',
    token_type: 'bearer',
    expires_in: 7200,
  };
  const headers = {
    'Access-Control-Allow-Origin': 'http://127.0.0.1:8089',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  };
  await page.route(api + '/rest/v1/rpc/my_google_link_recovery_status', (route) =>
    route.fulfill({ json: null, headers }),
  );
  await page.route(api + '/auth/v1/**', async (route) => {
    const request = route.request();
    const method = request.method();
    if (method === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    if (method === 'GET') return route.fallback();
    const path = new URL(request.url()).pathname.split('/').pop()!;
    const body = request.postDataJSON();
    calls.push(path);
    const send = (json: unknown, status = 200) => route.fulfill({ headers, json, status });
    if (path === 'user' && method === 'PUT') {
      expect(request.headers().authorization).toBe('Bearer local-test-buyer');
      expect(body.password).toBe('Cambio-local-26');
      return send(user);
    }
    if (path === 'logout') return send({});
    expect(body.email).toBe(user.email);
    if (path === 'token')
      return send({ code: 'email_not_confirmed', error_code: 'email_not_confirmed', msg: 'Email not confirmed' }, 400);
    if (path === 'verify') {
      if (body.token !== '87654321')
        return send({ error_code: 'otp_expired', msg: 'Token has expired or is invalid' }, 403);
      return send(reply);
    }
    if (path === 'recover' || path === 'resend' || path === 'signup') {
      await new Promise((resolve) => setTimeout(resolve, pending ? 380 : 40));
      return send(path === 'signup' ? { ...user, identities: [{ id: user.id }] } : {});
    }
    throw Error('Unexpected local action ' + path);
  });
  return {
    calls,
    delay: () => {
      pending = true;
    },
    email: user.email,
  };
}
