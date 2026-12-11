import { defineConfig, devices } from '@playwright/test';

/**
 * E2E Base HOSP — chạy trên Firefox đã có sẵn trong ~/.cache/ms-playwright
 * (firefox-1555, khớp @playwright/test 1.55.0 — không tải thêm browser).
 * Base URL: portal Base HOSP staging chạy ở 127.0.0.1:3533 (xem package.json).
 * Login đúng cần env BASEHOSP_E2E_PASSWORD (mật khẩu tài khoản demo 000000 —
 * đọc từ README vận hành .NET lúc chạy, KHÔNG ghi vào file/test).
 */
const baseURL = process.env.BASEHOSP_E2E_BASE_URL ?? 'http://127.0.0.1:3533';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
  webServer: {
    command: 'pnpm --filter @his-next/web-base-hosp start --hostname 127.0.0.1 --port 3533',
    url: 'http://127.0.0.1:3533/login',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
