import { defineConfig, devices } from '@playwright/test';

/**
 * E2E dot-64 — chạy riêng trên staging cổng 3524 (không dùng config mặc định
 * cổng 3020 để khỏi chạm staging chính; 3520 SSO + 3521 Sett đang chạy).
 * Login ĐÚNG 1 lần ở globalSetup (tests/e2e/dot64.setup.ts, env
 * MRQC_E2E_PASSWORD) → storageState /tmp/dot64-storage.json tái dùng cho mọi
 * test + script chụp ảnh §10.5. Server phải chạy sẵn:
 * `next start --hostname 127.0.0.1 --port 3524` (reuseExistingServer: true).
 */
const baseURL = process.env.MRQC_E2E_BASE_URL ?? 'http://127.0.0.1:3524';

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'dot64.spec.ts',
  globalSetup: './tests/e2e/dot64.setup.ts',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL, storageState: '/tmp/dot64-storage.json' },
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
  webServer: {
    command: 'node_modules/.bin/next start --hostname 127.0.0.1 --port 3524',
    url: 'http://127.0.0.1:3524/login',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
