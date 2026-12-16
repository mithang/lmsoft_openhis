import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-39 — Tra cứu cách dùng thuốc #44 ở EMR (điều dưỡng).
 *
 * Tái dùng mẫu dot-17 (CIS/PDS): BFF EMR riêng /api/drug-usage +
 * /api/drug-formulations, 43 cách dùng + 36 dạng bào chế thật từ BaseAPI
 * AllowAnonymous; lọc yplx client-side (service gốc bỏ qua yplx khi không
 * kèm `code` nên BFF phải tự lọc — bài học dot-17).
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (tests/e2e/.auth/dot39-auth.json — KHÔNG dùng
 * test-results/ vì Playwright xóa thư mục đó mỗi lần chạy test, bài học
 * dot-30). Chạy lại spec / script chụp ảnh thì tái dùng phiên đã lưu
 * (guard theo kích thước file) — 0 login thêm. Không test sai mật khẩu.
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot39-auth.json';

test.describe.serial('EMR dot-39 — Tra cứu cách dùng thuốc #44', () => {
  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('tests/e2e/.auth', { recursive: true });
    // Tái dùng phiên đã lưu (chạy lại spec / script chụp ảnh) — 0 login thêm.
    if (fs.existsSync(AUTH_STATE) && fs.statSync(AUTH_STATE).size > 100) return;
    const password = process.env.EMR_E2E_PASSWORD;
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
    await expect(page.getByRole('heading', { name: /Tổng quan — Bệnh án điện tử/i })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('chưa đăng nhập vào /tra-cuu-cach-dung-thuoc thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/tra-cuu-cach-dung-thuoc');
    await expect(page.getByRole('heading', { name: /EMR — Bệnh án điện tử/i })).toBeVisible();
    await ctx.close();
  });

  test('trang tra cứu hiện 43 cách dùng + 36 dạng bào chế thật, ghi rõ phạm vi từ điển', async ({ page }) => {
    await page.goto('/tra-cuu-cach-dung-thuoc');
    await expect(page.getByRole('heading', { name: 'Tra cứu cách dùng thuốc' })).toBeVisible();
    await expect(page.getByText('không phải đơn thuốc của một bệnh nhân')).toBeVisible();
    await expect(page.getByText('không có cảnh báo tương tác thuốc')).toBeVisible();
    await expect(page.getByText('Tổng 43 cách dùng')).toBeVisible();
    await expect(page.getByText('Tổng 36 dạng bào chế')).toBeVisible();
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
    await expect(page.getByTestId('drug-usage-row').first()).toBeVisible();
  });

  test('tìm "Sac truoc" trả đúng 1 cách dùng; lọc đông y trả 13 cách dùng', async ({ page }) => {
    await page.goto('/tra-cuu-cach-dung-thuoc');
    await expect(page.getByText('Tổng 43 cách dùng')).toBeVisible();
    await page.getByLabel('Từ khóa (tên / mã / mã PY)').fill('Sac truoc');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(page.getByText('Tổng 1 cách dùng')).toBeVisible();
    await expect(page.getByTestId('drug-usage-row')).toHaveText('00001');
    // Xóa từ khóa rồi lọc đông y (yplx=2): 13 dòng — lọc giữ từ khóa nên
    // phải xóa "Sac truoc" trước, nếu không tổng vẫn là 1.
    await page.getByLabel('Từ khóa (tên / mã / mã PY)').fill('');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(page.getByText('Tổng 43 cách dùng')).toBeVisible();
    await page.getByRole('button', { name: 'Thuốc đông y (yplx=2)' }).click();
    await expect(page.getByText('Tổng 13 cách dùng')).toBeVisible();
  });

  test('bấm Chép mã chép yfCode vào ô "Mã đã chép" (copy client-side, không ghi DB)', async ({ page }) => {
    await page.goto('/tra-cuu-cach-dung-thuoc');
    await page.getByLabel('Từ khóa (tên / mã / mã PY)').fill('Sac truoc');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(page.getByTestId('drug-usage-row')).toHaveText('00001');
    await page.getByRole('button', { name: 'Chép mã 00001' }).click();
    await expect(page.getByTestId('copied-yfcode')).toHaveValue('00001');
    await expect(page.getByRole('button', { name: 'Đã chép' })).toBeVisible();
  });

  test('/dieu-duong có link nổi bật sang trang tra cứu cách dùng thuốc', async ({ page }) => {
    await page.goto('/dieu-duong');
    await expect(page.getByRole('heading', { name: 'Hồ sơ điều dưỡng' }).first()).toBeVisible();
    await page.getByRole('link', { name: 'Mở tra cứu cách dùng thuốc' }).click();
    await expect(page.getByRole('heading', { name: 'Tra cứu cách dùng thuốc' })).toBeVisible();
    await expect(page.getByText('Tổng 43 cách dùng')).toBeVisible();
  });

  test('/api/drug-usage?yplx=2 trả 13 dòng; /api/drug-formulations?yplx=2 trả 1 dạng (jxCode 33)', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_emr');
    const headers = { Cookie: `ohis_next_session_emr=${session?.value ?? ''}` };
    const uRes = await page.request.get('/api/drug-usage?yplx=2&rows=50', { headers });
    expect(uRes.status()).toBe(200);
    const uJson = (await uRes.json()) as { ok: boolean; pagedByBff: boolean; data: { total: number } };
    expect(uJson.ok).toBe(true);
    expect(uJson.pagedByBff).toBe(true);
    expect(uJson.data.total).toBe(13);
    const fRes = await page.request.get('/api/drug-formulations?yplx=2&rows=50', { headers });
    expect(fRes.status()).toBe(200);
    const fJson = (await fRes.json()) as { ok: boolean; pagedByBff: boolean; data: { total: number; rows: { jxCode: string; yfNames: (string | null)[] }[] } };
    expect(fJson.ok).toBe(true);
    expect(fJson.pagedByBff).toBe(true);
    expect(fJson.data.total).toBe(1);
    expect(fJson.data.rows[0].jxCode).toBe('33');
    expect(fJson.data.rows[0].yfNames).toContain('Sac truoc');
  });

  test('/api/drug-usage không login trả 401', async ({ page }) => {
    const res = await page.request.get('/api/drug-usage');
    expect(res.status()).toBe(401);
  });
});
