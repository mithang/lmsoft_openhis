import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-41 — Danh sách ra viện #45 (web-sett).
 *
 * Dữ liệu thật đã biết (probe live 2026-12-12 ~17:26 ICT + verify dot-11):
 * - InHosPatientQuery paradata rỗng -> code 10000, đúng 1 dòng: zyh 01000,
 *   zybz "3" (đã xuất viện), cyrq 2024-10-24, ryrq 2024-10-16 16:28:56,
 *   zyts 8, bqmc "Khu 1 Khoa Noi", cw 01, xm 阿炳 (còn tiếng Trung, hiện
 *   thô), kh 10000, brxzmc "Tu chi tra", nl "25岁".
 * - Lọc zybz=3 client-side -> demo hiện đúng 1 dòng đã xuất viện.
 * - Bấm tên 1 dòng -> /tom-tat-nam-vien?zyh=01000, trang #7 tự điền + tự
 *   tra cứu (deep-link mới của dot-41 ở InHosSummary).
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (tests/e2e/.auth/dot41-auth.json — KHÔNG dùng
 * test-results/ vì Playwright xóa thư mục đó mỗi lần chạy test, bài học
 * dot-30). Chạy lại spec thì tái dùng phiên đã lưu (guard theo kích thước
 * file) — 0 login thêm. Script chụp ảnh tái dùng đúng file auth này —
 * KHÔNG login thêm. Không test sai mật khẩu.
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot41-auth.json';

test.describe.serial('Sett dot-41 — Danh sách ra viện #45', () => {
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

  test('chưa đăng nhập vào /danh-sach-ra-vien thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/danh-sach-ra-vien');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await ctx.close();
  });

  test('danh sách ra viện: hiện đúng 1 dòng thật đã xuất viện (zyh 01000)', async ({ page }) => {
    await page.goto('/danh-sach-ra-vien');
    const list = page.getByTestId('discharge-list');
    await expect(list).toBeVisible();
    // Tổng 1 BN nội trú trong dữ liệu, 1 BN đã xuất viện (mã zybz=3).
    await expect(list.getByText(/Tổng 1 BN nội trú trong dữ liệu, 1 BN đã xuất viện/)).toBeVisible();
    const row = list.locator('tbody tr').first();
    await expect(row.getByRole('link', { name: '阿炳' })).toBeVisible();
    await expect(row.getByText('01000')).toBeVisible();
    await expect(row.getByText('24/10/2024')).toBeVisible();
    await expect(row.getByText(/16\/10\/2024/)).toBeVisible();
    await expect(row.getByText('8 ngày')).toBeVisible();
    await expect(row.getByText('Khu 1 Khoa Noi')).toBeVisible();
    await expect(row.getByText(/Giường 01/)).toBeVisible();
    await expect(row.getByText('Tu chi tra')).toBeVisible();
    await expect(row.getByText('Đã xuất viện (mã 3)')).toBeVisible();
    // Ghi rõ giới hạn thật: snapshot + tên chưa dịch + công nợ chờ dòng tiền.
    await expect(page.getByText(/chưa phải danh sách “ra viện hôm nay”/)).toBeVisible();
    await expect(page.getByText(/chưa\s*dịch/)).toBeVisible();
    await expect(page.getByText(/công nợ ra viện vẫn chờ dòng tiền thật/)).toBeVisible();
  });

  test('bấm tên 1 dòng thì sang tóm tắt đợt nằm viện #7 và tự tra cứu', async ({ page }) => {
    await page.goto('/danh-sach-ra-vien');
    const list = page.getByTestId('discharge-list');
    await list.locator('tbody tr').first().getByRole('link', { name: '阿炳' }).click();
    await expect(page).toHaveURL(/\/tom-tat-nam-vien\?zyh=01000/);
    // Deep-link tự điền mã + tự tra cứu: ô nhập = 01000, thẻ tóm tắt hiện.
    await expect(page.getByLabel(/Số nội trú \(zyh\) hoặc số thẻ \(kh\)/)).toHaveValue('01000');
    await expect(page.getByText(/Đã xuất viện \(mã 3\)/).first()).toBeVisible();
    await expect(page.getByText('01000').first()).toBeVisible();
  });

  test('BFF /api/sett/in-hos-patients không tham số trả đúng 1 dòng zybz=3', async ({ page }) => {
    // LƯU Ý HARNESS (sett.spec.ts:16, pwa-offline.spec.ts:44): Playwright 1.55
    // page.request KHÔNG tự gắn cookie session của browser context — test API
    // đã login phải dùng fetch() trong page.evaluate (giống trình duyệt thật).
    await page.goto('/danh-sach-ra-vien');
    const json = await page.evaluate(async () => {
      const res = await fetch('/api/sett/in-hos-patients');
      return {
        status: res.status,
        body: (await res.json()) as { ok: boolean; data: Record<string, unknown>[] },
      };
    });
    expect(json.status).toBe(200);
    expect(json.body.ok).toBe(true);
    expect(json.body.data).toHaveLength(1);
    expect(json.body.data[0].zyh).toBe('01000');
    expect(String(json.body.data[0].zybz)).toBe('3');
  });

  test('BFF /api/sett/in-hos-patients không login thì 401', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const res = await ctx.request.get('/api/sett/in-hos-patients');
    expect(res.status()).toBe(401);
    await ctx.close();
  });
});
