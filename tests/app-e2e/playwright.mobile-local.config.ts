import { defineConfig } from '@playwright/test';

// Start via node tools/design/check-local.mjs. The bundle only knows the in-memory API.
const local = 'http://127.0.0.1:8089';
export default defineConfig({
  testDir: './isolated',
  testMatch: 'mobile.spec.ts',
  workers: 2,
  timeout: 90_000,
  expect: { timeout: 8_000 },
  outputDir: './test-results/mobile-local',
  reporter: 'list',
  use: {
    baseURL: local,
    locale: 'es-VE',
    actionTimeout: 6_000,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', viewport: { width: 320, height: 720 }, colorScheme: 'light' } },
    { name: 'webkit', use: { browserName: 'webkit', viewport: { width: 390, height: 844 }, colorScheme: 'dark' } },
  ],
  webServer: [
    { command: 'node fixtures/storefront-local.mjs', url: 'http://127.0.0.1:54832/health', reuseExistingServer: true },
    { command: 'node serve.mjs ../../apps/mobile/dist-review 8089', url: local, reuseExistingServer: true },
  ],
});
