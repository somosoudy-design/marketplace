const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { createClient } = createRequire(require('node:path').resolve(__dirname, '../../apps/storefront/package.json'))('@supabase/supabase-js');
const { catalogFetch } = require('../../apps/storefront/src/lib/public-read.ts');
const root = 'https://catalog.example';
const rest = root + '/rest/v1/';
const post = { method: 'POST', body: '{}' };

test('the anonymous client recovers each stable catalog RPC once with identical inputs and no cache', async () => {
  await Promise.all(['search_products', 'catalog_metadata', 'home_feed', 'product_detail_commercial'].map(async name => {
    const calls = [];
    const client = createClient(root, 'anonymous-fixture', {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      db: { retry: false },
      global: { fetch: catalogFetch(root, async (url, init) => {
        calls.push({ path: new URL(url).pathname, method: init.method, body: init.body, cache: init.cache });
        return calls.length === 1 ? new Response('', {status:503}) : Response.json([{ current:true }]);
      }) },
    });
    const { data, error } = await client.rpc(name, { page: 4 });
    assert.equal(error, null);
    assert.deepEqual(data, [{ current: true }]);
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0], { path: '/rest/v1/rpc/' + name, method: 'POST', body: '{"page":4}', cache: 'no-store' });
    assert.deepEqual(calls[1], calls[0]);
  }));
});

test('temporary read failures share at most two retries per render even in parallel', async () => {
  let n = 0;
  const send = async () => { n++; throw new TypeError('connection lost'); };
  const render = catalogFetch(root, send);
  await Promise.all(['categories', 'product_cards', 'stores', 'collections'].map(path =>
    assert.rejects(() => render(new URL(rest + path + '?select=id')), TypeError)));
  assert.equal(n, 6);
  await assert.rejects(() => catalogFetch(root, send)(rest + 'categories'), TypeError);
  assert.equal(n, 8);
});

test('no repeats of writes, events, sessions, streamed requests, unknown or foreign calls', async () => {
  const cases = [
    [rest + 'product_cards', post], [rest + 'rpc/checkout', post], [rest + 'rpc/cart_add', post],
    [rest + 'rpc/track_event', post], [rest + 'rpc/home_feed/other', post],
    [rest + 'rpc/search_products', { ...post, body: new ReadableStream() }],
    [rest + 'rpc/home_feed', { method: 'DELETE' }], [rest + 'categories', { method: 'PATCH' }],
    [new Request(rest + 'categories')], [root + '/auth/v1/token', post],
    ['https://foreign.example/rest/v1/rpc/home_feed', post], [rest + 'unknown'],
  ];
  let n = 0;
  for (const args of cases) {
    const send = catalogFetch(root, async () => { n++; return new Response(null, { status: 502 }); });
    assert.equal((await send(...args)).status, 502);
  }
  assert.equal(n, cases.length);
});

test('no repeats of access, billing, rate limits or application errors', async () => {
  for (const status of [200,400,401,402,403,404,409,422,429,500]) {
    let n = 0;
    const send = catalogFetch(root, async () => { n++; return new Response('original', { status }); });
    const reply = await send(rest + 'rpc/home_feed', post);
    assert.equal(reply.status, status);
    assert.equal(await reply.text(), 'original');
    assert.equal(n, 1);
  }
});

test('an abandoned navigation cannot start or resume a read', async () => {
  const controller = new AbortController();
  let n = 0;
  const read = catalogFetch(root, async () => {
    n++;
    setTimeout(() => controller.abort(), 30);
    return new Response(null, { status: 504 });
  });
  for (let i = 0; i < 2; i++) {
    await assert.rejects(() => read(rest + 'categories', { signal: controller.signal }), { name:'AbortError' });
  }
  assert.equal(n, 1);
});

test('a stalled server reaches the time limit, then the final attempt expires too', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let n = 0;
  const read = catalogFetch(root, async (_, { signal }) => {
    n++;
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  });
  const dead = assert.rejects(() => read(rest + 'categories'), /timed out/);
  const flush = () => new Promise(resolve => setImmediate(resolve));
  t.mock.timers.tick(3600);
  await flush();
  t.mock.timers.tick(140);
  await flush();
  t.mock.timers.tick(2200);
  await dead;
  assert.equal(n, 2);
});
