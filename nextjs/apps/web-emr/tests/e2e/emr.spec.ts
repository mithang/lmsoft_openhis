import { expect, test } from '@playwright/test';

/**
 * E2E luồng chính làm được ở đợt 3 hạn chế (portal EMR):
 * - Chưa đăng nhập -> vào trang shell bị đưa về /login (middleware rewrite).
 * - Đúng mật khẩu (env EMR_E2E_PASSWORD) -> vào dashboard, thấy dữ liệu thật
 *   (cách dùng thuốc) + banner BLOCKED-JWT + điều hướng các trang shell đều
 *   hiển thị trạng thái chặn đúng.
 * - /api/emr/patients khi đã login -> 503 BLOCKED-NO-API (không danh sách giả).
 * - /api/menu khi đã login -> 200, đúng 17 node thật (dot-54 #59, GetMenuListbyAppId).
 * - /api/connection-status khi đã login -> 200, 4 endpoint JWT đều blocked.
 *   LƯU Ý HARNESS (đã chứng minh bằng debug spec ở đợt 2): Playwright 1.55
 *   `page.request`/`context.request` KHÔNG tự gắn cookie của browser context
 *   (cookie `ohis_next_session` có trong context nhưng request vẫn 401) —
 *   các test API đã login phải gắn header `Cookie` tường minh lấy từ
 *   `context.cookies()`; fetch trong trang thì gửi cookie bình thường. Đây là
 *   giới hạn của harness, không phải lỗi BFF (curl + fetch trong trang đều
 *   trả đúng 503/200 với cùng phiên).
 *
 * KHÔNG test sai mật khẩu: đã có 2 lần sai mật khẩu tích lũy ở P1 — lần thứ 3
 * khóa tài khoản demo 000000. Thông điệp 40004 đã verify live ở Phase 0/P1
 * qua cùng đường CheckPwd (AppId khác nhau, cùng BaseAPI).
 */

const DEMO_USER = '000000';

test.describe('EMR — login qua BFF', () => {
  test('chưa đăng nhập vào / thì thấy trang login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /EMR — Bệnh án điện tử/i })).toBeVisible();
  });

  test('đúng mật khẩu vào được dashboard thật', async ({ page }) => {
    const password = process.env.EMR_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env EMR_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Bệnh án điện tử/i })).toBeVisible();
    // dot-160: 5 endpoint trang chủ đã nối JWT dịch vụ — banner chỉ còn khi có endpoint lỗi thật.
    const banner = page.getByTestId('jwt-blocked-banner');
    if (await banner.count()) await expect(banner).toContainText('chưa kết nối được');
    await expect(page.getByTestId('connection-status')).toContainText(/Kết nối được|Chưa kết nối được/);
    // Dữ liệu thật: bảng cách dùng thuốc có dòng (AllowAnonymous).
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
    // Bảng bệnh án hôm nay: khung chart review có mặt, không bệnh án giả.
    await expect(page.getByRole('heading', { name: 'Bảng bệnh án hôm nay' })).toBeVisible();
  });
});

