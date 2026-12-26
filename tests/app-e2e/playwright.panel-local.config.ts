import { defineConfig } from '@playwright/test';

// Run only against a static export built with the local API in docs/PLAN_INTEGRAL_2026-12-26.md.
const origin = 'http://127.0.0.1:3126';
export default defineConfig({
  testDir: './isolated',
  testMatch: ['panel.spec.ts', 'panel-*.spec.ts'],
  workers: 2,
  timeout: 40_000,
  expect: { timeout: 4_000 },
  outputDir: './test-results/panel-local',
  reporter: 'list',
  use: { baseURL: origin, locale: 'es-VE', actionTimeout: 5_000, reducedMotion: 'reduce' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: [
    { command: 'node fixtures/panel-local.mjs', url: 'http://127.0.0.1:54831/health', reuseExistingServer: true },
    {
      command: 'node ../../tools/panel/serve-static.mjs ../../apps/admin/out 3126',
      url: origin + '/login',
      reuseExistingServer: true,
    },
  ],
});
