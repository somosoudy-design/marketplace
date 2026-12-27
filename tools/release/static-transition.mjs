#!/usr/bin/env node
// A document that arrived before deployment still needs its own immutable
// chunks. Never carry over HTML, route data, manifests, API responses or maps.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const targets = {
  storefront: { output: '.open-next/assets', variable: 'MAYAMI_PREVIOUS_STOREFRONT' },
  admin: { output: 'out', variable: 'MAYAMI_PREVIOUS_PANEL' },
};
const limit = 12 * 1024 * 1024;
const digest = (data) => createHash('sha256').update(data).digest('hex');
function config(side) {
  assert(Object.hasOwn(targets, side), 'Unknown release target');
  return targets[side];
}
function ensureExternal(root, file) {
  // Never put a release archive in an app, public directory or repository.
  const path = relative(realpathSync(root), realpathSync(dirname(file)));
  assert(
    isAbsolute(path) || path === '..' || path.startsWith('..' + sep),
    'Keep the release snapshot outside the repository',
  );
}
function directory(root, path) {
  let dir = root;
  for (const part of path.split('/')) {
    dir = join(dir, part);
    assert(lstatSync(dir).isDirectory(), 'Expected an ordinary build directory');
  }
  return dir;
}
function regular(file) {
  const stat = lstatSync(file);
  assert(stat.isFile() && stat.size > 0 && stat.size <= limit, 'Invalid file in release');
  return readFileSync(file);
}
function validateName(name) {
  assert(
    typeof name === 'string' && /^(?:turbopack-)?[a-z0-9_-]{13,64}\.(js|css)$/.test(name),
    'Unexpected chunk name',
  );
}
function checkContent(chunk) {
  assert(
    chunk.length > 0 &&
      chunk.length <= limit &&
      !/(?:\/_exhibition\/|sb_secret_[a-z0-9_-]{20,}|local-test-only|LocalFixture-26|127\.0\.0\.1:(?:3226|3126|5483[12])|sourceMappingURL=data:)/i.test(
        chunk.toString('utf8'),
      ),
    'Chunk is not suitable for publication',
  );
}
function output(root, side) {
  return directory(root, 'apps/' + side + '/' + config(side).output + '/_next/static/chunks');
}

// Run only on a trusted, checked release. The original .next/static tree does
// not contain any files retained from its own predecessor.
export function saveRelease(root, side, to) {
  const current = output(root, side);
  const src = directory(root, 'apps/' + side + '/.next/static/chunks');
  const build = regular(join(src, '../../BUILD_ID')).toString().trim();
  assert(/^[A-Za-z0-9_-]{1,90}$/.test(build), 'Missing build identity');
  const files = readdirSync(src)
    .sort()
    .map((name) => {
      validateName(name);
      const data = regular(join(src, name));
      checkContent(data);
      assert(regular(join(current, name)).equals(data), 'Published chunk differs from the original');
      return [name, data.toString('base64')];
    });
  assert(files.length && files.length <= 512, 'Unexpected release size');
  const encoded = Buffer.from(JSON.stringify({ version: 1, side, build, files }));
  assert(encoded.length <= limit, 'Release snapshot too large');
  const file = join(to, side + '-' + digest(encoded) + '.json');
  ensureExternal(root, file);
  if (existsSync(file)) assert(regular(file).equals(encoded), 'Archive already exists with different bytes');
  else writeFileSync(file, encoded, { flag: 'wx', mode: 0o600 });
  return file;
}

export function includeRelease(root, side, file) {
  const dest = output(root, side);
  assert(isAbsolute(file), 'Absolute snapshot path required');
  ensureExternal(root, file);
  const raw = regular(file);
  assert(basename(file) === side + '-' + digest(raw) + '.json', 'Previous release digest does not match');
  const record = JSON.parse(raw.toString());
  assert(
    record?.side === side &&
      record.version === 1 &&
      /^[A-Za-z0-9_-]{1,90}$/.test(record.build) &&
      Array.isArray(record.files) &&
      record.files.length &&
      record.files.length <= 512,
    'Invalid release snapshot',
  );
  const seen = new Set(),
    additions = [];
  for (const entry of record.files) {
    assert(Array.isArray(entry) && entry.length === 2 && typeof entry[1] === 'string', 'Invalid entry');
    const [name, text] = entry;
    validateName(name);
    assert(!seen.has(name), 'Repeated chunk');
    seen.add(name);
    const bytes = Buffer.from(text, 'base64');
    assert(bytes.toString('base64') === text, 'Invalid chunk encoding');
    checkContent(bytes);
    const target = join(dest, name);
    if (existsSync(target)) assert(regular(target).equals(bytes), 'An immutable chunk changed its contents');
    else additions.push([target, bytes]);
  }
  // No writes until every name, file and collision has been checked.
  for (const [target, bytes] of additions) writeFileSync(target, bytes, { flag: 'wx' });
  return { build: record.build, added: additions.length, confirmed: seen.size };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, side, location] = process.argv.slice(2);
  const root = fileURLToPath(new URL('../..', import.meta.url));
  if (mode === 'save') console.log(saveRelease(root, side, resolve(location)));
  else if (mode === 'include') {
    const file = process.env[config(side).variable];
    if (file) console.log('Retained release chunks', includeRelease(root, side, file));
  } else throw Error('Expected save or include');
}
