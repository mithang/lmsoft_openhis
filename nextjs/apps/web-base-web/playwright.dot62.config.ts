import { defineConfig, devices } from '@playwright/test';

/**
 * E2E dot-62 — chạy riêng trên staging cổng 3522 (không dùng config mặc định
 * cổng 3538 để khỏi chạm staging chính). Login ĐÚNG 1 lần ở globalSetup
 * (tests/e2e/dot62.setup.ts, env DOT62_E2E_PASSWORD) → storageState
 * /tmp/dot62-storage.json tái dùng cho mọi test + script chụp ảnh §10.5.
 * Server phải chạy sẵn: `next start --hostname 127.0.0.1 --port 3522`
 * (reuseExistingServer: true).
 */
const baseURL = process.env.DOT62_E2E_BASE_URL ?? 'http://127.0.0.1:3522';

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'dot62.spec.ts',
  globalSetup: './tests/e2e/dot62.setup.ts',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL, storageState: '/tmp/dot62-storage.json' },
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
  webServer: {
    command: 'node_modules/.bin/next start --hostname 127.0.0.1 --port 3522',
    url: 'http://127.0.0.1:3522/login',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
