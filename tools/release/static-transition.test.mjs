import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { saveRelease, includeRelease } from './static-transition.mjs';

const js = '00123456789ab.js',
  css = '99123456789ab.css',
  older = '44123456789ab.js',
  recent = '88123456789ab.js';
const write = (dir, name, data) => writeFileSync(join(dir, name), data);
function fixture(t, side = 'storefront') {
  const temp = mkdtempSync(join(tmpdir(), 'mayami-chunks-'));
  t.after(() => {
    if (resolve(temp).startsWith(resolve(tmpdir(), 'mayami-chunks-'))) rmSync(temp, { recursive: true, force: true });
  });
  function build(name, entries) {
    const root = join(temp, name),
      app = join(root, 'apps', side);
    const src = join(app, '.next/static/chunks'),
      out = join(app, side === 'admin' ? 'out' : '.open-next/assets', '_next/static/chunks');
    for (const dir of [src, out]) {
      mkdirSync(dir, { recursive: true });
      for (const [key, value] of entries) write(dir, key, value);
    }
    write(join(app, '.next'), 'BUILD_ID', name);
    return { root, src, out };
  }
  const a = build('a', [
    [js, 'presentación'],
    [css, 'a{}'],
  ]);
  write(a.out, older, 'not current');
  const b = build('b', [
    [js, 'presentación'],
    [recent, 'b'],
  ]);
  const save = (entry = a) => saveRelease(entry.root, side, temp);
  const add = (file) => includeRelease(b.root, side, file);
  const packed = (record) => {
    const encoded = Buffer.from(JSON.stringify(record));
    const file = join(temp, side + '-' + createHash('sha256').update(encoded).digest('hex') + '.json');
    writeFileSync(file, encoded);
    return file;
  };
  return { temp, a, b, save, add, packed };
}

for (const side of ['storefront', 'admin'])
  test(side + ' conserva una sola generación en una nueva exportación', (t) => {
    const { a, b, save, add } = fixture(t, side);
    const file = save();
    assert.equal(save(), file);
    assert.deepEqual(add(file), { build: 'a', added: 1, confirmed: 2 });
    assert.equal(readFileSync(join(b.out, css), 'utf8'), 'a{}');
    assert.equal(readFileSync(join(b.out, js), 'utf8'), 'presentación');
    assert.equal(existsSync(join(b.src, css)), false);
    assert.equal(existsSync(join(b.out, older)), false);
    assert.equal(add(file).added, 0);
    assert.equal(readdirSync(a.out).length, 3);
    const next = JSON.parse(readFileSync(save(b), 'utf8'));
    assert.deepEqual(next.files.map((f) => f[0]).sort(), [js, recent].sort());
  });

test('la instantánea no puede acabar en la tienda ni sustituir sus recursos', (t) => {
  const { a, b, save, add } = fixture(t);
  assert.throws(() => saveRelease(a.root, 'storefront', a.out), /outside/);
  const p = save();
  write(b.out, js, 'mismo nombre, archivo distinto');
  assert.throws(() => add(p), /immutable/);
  assert.equal(existsSync(join(b.out, css)), false);
  write(a.out, js, 'incompatible');
  assert.throws(() => save(), /differs/);
});

test('se rechazan contenido alterado y archivos de otro destino', (t) => {
  const { save, add, packed } = fixture(t);
  const original = save(),
    record = JSON.parse(readFileSync(original, 'utf8'));
  assert.throws(() => add(packed({ ...record, side: 'admin' })), /snapshot/);
  writeFileSync(original, '{}');
  assert.throws(() => add(original), /digest/);
});

test('ni recursos locales, ni secretos, ni archivos fuera de la lista', (t) => {
  const { a, b, save, add, packed } = fixture(t);
  const record = JSON.parse(readFileSync(save(), 'utf8'));
  const entry = (name) => [name, Buffer.from('x').toString('base64')];
  for (const name of [
    '../' + js,
    'dir/' + js,
    'dir\\' + js,
    'index.html',
    'data.json',
    'next.js.map',
    'login.rsc.txt',
    '.env',
    'style.css',
    css,
  ]) {
    assert.throws(() => add(packed({ ...record, files: [...record.files, entry(name)] })));
    assert.equal(existsSync(join(b.out, css)), false);
  }
  for (const text of [
    'local-test-only',
    '/_exhibition/',
    'http://127.0.0.1:54832',
    '//# sourceMappingURL=data:text/javascript,source',
  ]) {
    for (const dir of [a.src, a.out]) write(dir, js, text);
    assert.throws(() => save(), /suitable/);
  }
});

test('el paquete de dos pestañas no cambia los datos de ruta ni incluye HTML', (t) => {
  const { a, b, save, add } = fixture(t);
  const page = '../../../index.html';
  write(a.out, page, 'old');
  write(b.out, page, 'new');
  add(save());
  assert.equal(readFileSync(resolve(b.out, page), 'utf8'), 'new');
  assert.deepEqual(readdirSync(b.out).sort(), [js, css, recent].sort());
});
