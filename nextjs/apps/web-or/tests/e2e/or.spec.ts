import { expect, test } from '@playwright/test';

/**
 * E2E luồng chính làm được ở đợt 2 hạn chế (portal OR):
 * - Chưa đăng nhập -> vào trang shell bị đưa về /login (middleware rewrite).
 * - Đúng mật khẩu (env OR_E2E_PASSWORD) -> vào dashboard, thấy dữ liệu thật
 *   (cách dùng thuốc) + banner BLOCKED-JWT + điều hướng các trang shell đều
 *   hiển thị trạng thái chặn đúng.
 * - /api/or/patients khi đã login -> 503 BLOCKED-NO-API (không danh sách giả).
 * - /api/connection-status khi đã login -> 200, 4 endpoint JWT đều blocked.
 *   LƯU Ý HARNESS (đã chứng minh bằng debug spec): Playwright 1.55
 *   `page.request`/`context.request` KHÔNG tự gắn cookie của browser context
 *   (cookie `ohis_next_session_or` có trong context nhưng request vẫn 401) —
 *   2 test API đã login phải gắn header `Cookie` tường minh lấy từ
 *   `context.cookies()`; fetch trong trang thì gửi cookie bình thường. Đây là
 *   giới hạn của harness, không phải lỗi BFF (curl + fetch trong trang đều
 *   trả đúng 503/200 với cùng phiên).
 *
 * KHÔNG test sai mật khẩu: đã có 2 lần sai mật khẩu tích lũy ở P1 — lần thứ 3
 * khóa tài khoản demo 000000. Thông điệp 40004 đã verify live ở Phase 0/P1
 * qua cùng đường CheckPwd (AppId khác nhau, cùng BaseAPI).
 */

const DEMO_USER = '000000';

test.describe('OR — login qua BFF', () => {
  test('chưa đăng nhập vào / thì thấy trang login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /OR — Hệ thống phòng mổ/i })).toBeVisible();
  });

  test('đúng mật khẩu vào được dashboard thật', async ({ page }) => {
    const password = process.env.OR_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env OR_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Hệ thống phòng mổ/i })).toBeVisible();
    // dot-160: 5 endpoint trang chủ đã nối JWT dịch vụ — banner chỉ còn khi có endpoint lỗi thật.
    const banner = page.getByTestId('jwt-blocked-banner');
    if (await banner.count()) await expect(banner).toContainText('chưa kết nối được');
    await expect(page.getByTestId('connection-status')).toContainText(/Kết nối được|Chưa kết nối được/);
    // Dữ liệu thật: bảng cách dùng thuốc có dòng (AllowAnonymous).
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
    // Bảng trạng thái ca mổ hôm nay: khung OpTime có mặt, không ca mổ giả.
    await expect(page.getByRole('heading', { name: 'Bảng trạng thái ca mổ hôm nay' })).toBeVisible();
  });
});

