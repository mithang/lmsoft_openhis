import { defineConfig, devices } from '@playwright/test';

/**
 * Config TẠM cho vòng dot-54 (KHÔNG commit — xóa sau vòng): trỏ E2E vào
 * staging vòng 3524 thay vì cổng chính 3535, tránh webServer của config
 * chuẩn khởi động thêm server trên cổng chính. Base URL + webServer đều
 * là staging vòng đã chạy sẵn (reuseExistingServer).
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 300_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:3524', trace: 'retain-on-failure', launchOptions: { timeout: 300_000 } },
  outputDir: '/tmp/dot54-pw-emr-out',
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
  webServer: {
    command: 'true',
    url: 'http://127.0.0.1:3524/login',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
