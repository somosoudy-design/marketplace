#!/usr/bin/env node
// Run against a local Expo web export. All buyer identities and the API are confined to loopback.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../..', import.meta.url));
const api = 'http://127.0.0.1:54832';
const env = {
  ...process.env,
  CI: '1',
  EXPO_NO_TELEMETRY: '1',
  EXPO_OFFLINE: '1',
  EXPO_NO_DOTENV: '1',
  EXPO_PUBLIC_SUPABASE_URL: api,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'local-test-only',
  EXPO_PUBLIC_PANEL_URL: 'http://127.0.0.1:3126',
  EXPO_PUBLIC_CATALOG_PRESENTATION: '0',
};
function run(cwd, ...args) {
  const child = spawnSync(process.execPath, args, { cwd: resolve(root, cwd), env, stdio: 'inherit' });
  if (child.error) throw child.error;
  if (child.status !== 0) process.exit(child.status ?? 1);
}
run('.', 'tools/design/icon-coverage.mjs');
run('.', '--test', 'tools/design/google-access.test.cjs');
run(
  'apps/mobile',
  'node_modules/expo/bin/cli',
  'export',
  '--platform',
  'web',
  '--output-dir',
  'dist-review',
  '--max-workers',
  '3',
);
run(
  'tests/app-e2e',
  'node_modules/@playwright/test/cli.js',
  'test',
  '-c',
  'playwright.mobile-local.config.ts',
  ...process.argv.slice(2),
);
