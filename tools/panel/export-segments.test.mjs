import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve, relative, isAbsolute } from 'node:path';
import { alignPageSegments } from './export-segments.mjs';
function sample(t) {
  const root = mkdtempSync(join(tmpdir(), 'panel-pages-'));
  t.after(() => {
    const child = relative(resolve(tmpdir()), resolve(root));
    if (!isAbsolute(child) && /^panel-pages-[A-Za-z0-9]+$/.test(child)) rmSync(root, { recursive: true, force: true });
  });
  return root;
}
const write = (file, data = 'ejemplo') => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
};
test('iguala las direcciones de navegación que pide el cliente estático', (t) => {
  const root = sample(t),
    dir = join(root, 'vendedor', 'productos', 'nuevo');
  const file = join(dir, '__next.!KHBhbmVsKQ', 'vendedor', 'productos', 'nuevo', '__PAGE__.txt');
  const path = join(dir, '__next.!KHBhbmVsKQ.vendedor.productos.nuevo.__PAGE__.txt');
  write(file);
  write(join(dir, '__next._tree.txt'));
  write(join(root, 'login', '__next._tree.txt'));
  write(join(root, 'login', '__next.login', '__PAGE__.txt'));
  assert.equal(alignPageSegments(root), 2);
  assert.deepEqual(readFileSync(file), readFileSync(path));
  assert.equal(readFileSync(join(root, 'login', '__next.login.__PAGE__.txt'), 'utf8'), 'ejemplo');
  assert.equal(alignPageSegments(root), 0);
});
test('no sustituye un archivo con otro contenido', (t) => {
  const root = sample(t);
  write(join(root, '__next._tree.txt'));
  write(join(root, '__next.login', '__PAGE__.txt'));
  const published = join(root, '__next.login.__PAGE__.txt');
  write(published, 'ya existe');
  assert.throws(() => alignPageSegments(root), /incompatibles/);
  assert.equal(readFileSync(published, 'utf8'), 'ya existe');
});
test('no crea direcciones sin árbol, para otro archivo o dentro de los recursos', (t) => {
  const root = sample(t);
  write(join(root, '__next.login', '__PAGE__.txt'));
  write(join(root, '_next', '__next._tree.txt'));
  write(join(root, '_next', '__next.login', '__PAGE__.txt'));
  write(join(root, 'pedidos', '__next._tree.txt'));
  write(join(root, 'pedidos', '__next.login', 'otra.txt'));
  assert.equal(alignPageSegments(root), 0);
  assert.equal(existsSync(join(root, '__next.login.__PAGE__.txt')), false);
});
