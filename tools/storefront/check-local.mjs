#!/usr/bin/env node
// Run against a local Next build. All buyer identities and the API are confined to loopback.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../..', import.meta.url));
const api = 'http://127.0.0.1:54832';
const env = {
  ...process.env,
  STOREFRONT_PRIVATE_PREVIEW: '0',
  NEXT_TELEMETRY_DISABLED: '1',
  NEXT_PUBLIC_SUPABASE_URL: api,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'local-test-only',
  NEXT_PUBLIC_STORE_URL: 'http://127.0.0.1:3226',
  NEXT_PUBLIC_PANEL_URL: 'http://127.0.0.1:3126',
};
function run(cwd, ...args) {
  const child = spawnSync(process.execPath, args, { cwd: resolve(root, cwd), env, stdio: 'inherit' });
  if (child.error) throw child.error;
  if (child.status !== 0) process.exit(child.status ?? 1);
}
run('apps/storefront', '../../tools/storefront/prepare-assets.mjs', '--release');
run('apps/storefront', 'node_modules/next/dist/bin/next', 'build');
run(
  'tests/app-e2e',
  'node_modules/@playwright/test/cli.js',
  'test',
  '-c',
  'playwright.storefront-local.config.ts',
  ...process.argv.slice(2),
);
