import { defineConfig, devices } from '@playwright/test';

/**
 * E2E dot-81 — chỉ chạy spec dot-81 trên staging 3527 (không động config gốc
 * cổng 3533, không dùng `pnpm --filter`).
 * - globalSetup login đúng 1 lần → /tmp/dot81-storage.json (tái dùng cho mọi test).
 * - webServer reuseExistingServer: staging 3527 phải đang chạy trước (run-staging.sh).
 * - Timeout nới theo tiền lệ dot-73 (VM tải cao): test 180s, expect 120s.
 */
const baseURL = process.env.BASEHOSP_E2E_BASE_URL ?? 'http://127.0.0.1:3527';

export default defineConfig({
  testDir: '.',
  testMatch: ['dot81-catalog.spec.ts'],
  timeout: 180_000,
  expect: { timeout: 120_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  globalSetup: './dot-81.global-setup.ts',
  use: { baseURL, storageState: '/tmp/dot81-storage.json', trace: 'retain-on-failure' },
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
  webServer: {
    command: 'bash ../../tmp-dot81-probe/run-staging.sh',
    url: 'http://127.0.0.1:3527/login',
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
