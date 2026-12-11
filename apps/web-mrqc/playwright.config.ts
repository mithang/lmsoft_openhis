import { defineConfig, devices } from '@playwright/test';

/**
 * E2E MRQC — chạy trên Firefox đã có sẵn trong ~/.cache/ms-playwright
 * (firefox-1555, khớp @playwright/test 1.55.0 — không tải thêm browser).
 * Base URL: portal MRQC dev/prod chạy ở 127.0.0.1:3020 (xem package.json).
 * Login đúng cần env MRQC_E2E_PASSWORD (mật khẩu tài khoản demo 000000 —
 * đọc từ README vận hành .NET lúc chạy, KHÔNG ghi vào file/test).
 */
const baseURL = process.env.MRQC_E2E_BASE_URL ?? 'http://127.0.0.1:3020';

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
    command: 'pnpm --filter @his-next/web-mrqc start --hostname 127.0.0.1 --port 3020',
    url: 'http://127.0.0.1:3020/login',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
