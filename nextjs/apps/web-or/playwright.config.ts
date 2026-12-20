import { defineConfig, devices } from '@playwright/test';

/**
 * E2E OR — chạy trên Firefox đã có sẵn trong ~/.cache/ms-playwright
 * (firefox-1555, khớp @playwright/test 1.55.0 — không tải thêm browser).
 * Base URL: portal OR dev/prod chạy ở 127.0.0.1:3531 (xem package.json).
 * Login đúng cần env OR_E2E_PASSWORD (mật khẩu tài khoản demo 000000 —
 * đọc từ README vận hành .NET lúc chạy, KHÔNG ghi vào file/test).
 */
// dot-1894 (dot-1885-verify mục 5): bản sao sót trim env dot-1879/1885
// ở config e2e — env đệm khoảng trắng/trắng/'/' qua `??` làm baseURL
// hỏng oan; trim + strip `/` cuối, rỗng sau strip = mặc định cũ.
const baseURL =
  process.env.OR_E2E_BASE_URL?.trim().replace(/\/+$/, '') ||
  'http://127.0.0.1:3531';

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
    command: 'pnpm --filter @his-next/web-or start --hostname 127.0.0.1 --port 3531',
    url: 'http://127.0.0.1:3531/login',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
