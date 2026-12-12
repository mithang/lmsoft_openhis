import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-47 — Dashboard lọc yplx #54 ở CIS.
 *
 * Hồi quy: dashboard trước đây lọc `?yplx=` bằng code inline chỉ lọc theo
 * `q`, bỏ qua yplx — bảng luôn hiện đủ 43 dòng dù chọn tây/đông y
 * (service gốc bỏ qua yplx khi không kèm `code`). Dashboard nay gọi
 * filterDrugUsage (mẫu BFF dot-17/dot-39): yplx=1 -> 30 dòng tây y,
 * yplx=2 -> 13 dòng đông y, không lọc -> 43 dòng. Card "Thuốc đông y"
 * vẫn đếm đúng trên toàn bộ `drugs` (13) — không sửa.
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (tests/e2e/.auth/dot47-auth.json — KHÔNG dùng
 * test-results/ vì Playwright xóa thư mục đó mỗi lần chạy test, bài học
 * dot-30). Chạy lại spec / script chụp ảnh thì tái dùng phiên đã lưu
 * (guard theo kích thước file) — 0 login thêm. Không test sai mật khẩu.
 * Login cần env CIS_E2E_PASSWORD (mật khẩu tài khoản demo 000000 — lấy
 * read-only từ Sys_UserLogOn.UserPwdPlaintext lúc chạy, trim khoảng trắng
 * cuối, verify LEN=6 trước khi login, KHÔNG ghi vào file/test).
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot47-auth.json';

test.describe.serial('CIS dot-47 — Dashboard lọc yplx #54', () => {
  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('tests/e2e/.auth', { recursive: true });
    // Tái dùng phiên đã lưu (chạy lại spec / script chụp ảnh) — 0 login thêm.
    if (fs.existsSync(AUTH_STATE) && fs.statSync(AUTH_STATE).size > 100) return;
    const password = process.env.CIS_E2E_PASSWORD;
    if (!password) {
      fs.writeFileSync(AUTH_STATE, JSON.stringify({ cookies: [], origins: [] }));
      return;
    }
    // test.use({ storageState }) ở cấp describe cũng áp lên beforeAll: phải
    // ghi đè storageState: undefined ở đây, nếu không newContext() đọc file
    // auth chưa tồn tại và fail trước cả login (bài học dot-12).
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/login', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'CIS — Khám chữa bệnh ngoại trú' })).toBeVisible();
    // Fill-before-hydrate: fill -> verify input_value() cả 2 ô -> fill lại
    // tối đa 3 lần rồi mới click (bài học dot-30/dot-42).
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
      await page.getByLabel('Mật khẩu').fill(password);
      const u = await page.getByLabel('Tên đăng nhập').inputValue();
      const p = await page.getByLabel('Mật khẩu').inputValue();
      if (u === DEMO_USER && p === password) break;
    }
    expect(await page.getByLabel('Tên đăng nhập').inputValue()).toBe(DEMO_USER);
    expect(await page.getByLabel('Mật khẩu').inputValue()).toBe(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Tổng quan — Khám chữa bệnh ngoại trú' })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('chưa đăng nhập vào / thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'CIS — Khám chữa bệnh ngoại trú' })).toBeVisible();
    await ctx.close();
  });

  test('dashboard không lọc: tổng 43 cách dùng, card đông y = 13', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'Tổng quan — Khám chữa bệnh ngoại trú' })).toBeVisible();
    await expect(page.getByText('tổng 43 cách dùng')).toBeVisible();
    await expect(page.locator('p.text-3xl').filter({ hasText: /^13$/ })).toHaveCount(1);
  });

  test('/?yplx=1: tổng 30 cách dùng, chỉ dòng tây y', async ({ page }) => {
    await page.goto('/?yplx=1', { waitUntil: 'load' });
    await expect(page.getByText('tổng 30 cách dùng')).toBeVisible();
    const tbody = page.locator('table tbody').last();
    await expect(tbody.getByText('Thuốc đông y', { exact: true })).toHaveCount(0);
    await expect(tbody.getByText('Thuốc tây', { exact: true }).first()).toBeVisible();
  });

  test('/?yplx=2: tổng 13 cách dùng, chỉ dòng đông y', async ({ page }) => {
    await page.goto('/?yplx=2', { waitUntil: 'load' });
    await expect(page.getByText('tổng 13 cách dùng')).toBeVisible();
    const tbody = page.locator('table tbody').last();
    await expect(tbody.getByText('Thuốc tây', { exact: true })).toHaveCount(0);
    await expect(tbody.getByText('Thuốc đông y', { exact: true }).first()).toBeVisible();
  });

  test('dropdown Loại thuốc: chọn Đông y rồi Tìm kiếm -> tổng 13', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await page.locator('#yplx').selectOption('2');
    await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
    await expect(page).toHaveURL(/yplx=2/);
    await expect(page.getByText('tổng 13 cách dùng')).toBeVisible();
  });

  test('hồi quy từ điển #26: BFF /api/drug-usage?yplx=2 vẫn trả 13 dòng', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    const res = await page.evaluate(async () => {
      const r = await fetch('/api/drug-usage?yplx=2&rows=50');
      return (await r.json()) as { ok: boolean; data: { total: number; rows: unknown[] } };
    });
    expect(res.ok).toBe(true);
    expect(res.data.total).toBe(13);
    expect(res.data.rows.length).toBe(13);
  });

  test('hồi quy trang tra cứu từ điển vẫn tải đúng', async ({ page }) => {
    await page.goto('/tra-cuu-cach-dung-thuoc', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'Tra cứu cách dùng thuốc' })).toBeVisible();
  });
});
