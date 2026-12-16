import { expect, test } from '@playwright/test';

/**
 * E2E luồng chính làm được ở P1 hạn chế:
 * - Chưa đăng nhập -> vào trang shell bị đưa về /login (middleware rewrite).
 * - Sai mật khẩu -> báo đúng thông điệp .NET 40004 (CHỈ 1 lần sai trong toàn bộ
 *   suite này — tài khoản demo khóa sau 3 lần sai, xem task).
 * - Đúng mật khẩu (env MRQC_E2E_PASSWORD) -> vào dashboard, thấy dữ liệu thật
 *   (cách dùng thuốc) + banner BLOCKED-JWT + điều hướng các trang shell đều
 *   hiển thị trạng thái chặn đúng.
 * - /api/qc/patients khi đã login -> 503 BLOCKED-JWT (không danh sách giả).
 * - /api/connection-status khi đã login -> 200, 4 endpoint JWT đều blocked.
 */

const DEMO_USER = '000000';

test.describe('MRQC — login qua BFF', () => {
  test('chưa đăng nhập vào / thì thấy trang login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /MRQC — Kiểm soát chất lượng/i })).toBeVisible();
  });

  test('sai mật khẩu báo đúng thông điệp .NET', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill('sai-mat-khau-co-tinh');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Mật khẩu không đúng' })).toContainText(
      'Mật khẩu không đúng, vui lòng nhập lại',
    );
  });

  test('đúng mật khẩu vào được dashboard thật', async ({ page }) => {
    const password = process.env.MRQC_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env MRQC_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kiểm soát chất lượng/i })).toBeVisible();
    // dot-160: 5 endpoint trang chủ đã nối JWT dịch vụ — banner chỉ còn khi có endpoint lỗi thật.
    const banner = page.getByTestId('jwt-blocked-banner');
    if (await banner.count()) await expect(banner).toContainText('chưa kết nối được');
    await expect(page.getByTestId('connection-status')).toContainText(/Kết nối được|Chưa kết nối được/);
    // Dữ liệu thật: bảng cách dùng thuốc có dòng (AllowAnonymous).
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
  });
});

test.describe('MRQC — shell + trạng thái chặn (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    const password = process.env.MRQC_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env MRQC_E2E_PASSWORD — bỏ qua nhóm test đã login');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kiểm soát chất lượng/i })).toBeVisible();
  });

  test('điều hướng các trang shell đều hiển thị trạng thái chặn đúng', async ({ page }) => {
    const shells: { href: string; heading: RegExp; kind: string }[] = [
      { href: '/ho-so', heading: /Trung tâm kiểm soát chất lượng/, kind: 'BLOCKED-JWT' },
      { href: '/ho-so/cham-diem', heading: /Chấm điểm kiểm soát chất lượng/, kind: 'BLOCKED-NO-API' },
      { href: '/don-xin', heading: /Đơn xin bệnh án/, kind: 'BLOCKED-NO-API' },
      { href: '/tin-nhan', heading: /Tin nhắn kiểm soát chất lượng/, kind: 'BLOCKED-JWT' },
      { href: '/hang-muc', heading: /Bảo trì hạng mục kiểm soát chất lượng/, kind: 'BLOCKED-NO-API' },
      { href: '/nguoi-dung', heading: /Người dùng hệ thống/, kind: 'BLOCKED-JWT' },
      { href: '/cai-dat', heading: /Cài đặt hệ thống/, kind: 'BLOCKED-NO-API' },
      { href: '/thong-bao', heading: /Hộp tin nhắn/, kind: 'BLOCKED-JWT' },
    ];
    for (const s of shells) {
      await page.goto(s.href);
      await expect(page.getByRole('heading', { name: s.heading }).first()).toBeVisible();
      await expect(page.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', s.kind);
    }
  });

  test('tìm hồ sơ trả trạng thái chặn thật, không bảng giả', async ({ page }) => {
    await page.goto('/ho-so');
    await page.getByRole('button', { name: 'Tìm hồ sơ' }).click();
    await expect(page.getByTestId('patient-search-result')).toContainText('BLOCKED-JWT');
  });

  test('BFF /api/qc/patients trả 503 BLOCKED-JWT khi đã login', async ({ page }) => {
    // page.request KHÔNG gửi cookie phiên của browser context (đã debug live:
    // context có cookie ohis_next_session_mrqc, fetch trong page trả 200 nhưng
    // page.request trả 401) — nên gọi API bằng fetch trong page (giống browser thật).
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/patients');
      return { status: r.status, json: (await r.json()) as { kind: string } };
    });
    expect(status).toBe(503);
    expect(json.kind).toBe('BLOCKED-JWT');
  });

  test('BFF /api/connection-status probe 4 endpoint JWT đều blocked', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/connection-status');
      return { status: r.status, json: (await r.json()) as { ok: boolean; data: { id: string; blocked: boolean }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.data.map((d) => d.id).sort()).toEqual(['departments', 'menu', 'orgs', 'users']);
    expect(json.data.every((d) => d.blocked)).toBe(true);
  });
});
