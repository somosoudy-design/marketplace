import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { assetPath, shellPages } from '../../apps/storefront/edge/pages.mjs';
import { anonymousConfig } from '../../apps/storefront/edge/config.ts';

// OpenNext builds created with exported shell variables can have an empty
// next-env profile. Include only the already public, verified anonymous pair.
export function storefrontConfig(env) {
  const cfg = {
    NEXT_PUBLIC_SUPABASE_URL: env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
  return anonymousConfig(cfg) ? cfg : {};
}

export function prepareEdgePages(app, { verify = false } = {}) {
  const next = resolve(app, '.next');
  const artifact = resolve(app, '.open-next');
  const build = readFileSync(resolve(next, 'BUILD_ID'), 'utf8').trim();
  assert(/^[a-zA-Z0-9_-]{1,90}$/.test(build), 'Unexpected Next build identifier');
  const manifest = JSON.parse(readFileSync(resolve(next, 'prerender-manifest.json'), 'utf8'));
  const files = new Map();
  for (const page of shellPages) {
    const route = manifest.routes['/' + page];
    assert(route && route.initialRevalidateSeconds === false && route.dataRoute === '/' + page + '.rsc' &&
      route.srcRoute === '/' + page && !route.initialStatus, 'Expected fully static page ' + page);
    for (const rsc of [false, true]) {
      const name = page + (rsc ? '.rsc' : '.html');
      const source = readFileSync(resolve(next, 'server/app', name));
      assert(source.length > 0 && !source.includes('/_exhibition/'), 'Unexpected shell content in ' + name);
      const target = resolve(artifact, 'assets', '.' + assetPath(build, page, rsc));
      files.set(target, source);
    }
  }
  // Each new build starts without prepared product documents. The optional
  // production step may populate this index for this exact build only.
  if (!verify) files.set(resolve(artifact, 'mayami-products.json'), Buffer.from('{}\n'));
  const profile = resolve(artifact, 'mayami-build.mjs');
  const prefix = 'export const build = ' + JSON.stringify(build) + ';\nexport const publicConfig = ';
  let cfg = storefrontConfig(process.env);
  if (verify) {
    const source = readFileSync(profile, 'utf8');
    assert(source.startsWith(prefix) && source.endsWith(';\n'), 'Wrong build in public worker settings');
    let parsed;
    try { parsed = JSON.parse(source.slice(prefix.length, -2)); }
    catch { throw new Error('Invalid public worker settings'); }
    assert(parsed && typeof parsed === 'object', 'Missing public worker settings');
    if (!anonymousConfig(cfg)) cfg = storefrontConfig(parsed);
  }
  files.set(profile, Buffer.from(prefix + JSON.stringify(cfg) + ';\n'));
  for (const [file, content] of files) {
    if (verify) assert(readFileSync(file).equals(content), 'Static page differs from Next output: ' + file);
    else {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content);
    }
  }
  return { build, pages: shellPages.length, publicReads: Boolean(anonymousConfig(cfg)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const app = resolve(dirname(fileURLToPath(import.meta.url)), '../../apps/storefront');
  console.log('Cloudflare static shells', prepareEdgePages(app));
}
