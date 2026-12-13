import { expect, test } from '@playwright/test';

/**
 * E2E dot-114 #126 — danh bạ người dùng Base HOSP, trường hợp chưa login.
 * Chạy được không cần mật khẩu: BFF 401 + trang bảng redirect về /login.
 */

test.describe.configure({ timeout: 120_000 });

test('GET /api/nguoi-dung không session → 401 (middleware, không kind)', async ({ request }) => {
  const res = await request.get('/api/nguoi-dung');
  expect(res.status()).toBe(401);
  const body = (await res.json()) as { ok?: boolean };
  expect(body.ok).toBe(false);
});

test('GET /api/nguoi-dung/000000 không session → 401 (middleware, không kind)', async ({ request }) => {
  const res = await request.get('/api/nguoi-dung/000000');
  expect(res.status()).toBe(401);
  const body = (await res.json()) as { ok?: boolean };
  expect(body.ok).toBe(false);
});

test('mở trang danh bạ chưa login → hiện form đăng nhập (middleware rewrite, URL giữ nguyên)', async ({ page }) => {
  await page.goto('/to-chuc/nguoi-dung');
  await expect(page.getByLabel('Tên đăng nhập')).toBeVisible();
});
