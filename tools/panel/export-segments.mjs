#!/usr/bin/env node
import { constants, copyFileSync, existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Some Windows exports put a static page segment into subdirectories
// named after the route. The Next client requests a single dotted filename.
// Keep the original output and add only missing aliases beside its tree.
export function alignPageSegments(out) {
  if (!lstatSync(out).isDirectory()) throw new Error('Se necesita una exportación del panel.');
  const additions = [];
  function collect(dir, root, parts) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) throw new Error('Enlace inesperado en la exportación.');
      const src = join(dir, entry.name);
      if (entry.isDirectory() && /^[!a-zA-Z0-9_-]+$/.test(entry.name)) collect(src, root, [...parts, entry.name]);
      if (!entry.isFile() || entry.name !== '__PAGE__.txt') continue;
      const dest = join(root, [...parts, entry.name].join('.'));
      if (existsSync(dest)) {
        if (!lstatSync(dest).isFile() || !readFileSync(dest).equals(readFileSync(src)))
          throw new Error('Hay segmentos de navegación incompatibles.');
      } else additions.push([src, dest]);
    }
  }
  function visit(dir) {
    const page = existsSync(join(dir, '__next._tree.txt'));
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      if (item.isSymbolicLink()) throw new Error('Enlace inesperado en la exportación.');
      if (!item.isDirectory() || item.name === '_next') continue;
      const child = join(dir, item.name);
      if (page && /^__next\.[!a-zA-Z0-9_-]+$/.test(item.name)) collect(child, dir, [item.name]);
      else if (!item.name.startsWith('__next.')) visit(child);
    }
  }
  visit(out);
  for (const [src, dest] of additions) copyFileSync(src, dest, constants.COPYFILE_EXCL);
  return additions.length;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href &&
  process.env.KORA_PANEL_EXPORT === '1' &&
  process.platform === 'win32'
) {
  const count = alignPageSegments(resolve('out'));
  console.log('Accesos de navegación preparados en Windows', count);
}
