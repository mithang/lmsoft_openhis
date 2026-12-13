import { expect, test } from '@playwright/test';

/**
 * E2E dot-107 #59 — /api/menu khi chưa login (không cần mật khẩu, chạy
 * được độc lập với dot107-menu.spec.ts — beforeAll của file kia skip toàn
 * bộ khi thiếu PDS_E2E_PASSWORD).
 */
test.describe.configure({ timeout: 300_000 });

test('/api/menu không cookie trả 401', async ({ page }) => {
  test.setTimeout(180_000);
  const res = await page.request.get('/api/menu');
  expect(res.status()).toBe(401);
});
