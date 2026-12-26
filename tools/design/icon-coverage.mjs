// Check literal icon names, including either branch of conditional props. A fallback
// icon remains valid for names received from a server, never for a feature we ship.
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../../apps/mobile/src/', import.meta.url));
const read = (rel) => readFileSync(resolve(root, rel), 'utf8');
const known = new Set(Array.from(read('components/ui/icon-paths.ts').matchAll(/^  '([\w-]+)'\s*:/gm), (m) => m[1]));
const aliases = read('components/ui/Icon.tsx').match(/const ALIASES.+?=\s*\{([^}]+)\}/);
for (const [, name] of (aliases?.[1] ?? '').matchAll(/([\w-]+)\s*:/g)) known.add(name);
let errors = 0,
  checked = 0;
for (const path of readdirSync(root, { recursive: true }).filter((path) => /\.tsx$/.test(path))) {
  const file = ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true);
  function check(node) {
    if (!node) return;
    if (ts.isJsxExpression(node)) return check(node.expression);
    if (ts.isConditionalExpression(node)) {
      check(node.whenTrue);
      check(node.whenFalse);
      return;
    }
    if (!ts.isStringLiteralLike(node)) return;
    checked++;
    if (!known.has(node.text)) {
      console.error(path + ':' + (file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1), node.text);
      errors++;
    }
  }
  function visit(node) {
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(file);
      if (name === 'icon' || (name === 'name' && node.parent.parent.tagName.getText(file) === 'Icon'))
        check(node.initializer);
    }
    if (ts.isPropertyAssignment(node) && node.name.getText(file) === 'icon') check(node.initializer);
    ts.forEachChild(node, visit);
  }
  visit(file);
}
console.log('Iconos declarados en la app', checked, 'sin dibujo', errors);
if (errors || !checked) process.exitCode = 1;
