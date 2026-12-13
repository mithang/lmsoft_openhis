import { expect, firefox } from '@playwright/test';

/**
 * Global setup dot-78: login ĐÚNG 1 lần tài khoản demo 000000 rồi lưu
 * storageState vào /tmp/dot78-storage.json để E2E + chụp ảnh tái dùng
 * (không login lại mỗi test — bài học dot-77: hạn chế rebuild/restart
 * staging sau khi đã login vì mất session in-memory).
 *
 * Mật khẩu chỉ qua env BASEHOSP_E2E_PASSWORD (không ghi vào file/test).
 * KHÔNG có test sai mật khẩu trong vòng này.
 */
async function globalSetup() {
  const password = process.env.BASEHOSP_E2E_PASSWORD;
  if (!password) {
    console.log('dot-78 global-setup: thiếu BASEHOSP_E2E_PASSWORD — bỏ qua login, E2E cần session sẽ skip');
    return;
  }
  const baseURL = process.env.BASEHOSP_E2E_BASE_URL ?? 'http://127.0.0.1:3527';
  const browser = await firefox.launch();
  const page = await browser.newPage({ baseURL });
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill('000000');
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Trang chủ — Quản trị bệnh viện/i })).toBeVisible();
  await page.context().storageState({ path: '/tmp/dot78-storage.json' });
  await browser.close();
  console.log('dot-78 global-setup: login đúng 1 lần, đã lưu /tmp/dot78-storage.json');
}

export default globalSetup;