test.describe('EMR — shell + trạng thái chặn (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    const password = process.env.EMR_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env EMR_E2E_PASSWORD — bỏ qua nhóm test đã login');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Bệnh án điện tử/i })).toBeVisible();
  });

  test('điều hướng các trang shell đều hiển thị trạng thái chặn đúng', async ({ page }) => {
    const shells: { href: string; heading: RegExp; kind: string }[] = [
      { href: '/benh-an', heading: /Bệnh nhân \/ Bệnh án/, kind: 'BLOCKED-NO-API' },
      { href: '/benh-an/trang-bia', heading: /Trang bìa bệnh án/, kind: 'BLOCKED-NO-API' },
      { href: '/benh-an/chan-doan', heading: /Chẩn đoán/, kind: 'BLOCKED-NO-API' },
      { href: '/benh-an/phau-thuat', heading: /Phẫu thuật/, kind: 'BLOCKED-NO-API' },
      { href: '/benh-an/lich-su', heading: /Bệnh án lịch sử/, kind: 'BLOCKED-NO-API' },
      { href: '/benh-an/nop-duyet', heading: /Nộp duyệt bệnh án/, kind: 'BLOCKED-NO-API' },
      { href: '/ghi-chep', heading: /Ghi chép lâm sàng/, kind: 'BLOCKED-NO-API' },
      { href: '/ghi-chep/soan-thao', heading: /Soạn ghi chép lâm sàng/, kind: 'HARD-BAN' },
      { href: '/ghi-chep/xem-truoc', heading: /Xem trước ghi chép/, kind: 'BLOCKED-NO-API' },
      { href: '/ghi-chep/y-lenh', heading: /Y lệnh/, kind: 'BLOCKED-NO-API' },
      { href: '/dieu-duong', heading: /Hồ sơ điều dưỡng/, kind: 'BLOCKED-NO-API' },
      { href: '/benh-an-ngoai-tru', heading: /Bệnh án ngoại trú/, kind: 'BLOCKED-NO-API' },
      { href: '/quan-ly-benh-an', heading: /Quản lý bệnh án/, kind: 'BLOCKED-NO-API' },
      { href: '/quan-ly-benh-an/xem', heading: /Tab từ dòng \/ chẩn đoán/, kind: 'BLOCKED-NO-API' },
      { href: '/benh-an/cau-truc/them', heading: /Thêm bảng cấu trúc/, kind: 'BLOCKED-NO-API' },
      { href: '/mau-benh-an/cau-hinh', heading: /Cấu hình mẫu bệnh án/, kind: 'HARD-BAN' },
      { href: '/quy-tac', heading: /Quy tắc bệnh án/, kind: 'BLOCKED-NO-API' },
      { href: '/bao-cao', heading: /Báo cáo bệnh án/, kind: 'BLOCKED-NO-API' },
      { href: '/mau-benh-an', heading: /Mẫu bệnh án/, kind: 'HARD-BAN' },
      { href: '/danh-muc', heading: /Danh mục dùng chung/, kind: 'BLOCKED-NO-API' },
      { href: '/cau-hinh', heading: /Cấu hình hệ thống/, kind: 'BLOCKED-NO-API' },
      { href: '/nguoi-dung', heading: /Người dùng hệ thống/, kind: 'BLOCKED-JWT' },
      { href: '/vai-tro', heading: /Vai trò/, kind: 'BLOCKED-JWT' },
      { href: '/module', heading: /Module hệ thống/, kind: 'BLOCKED-JWT' },
      { href: '/nhat-ky', heading: /Nhật ký hệ thống/, kind: 'BLOCKED-NO-API' },
    ];
    for (const s of shells) {
      await page.goto(s.href);
      await expect(page.getByRole('heading', { name: s.heading }).first()).toBeVisible();
      await expect(page.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', s.kind);
    }
  });

  test('tìm bệnh nhân trả trạng thái chặn thật, không bảng giả', async ({ page }) => {
    await page.goto('/benh-an');
    await page.getByRole('button', { name: 'Tìm bệnh nhân' }).click();
    await expect(page.getByTestId('patient-search-result')).toContainText('BLOCKED-NO-API');
  });

  test('form lưu trang bìa bị chặn hiện đúng trạng thái, không lưu giả', async ({ page }) => {
    await page.goto('/benh-an/trang-bia/soan');
    await page.getByLabel('Số nhập viện (zyh)').fill('00000001');
    await page.getByRole('button', { name: 'Lưu trang bìa' }).click();
    await expect(page.getByTestId('blocked-action-result')).toContainText('BLOCKED-NO-API');
  });

  test('form thêm bảng cấu trúc bị chặn hiện đúng trạng thái, không lưu giả', async ({ page }) => {
    await page.goto('/benh-an/cau-truc/them');
    await page.getByLabel('Tên bảng (tiếng Anh) *').fill('TestTable');
    await page.getByLabel('Tên bảng *').fill('Bảng kiểm tra');
    await page.getByRole('button', { name: 'Lưu bảng cấu trúc' }).click();
    await expect(page.getByTestId('blocked-action-result')).toContainText('BLOCKED-NO-API');
  });

  test('form nộp duyệt bệnh án bị chặn hiện đúng trạng thái, không nộp giả', async ({ page }) => {
    await page.goto('/benh-an/nop-duyet');
    await page.getByLabel('Số nhập viện (zyh)').fill('00000001');
    await page.getByRole('button', { name: 'Nộp bệnh án' }).click();
    await expect(page.getByTestId('blocked-action-result')).toContainText('BLOCKED-NO-API');
  });

  test('/api/emr/patients khi đã login trả 503 BLOCKED-NO-API', async ({ page, context }) => {
    // Playwright 1.55: page.request KHÔNG tự gắn cookie của browser context
    // (đã chứng minh ở đợt 2: cookie ohis_next_session có trong context nhưng
    // request vẫn 401; gắn header Cookie tường minh hoặc fetch trong trang thì
    // 503 đúng). Gắn cookie tường minh — vẫn gọi đúng API thật với phiên thật.
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session');
    const res = await page.request.get('/api/emr/patients?zyh=00000001', {
      headers: { Cookie: `ohis_next_session=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(503);
    const json = (await res.json()) as { kind: string };
    expect(json.kind).toBe('BLOCKED-NO-API');
  });

  test('/api/menu khi đã login trả 200, đúng 17 node thật (dot-54 #59)', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session');
    const res = await page.request.get('/api/menu', {
      headers: { Cookie: `ohis_next_session=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { ok: boolean; data: { nodes: unknown[]; total: number; appId: string } };
    expect(json.ok).toBe(true);
    expect(json.data.total).toBe(17);
    expect(json.data.appId).toBe('EMR');
    expect(json.data.nodes).toHaveLength(17);
  });

  test('/api/connection-status khi đã login trả 200, 4 endpoint JWT đều blocked', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session');
    const res = await page.request.get('/api/connection-status', {
      headers: { Cookie: `ohis_next_session=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { ok: boolean; data: { blocked: boolean }[] };
    expect(json.ok).toBe(true);
    expect(json.data).toHaveLength(4);
    expect(json.data.every((d) => d.blocked)).toBe(true);
  });
});

test.describe('EMR — API chặn khi chưa login', () => {
  test('/api/emr/patients chưa login trả 401', async ({ page }) => {
    const res = await page.request.get('/api/emr/patients?zyh=00000001');
    expect(res.status()).toBe(401);
  });

  test('/api/connection-status chưa login trả 401', async ({ page }) => {
    const res = await page.request.get('/api/connection-status');
    expect(res.status()).toBe(401);
  });

  test('/api/menu chưa login trả 401', async ({ page }) => {
    const res = await page.request.get('/api/menu');
    expect(res.status()).toBe(401);
  });
});
