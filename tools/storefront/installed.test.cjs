const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = path.resolve(__dirname, '../../apps/storefront');
const source = fs.readFileSync(path.join(app, 'public/mayami-sw.js'), 'utf8');
const origin = 'https://shop.example';
const unreachable = () => Promise.reject(new TypeError('Offline'));
const document = { mode:'navigate', method:'GET', destination:'document' };

function respond(url, overrides = {}, send = unreachable) {
  let result = null;
  const self = { location: { origin }, addEventListener: (name, handle) => {
    if (name === 'activate') return;
    assert.equal(name, 'fetch');
    handle({
      request: { ...document, url: new URL(url, origin).href, ...overrides },
      respondWith: promise => { assert.equal(result, null); result = promise; },
    });
  } };
  vm.runInNewContext(source, { self, Response, URL, fetch: send });
  return result;
}

test('no interception of writes, authentication, embedded frames, API calls or background requests', () => {
  const cases = [
    ['/carrito',{ method:'POST' }], ['/buscar',{ method:'HEAD' }], ['/p/slug',{ destination:'iframe' }],
    ['/buscar',{ mode:'cors' }], ['/buscar?_rsc=id'], ['/?code=auth'], ['/?access_token=private'], ['/api/suggestions'],
    ['/auth/callback'], ['/eliminar-cuenta'], ['/recuperar'], ['/registro'], ['/checkout'], ['/pagar/1'],
    ['/pedidos/1'], ['/cuenta'], ['/cuenta/preferencias'], ['/direcciones'], ['/notificaciones'], ['/p/a/b/c'],
    ['https://foreign.example/'], ['https://foreign.example/buscar'], ['/brand/mayami.svg'],
  ];
  for (const [url, options] of cases) assert.equal(respond(url, options, assert.fail), null, url);
});

test('the exact server response wins, including limits, redirects and server errors', async () => {
  for (const status of [200,302,401,402,404,429,503]) {
    const actual = new Response('server', {status});
    let calls = 0;
    const result = await respond('/buscar?category=audio', {}, async request => {
      calls++;
      assert.equal(request.url,origin+'/buscar?category=audio');
      return actual;
    });
    assert.equal(result, actual);
    assert.equal(calls, 1);
  }
});

test('an interrupted navigation returns a self-contained retry screen without storing or echoing the URL', async () => {
  const logo = fs.readFileSync(path.join(app, 'public/brand/mayami-v3/MAYAMI_Logotipo_Violeta.svg'), 'utf8').trim();
  const pages = ['/', '/buscar?q=private-query', '/p/slug?variant=private-id', '/p/i/DxHmVhBDSDmB62i1faFWZg',
    '/tienda/mayami', '/favoritos', '/carrito', '/pedidos', '/contacto', '/privacidad', '/terminos', '/devoluciones'];
  const bodies = new Set();
  for (const route of pages) {
    const result = await respond(route);
    assert.equal(result.status,503);
    assert.match(result.headers.get('cache-control'),/no-store/);
    assert.match(result.headers.get('x-robots-tag'),/noindex/);
    assert.equal(result.headers.get('referrer-policy'),'no-referrer');
    const body = await result.text();
    assert.ok(body.includes(logo));
    assert.match(body, /<a href="">/);
    assert.doesNotMatch(body, /<script|<iframe|private-query|private-id|\ssrc=/);
    bodies.add(body);
  }
  assert.equal(bodies.size,1);
});

test('installed shortcuts match customer destinations without embedding sessions', () => {
  const manifest = require('../../apps/storefront/src/app/manifest.ts').default();
  assert.equal(manifest.start_url,'/');
  assert.equal(manifest.scope,'/');
  assert.equal(manifest.display,'standalone');
  assert.deepEqual(manifest.shortcuts.map(s=>s.url), ['/buscar','/favoritos','/carrito','/pedidos']);
  for (const icon of manifest.icons) assert.ok(fs.existsSync(path.join(app,'public',icon.src)));
});
