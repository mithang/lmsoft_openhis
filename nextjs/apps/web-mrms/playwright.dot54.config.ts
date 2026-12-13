import { defineConfig, devices } from '@playwright/test';

// Config TẠM cho vòng dot-54 (xóa sau khi verify): baseURL staging vòng,
// KHÔNG có webServer (không chạm staging chính 3532/3020).
const baseURL = process.env.DOT54_E2E_BASE_URL ?? 'http://127.0.0.1:3527';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 180_000,
  expect: { timeout: 60_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL, trace: 'retain-on-failure', launchOptions: { timeout: 300_000 } },
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
});
