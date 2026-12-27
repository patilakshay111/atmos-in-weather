import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.js',
  timeout: 60_000,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:8765',
    // Block the app service worker so route mocks stay deterministic.
    serviceWorkers: 'block'
  },
  webServer: {
    command: 'node scripts/dev.mjs',
    url: 'http://127.0.0.1:8765',
    reuseExistingServer: false,
    timeout: 30_000
  }
});
