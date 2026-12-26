import { defineConfig } from '@playwright/test';

// Local catalog only. Start with node tools/storefront/check-local.mjs from the repository root.
const origin = 'http://127.0.0.1:3226';
export default defineConfig({
  testDir: './isolated',
  testMatch: 'storefront.spec.ts',
  workers: 2,
  timeout: 45_000,
  expect: { timeout: 4_000 },
  outputDir: './test-results/storefront-local',
  reporter: 'list',
  use: { baseURL: origin, locale: 'es-VE', actionTimeout: 5_000, reducedMotion: 'reduce', serviceWorkers: 'block' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: [
    { command: 'node fixtures/storefront-local.mjs', url: 'http://127.0.0.1:54832/health', reuseExistingServer: true },
    {
      command:
        'node ../../apps/storefront/node_modules/next/dist/bin/next start ../../apps/storefront --hostname 127.0.0.1 --port 3226',
      url: origin + '/cuenta',
      env: {
        NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54832',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'local-test-only',
        NEXT_TELEMETRY_DISABLED: '1',
      },
      reuseExistingServer: true,
    },
  ],
});