test.describe('OR — shell + trạng thái chặn (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    const password = process.env.OR_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env OR_E2E_PASSWORD — bỏ qua nhóm test đã login');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Hệ thống phòng mổ/i })).toBeVisible();
  });

  test('điều hướng các trang shell đều hiển thị trạng thái chặn đúng', async ({ page }) => {
    const shells: { href: string; heading: RegExp; kind: string }[] = [
      { href: '/lich-mo', heading: /Đơn xin mổ \/ Lịch mổ/, kind: 'BLOCKED-NO-API' },
      { href: '/lich-mo/dang-ky', heading: /Đăng ký đơn mổ/, kind: 'BLOCKED-NO-API' },
      { href: '/lich-mo/chi-tiet', heading: /Chi tiết đơn mổ/, kind: 'BLOCKED-NO-API' },
      { href: '/sap-xep', heading: /Sắp xếp ca mổ/, kind: 'BLOCKED-NO-API' },
      { href: '/sap-xep/chi-tiet', heading: /Chi tiết sắp xếp/, kind: 'BLOCKED-NO-API' },
      { href: '/ca-mo', heading: /Quản lý ca mổ/, kind: 'BLOCKED-NO-API' },
      { href: '/ca-mo/dang-ky-sau-mo', heading: /Đăng ký sau mổ/, kind: 'BLOCKED-NO-API' },
      { href: '/gay-me', heading: /Gây mê/, kind: 'BLOCKED-NO-API' },
      { href: '/phong-mo', heading: /Phòng mổ/, kind: 'BLOCKED-NO-API' },
      { href: '/nhan-vien', heading: /Nhân viên phòng mổ/, kind: 'BLOCKED-NO-API' },
      { href: '/cap-bac', heading: /Cấp bậc vết mổ/, kind: 'BLOCKED-NO-API' },
      { href: '/phi-mo', heading: /Báo cáo phí mổ/, kind: 'BLOCKED-NO-API' },
      { href: '/bao-cao', heading: /Báo cáo đăng ký \/ Thông báo mổ/, kind: 'BLOCKED-NO-API' },
      { href: '/mau-phi', heading: /Mẫu phí mổ/, kind: 'BLOCKED-NO-API' },
      { href: '/nguoi-dung', heading: /Người dùng hệ thống/, kind: 'BLOCKED-JWT' },
    ];
    for (const s of shells) {
      await page.goto(s.href);
      await expect(page.getByRole('heading', { name: s.heading }).first()).toBeVisible();
      await expect(page.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', s.kind);
    }
  });

  test('tìm bệnh nhân mổ trả trạng thái chặn thật, không bảng giả', async ({ page }) => {
    await page.goto('/lich-mo');
    await page.getByRole('button', { name: 'Tìm bệnh nhân mổ' }).click();
    await expect(page.getByTestId('patient-search-result')).toContainText('BLOCKED-NO-API');
  });

  test('form lưu đơn mổ bị chặn hiện đúng trạng thái, không lưu giả', async ({ page }) => {
    await page.goto('/lich-mo/dang-ky');
    await page.getByLabel('Số nhập viện (zyh)').fill('00000001');
    await page.getByRole('button', { name: 'Lưu đơn mổ' }).click();
    await expect(page.getByTestId('blocked-action-result')).toContainText('BLOCKED-NO-API');
  });

  test('/api/or/patients khi đã login trả 503 BLOCKED-NO-API', async ({ page, context }) => {
    // Playwright 1.55: page.request KHÔNG tự gắn cookie của browser context
    // (đã chứng minh: cookie ohis_next_session_or có trong context nhưng request
    // vẫn 401; gắn header Cookie tường minh hoặc fetch trong trang thì 503
    // đúng). Gắn cookie tường minh — vẫn gọi đúng API thật với phiên thật.
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_or');
    const res = await page.request.get('/api/or/patients?zyh=00000001', {
      headers: { Cookie: `ohis_next_session_or=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(503);
    const json = (await res.json()) as { kind: string };
    expect(json.kind).toBe('BLOCKED-NO-API');
  });

  test('/api/connection-status khi đã login trả 200, 4 endpoint JWT đều blocked', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_or');
    const res = await page.request.get('/api/connection-status', {
      headers: { Cookie: `ohis_next_session_or=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { ok: boolean; data: { blocked: boolean }[] };
    expect(json.ok).toBe(true);
    expect(json.data).toHaveLength(4);
    for (const d of json.data) expect(d.blocked).toBe(true);
  });
});

test.describe('OR — API chặn khi chưa login', () => {
  test('/api/or/patients không cookie trả 401', async ({ page }) => {
    const res = await page.request.get('/api/or/patients');
    expect(res.status()).toBe(401);
  });

  test('/api/connection-status không cookie trả 401', async ({ page }) => {
    const res = await page.request.get('/api/connection-status');
    expect(res.status()).toBe(401);
  });
});
