import { defineConfig, devices } from '@playwright/test';

/**
 * E2E dot-83 — chạy riêng trên staging cổng 3522 (không dùng config mặc định
 * cổng 3020 để khỏi chạm staging chính; 3520/3521 là staging chính, 3527 là
 * staging dot-81 — không chiếm).
 * Login ĐÚNG 1 lần ở globalSetup (tests/e2e/dot83.setup.ts, env
 * MRQC_E2E_PASSWORD) → storageState /tmp/dot83-storage.json tái dùng cho mọi
 * test + script chụp ảnh §10.5. Server phải chạy sẵn:
 * `next start --hostname 127.0.0.1 --port 3522` (reuseExistingServer: true).
 */
const baseURL = process.env.MRQC_E2E_BASE_URL ?? 'http://127.0.0.1:3522';

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'dot83.spec.ts',
  globalSetup: './tests/e2e/dot83.setup.ts',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL, storageState: '/tmp/dot83-storage.json' },
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
  webServer: {
    command: 'node_modules/.bin/next start --hostname 127.0.0.1 --port 3522',
    url: 'http://127.0.0.1:3522/login',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
