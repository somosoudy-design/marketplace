#!/usr/bin/env node
// Build a local-only export, then run the panel review without opening any external services.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../..', import.meta.url));
const api = 'http://127.0.0.1:54831';
const env = {
  ...process.env,
  KORA_PANEL_EXPORT: '1',
  NEXT_TELEMETRY_DISABLED: '1',
  NEXT_PUBLIC_SUPABASE_URL: api,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'local-test-only',
  NEXT_PUBLIC_STORE_URL: 'http://127.0.0.1:3226',
  NEXT_PUBLIC_PANEL_API: api + '/functions/v1/panel-api',
};
function run(cwd, ...args) {
  const child = spawnSync(process.execPath, args, { cwd: resolve(root, cwd), env, stdio: 'inherit' });
  if (child.error) throw child.error;
  if (child.status !== 0) process.exit(child.status ?? 1);
}
run('apps/admin', 'node_modules/next/dist/bin/next', 'build');
run('apps/admin', '../../tools/panel/export-segments.mjs');
run(
  'tests/app-e2e',
  'node_modules/@playwright/test/cli.js',
  'test',
  '-c',
  'playwright.panel-local.config.ts',
  ...process.argv.slice(2),
);
