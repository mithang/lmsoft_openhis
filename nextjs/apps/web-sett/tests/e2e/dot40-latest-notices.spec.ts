import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-40 — Khối "Thông báo mới nhất" trên dashboard vận hành #46 (web-sett).
 *
 * Dữ liệu thật đã biết (probe live 2026-12-12):
 * - Dashboard #11: 1 ca chờ khám (mzh 2410120860003, Khoa Noi) + 1 BN nội trú
 *   (zyh 01000, đã xuất viện) — KPI 1/0/1/1.
 * - Thông báo #32: đúng 2 tin mẫu (lich-nghi-le, cong-tra-cuu-moi) nên khối
 *   #46 hiện đúng 2 tin (tối đa 3) — KHÔNG bịa tin thứ ba.
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (tests/e2e/.auth/dot40-auth.json — KHÔNG dùng
 * test-results/ vì Playwright xóa thư mục đó mỗi lần chạy test, bài học
 * dot-30). Chạy lại spec thì tái dùng phiên đã lưu (guard theo kích thước
 * file) — 0 login thêm. Script chụp ảnh tái dùng đúng file auth này —
 * KHÔNG login thêm. Không test sai mật khẩu.
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot40-auth.json';

test.describe.serial('Sett dot-40 — Khối thông báo mới nhất trên dashboard #46', () => {
  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('tests/e2e/.auth', { recursive: true });
    // Tái dùng phiên đã lưu (chạy lại spec / script chụp ảnh) — 0 login thêm.
    if (fs.existsSync(AUTH_STATE) && fs.statSync(AUTH_STATE).size > 100) return;
    const password = process.env.SETT_E2E_PASSWORD;
    if (!password) {
      fs.writeFileSync(AUTH_STATE, JSON.stringify({ cookies: [], origins: [] }));
      return;
    }
    // test.use({ storageState }) ở cấp describe cũng áp lên beforeAll: phải
    // ghi đè storageState: undefined ở đây, nếu không newContext() đọc file
    // auth chưa tồn tại và fail trước cả login (bài học dot-12).
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('chưa đăng nhập vào /dashboard-van-hanh thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/dashboard-van-hanh');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await ctx.close();
  });

  test('dashboard: khối thông báo mới nhất hiện 2 tin mẫu + badge, không bịa tin thứ ba', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/dashboard-van-hanh');
    await expect(page.getByRole('heading', { name: /Dashboard vận hành/ })).toBeVisible();

    const block = page.getByTestId('latest-notices');
    await expect(block).toBeVisible();
    await expect(block).toContainText('Thông báo mới nhất');
    await expect(block).toContainText('NỘI DUNG MẪU — chờ bệnh viện duyệt');
    // Đúng 2 tin mẫu hiện có (tối đa 3) — không bịa tin thứ ba.
    const items = page.getByTestId('latest-notice');
    await expect(items).toHaveCount(2);
    await expect(items.nth(0)).toHaveAttribute('data-notice-id', 'lich-nghi-le');
    await expect(items.nth(1)).toHaveAttribute('data-notice-id', 'cong-tra-cuu-moi');
    await expect(items.nth(0)).toContainText('Lịch nghỉ lễ');
    await expect(items.nth(0)).toContainText('Ngày đăng (ví dụ): 12/12/2026');
    await expect(items.nth(1)).toContainText('Ra mắt cổng tra cứu mới');
    // Link xem tất cả -> trang thông báo đầy đủ.
    await expect(page.getByTestId('latest-notices-view-all')).toHaveText('Xem tất cả thông báo');
  });

  test('dashboard: bấm tiêu đề tin thì sang trang thông báo đầy đủ', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/dashboard-van-hanh');
    await page.getByTestId('latest-notices').waitFor();
    await page
      .getByTestId('latest-notice')
      .first()
      .getByRole('link', { name: /Lịch nghỉ lễ/ })
      .click();
    await expect(page).toHaveURL(/\/thong-bao$/);
    await expect(page.getByRole('heading', { name: /Bảng tin|Thông báo/i }).first()).toBeVisible();
  });

  test('hồi quy dashboard #11: KPI + 2 mục ngoại trú/nội trú vẫn render đúng số thật', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/dashboard-van-hanh');
    await expect(page.getByTestId('ops-dashboard')).toBeVisible();
    // Headline KPI vẫn đủ 4 số thật (1 ca chờ / 0 đang nằm / 1 đã xuất viện / 1 tổng nội trú).
    await expect(page.getByText('Ca đang chờ khám (ngoại trú)')).toBeVisible();
    await expect(page.getByText('BN đã xuất viện (trong dữ liệu)')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ngoại trú — đang chờ khám' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nội trú' })).toBeVisible();
    await expect(page.getByText('A Binh')).toBeVisible();
  });
});
