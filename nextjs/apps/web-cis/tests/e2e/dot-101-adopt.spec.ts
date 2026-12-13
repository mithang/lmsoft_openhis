import { expect, test } from '@playwright/test';

/**
 * Hồi quy UALogin dot-87 (adopt qua SSO) cho trang mới dot-101 — KHÔNG nằm
 * trong suite E2E mặc định (chỉ chạy bằng config /tmp/dot101-adopt.config.ts).
 * Luồng: login form SSO .NET 127.0.0.1:5208 (1 lần đúng duy nhất, mật khẩu
 * gốc qua env CIS_E2E_PASSWORD — KHÔNG test sai mật khẩu) → mở deep link
 * /danh-sach-noi-tru/y-lenh ở staging 3630 → adopt phải mint session BFF,
 * URL giữ nguyên deep link, /api/auth/session 200 userCode 000000.
 * Ngân sách: 1 lần đúng ở đây (xem báo cáo §7 về tổng số login vòng này).
 */
const SSO_URL = 'http://127.0.0.1:5208';
const password = process.env.CIS_E2E_PASSWORD;

test.describe('dot-101 hồi quy UALogin adopt (dot-87)', () => {
  test.skip(!password, 'Thiếu env CIS_E2E_PASSWORD — bỏ qua hồi quy adopt');

  test('login SSO 1 lần → deep link y-lenh giữ nguyên, đã login', async ({ page }) => {
    await page.goto(`${SSO_URL}/Login/Index`);
    await page.locator('#txt_account').fill('000000');
    await page.locator('#txt_password').fill(password!);
    await page.locator('#login_button').click();
    // Chờ redirect thật về /Home/Index (login SSO là AJAX CheckLogin rồi
    // mới redirect bằng JS — KHÔNG assert regex lỏng /5208\// vì nó khớp
    // ngay cả khi còn ở /Login/Index, làm test chạy tiếp trước khi login
    // xong → adopt thiếu cookie SSO và fail giả — bẫy gặp ở lần chạy 1).
    await expect(page).toHaveURL(/\/Home\/Index/);
    await page.goto('/danh-sach-noi-tru/y-lenh');
    await expect(page).toHaveURL(/\/danh-sach-noi-tru\/y-lenh$/);
    await expect(page.getByRole('heading', { name: 'Y lệnh nội trú' })).toBeVisible();
    // Kiểm tra session BẰNG fetch trong trang (dùng đúng cookie trình
    // duyệt): page.request KHÔNG tự gắn cookie của browser context nên
    // trả 401 giả — bẫy harness đã ghi ở dot-76.
    const session = await page.evaluate(async () => {
      const r = await fetch('/api/auth/session');
      return { status: r.status, body: (await r.json()) as { ok: boolean; user?: { userCode: string } } };
    });
    expect(session.status).toBe(200);
    expect(session.body.ok).toBe(true);
    expect(session.body.user?.userCode).toBe('000000');
  });
});
