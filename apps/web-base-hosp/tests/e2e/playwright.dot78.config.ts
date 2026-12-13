import { defineConfig, devices } from '@playwright/test';

/**
 * E2E dot-78 — chỉ chạy spec dot-78 trên staging 3527 (không động config gốc
 * cổng 3533, không dùng `pnpm --filter`).
 * - globalSetup login đúng 1 lần → /tmp/dot78-storage.json (tái dùng cho mọi test).
 * - webServer reuseExistingServer: staging 3527 phải đang chạy trước (run-staging.sh).
 */
const baseURL = process.env.BASEHOSP_E2E_BASE_URL ?? 'http://127.0.0.1:3527';

export default defineConfig({
  testDir: '.',
  testMatch: ['dot-78-ward-bed.spec.ts'],
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  globalSetup: './dot-78.global-setup.ts',
  use: { baseURL, storageState: '/tmp/dot78-storage.json', trace: 'retain-on-failure' },
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
  webServer: {
    command: 'bash ../../tmp-dot78-probe/run-staging.sh',
    url: 'http://127.0.0.1:3527/login',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
