import { expect, test } from '@playwright/test';

/**
 * E2E dashboard vận hành góc quản trị #77 (Sett dot-79):
 * - BFF mới /api/danh-muc/khoa|khu-benh|khu-theo-khoa: không cookie -> 401;
 *   có cookie -> 200 với đúng số probe (18 khoa / 3 khu / 4 quan hệ).
 * - BFF tái dùng: registration 1 ca, in-hos-patients 1 BN, reg-record
 *   kh=10000 4 lần tổng phí 50, drug-usage 43, drug-formulations 36.
 * - UI /dashboard-van-hanh: section góc quản trị hiện KPI đúng số, widget
 *   KS01 (chờ 1 / ra viện 1), panel thuốc sắp hết hạn ghi rõ chưa có dữ liệu,
 *   không tràn ngang desktop.
 *
 * LOGIN — ĐÚNG 1 LẦN CHO CẢ FILE (quy tắc cứng sau 3 lần khóa tài khoản):
 * - File-level beforeAll login 1 lần qua form UI, lưu storageState vào
 *   test-results/dot79-auth.json (gitignore); các test đã login dùng
 *   test.use({ storageState }) — KHÔNG gọi login() trong từng test.
 * - Mật khẩu từ env SETT_E2E_PASSWORD (đọc lúc chạy, không ghi vào file/test).
 *   Nguồn mật khẩu DUY NHẤT là read-only Sys_UserLogOn.UserPwdPlaintext.
 * - KHÔNG test sai mật khẩu. Gặp 1 lần login thất bại thì dừng, không retry.
 * - Base URL từ env SETT_E2E_BASE_URL (staging 3528 lúc verify dot-79);
 *   mặc định 3521 theo playwright.config.ts.
 */

const DEMO_USER = '000000';
const AUTH_FILE = 'test-results/dot79-auth.json';

test.beforeAll(async ({ browser }) => {
  const password = process.env.SETT_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
  const context = await browser.newContext({ storageState: undefined });
  const page = await context.newPage();
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
  await context.storageState({ path: AUTH_FILE });
  await context.close();
});

/** BFF cần goto() trang trước khi page.evaluate(fetch) vì about:blank làm fetch tương đối lỗi. */
async function fetchBff(page: import('@playwright/test').Page, url: string) {
  return page.evaluate(async (u) => {
    const res = await fetch(u);
    const json = (await res.json()) as { ok?: boolean; error?: string; data?: unknown };
    return { status: res.status, ok: json.ok, error: json.error, data: json.data };
  }, url);
}

test.describe('Sett — góc quản trị #77: BFF không cookie -> 401', () => {
  test('3 BFF danh-muc mới không cookie trả 401', async ({ browser }) => {
    const context = await browser.newContext({ storageState: undefined });
    const page = await context.newPage();
    await page.goto('/dashboard-van-hanh');
    for (const url of ['/api/danh-muc/khoa', '/api/danh-muc/khu-benh', '/api/danh-muc/khu-theo-khoa']) {
      const r = await fetchBff(page, url);
      expect(r.status).toBe(401);
      expect(r.ok).toBe(false);
    }
    await context.close();
  });

  test('chưa login thì /dashboard-van-hanh chuyển về trang đăng nhập', async ({ browser }) => {
    const context = await browser.newContext({ storageState: undefined });
    const page = await context.newPage();
    await page.goto('/dashboard-van-hanh');
    await expect(page.getByRole('button', { name: 'Đăng nhập', exact: true })).toBeVisible();
    await context.close();
  });
});

test.describe('Sett — góc quản trị #77: BFF có cookie trả đúng số probe', () => {
  test.use({ storageState: AUTH_FILE });

  test('danh-muc/khoa 18 khoa, khu-benh 3 khu, khu-theo-khoa 4 quan hệ', async ({ page }) => {
    await page.goto('/dashboard-van-hanh');
    const khoa = await fetchBff(page, '/api/danh-muc/khoa');
    expect(khoa.status).toBe(200);
    expect(khoa.ok).toBe(true);
    expect(Array.isArray(khoa.data)).toBe(true);
    expect((khoa.data as unknown[]).length).toBe(18);
    const khu = await fetchBff(page, '/api/danh-muc/khu-benh');
    expect(khu.status).toBe(200);
    expect((khu.data as unknown[]).length).toBe(3);
    const rel = await fetchBff(page, '/api/danh-muc/khu-theo-khoa');
    expect(rel.status).toBe(200);
    expect((rel.data as unknown[]).length).toBe(4);
  });

  test('BFF tái dùng: 1 ca chờ / 1 BN nội trú / 4 lần 50đ / thuốc 43+36', async ({ page }) => {
    await page.goto('/dashboard-van-hanh');
    const reg = await fetchBff(page, '/api/sett/registration?rows=50&page=1');
    expect(reg.status).toBe(200);
    expect(((reg.data as { list?: unknown[] }).list ?? []).length).toBe(1);
    const inh = await fetchBff(page, '/api/sett/in-hos-patients');
    expect(inh.status).toBe(200);
    expect((inh.data as unknown[]).length).toBe(1);
    const rec = await fetchBff(page, '/api/sett/reg-record?kh=10000');
    expect(rec.status).toBe(200);
    const rows = rec.data as { ghf?: number; zlf?: number }[];
    expect(rows.length).toBe(4);
    const totalFee = rows.reduce((s, r) => s + (r.ghf ?? 0) + (r.zlf ?? 0), 0);
    expect(totalFee).toBe(50);
    const usage = await fetchBff(page, '/api/drug-usage?rows=1');
    expect(((usage.data as { total?: number }).total ?? 0)).toBe(43);
    const form = await fetchBff(page, '/api/drug-formulations?rows=1');
    expect(((form.data as { total?: number }).total ?? 0)).toBe(36);
  });

  test('UI góc quản trị: KPI đúng số + widget KS01 + thuốc hết hạn chưa có dữ liệu', async ({ page }) => {
    await page.goto('/dashboard-van-hanh');
    const admin = page.getByTestId('admin-ops-dashboard');
    await expect(admin).toBeVisible();
    await expect(admin.getByTestId('admin-kpi-waiting')).toContainText('1');
    await expect(admin.getByTestId('admin-kpi-inhos')).toContainText('1');
    await expect(admin.getByTestId('admin-kpi-reg-history')).toContainText('4 lần');
    await expect(admin.getByTestId('admin-kpi-reg-history')).toContainText('50');
    await expect(admin.getByTestId('admin-kpi-drugs')).toContainText('43 / 36');
    await expect(admin.getByTestId('admin-kpi-depts')).toContainText('18');
    const ks01 = admin.getByTestId('admin-dept-widget-KS01');
    await expect(ks01).toBeVisible();
    await expect(ks01).toContainText('Khoa Noi');
    await expect(admin.getByTestId('admin-longest-waiting')).toContainText('A Binh');
    await expect(admin.getByTestId('admin-drug-expiry')).toContainText('Chưa có dữ liệu');
    await expect(admin.getByTestId('admin-ops-limits')).toContainText('Không có doanh thu ngày');
    // Không tràn ngang desktop 1440x900.
    const overflow = await page.evaluate(() => {
      const de = document.documentElement;
      return de.scrollWidth - de.clientWidth;
    });
    expect(overflow).toBe(0);
  });
});
