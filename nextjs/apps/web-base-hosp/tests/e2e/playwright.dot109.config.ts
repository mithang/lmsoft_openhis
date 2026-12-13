import { defineConfig, devices } from '@playwright/test';

/**
 * E2E dot-109 — chỉ chạy spec dot-109 trên staging 3540 (không động config gốc
 * cổng 3533, không dùng `pnpm --filter`).
 * - globalSetup login đúng 1 lần → /tmp/dot109-storage.json (tái dùng cho mọi test).
 * - webServer reuseExistingServer: staging 3540 phải đang chạy trước (chạy tay
 *   bằng binary trực tiếp, taskset -c 0, NODE_OPTIONS=--max-old-space-size=1024).
 * - Timeout nới theo tiền lệ dot-73/dot-81 (VM tải cao, K138 LOOP-1000 chạy song song).
 */
const baseURL = process.env.BASEHOSP_E2E_BASE_URL ?? 'http://127.0.0.1:3540';

export default defineConfig({
  testDir: '.',
  testMatch: ['dot109-jx-filter.spec.ts'],
  timeout: 180_000,
  expect: { timeout: 120_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  globalSetup: './dot-109.global-setup.ts',
  use: { baseURL, storageState: '/tmp/dot109-storage.json', trace: 'retain-on-failure' },
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
  webServer: {
    command: 'bash ../../run-staging-dot109.sh',
    url: 'http://127.0.0.1:3540/login',
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
