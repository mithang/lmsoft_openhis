import { defineConfig, devices } from '@playwright/test';

/**
 * Config cho vòng dot-55 (Base Web, #60 danh mục dùng chung chỉ-đọc):
 * trỏ E2E vào staging vòng 3529, KHÔNG sửa playwright.config.ts mặc định (3538).
 * Base URL + webServer đều là staging vòng đã chạy sẵn (reuseExistingServer).
 */
export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/e2e/dot55.setup.ts',
  timeout: 300_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:3529', trace: 'retain-on-failure', launchOptions: { timeout: 300_000 } },
  outputDir: '/tmp/dot55-pw-base-web-out',
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
  webServer: {
    command: 'true',
    url: 'http://127.0.0.1:3529/login',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
