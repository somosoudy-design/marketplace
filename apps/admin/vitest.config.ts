import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Vite uses slash-separated module IDs on Windows as well as Unix.
const local = (path: string) => fileURLToPath(new URL(path, import.meta.url)).replaceAll('\\', '/');

export default defineConfig({
  resolve: {
    alias: {
      '@': local('./src'),
      // 'server-only' throws outside the React server bundle; the tests exercise server modules directly.
      'server-only': local('./test/server-only.ts'),
    },
  },
  test: { include: ['test/**/*.test.ts'], environment: 'node' },
});
