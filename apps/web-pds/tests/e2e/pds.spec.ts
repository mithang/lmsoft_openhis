import { expect, test } from '@playwright/test';

/**
 * E2E luồng chính làm được ở đợt 3 hạn chế (portal PDS):
 * - Chưa đăng nhập -> vào trang shell bị đưa về /login (middleware rewrite).
 * - Đúng mật khẩu (env PDS_E2E_PASSWORD) -> vào dashboard, thấy dữ liệu thật
 *   (cách dùng thuốc) + banner BLOCKED-JWT + điều hướng các trang shell đều
 *   hiển thị trạng thái chặn đúng.
 * - /api/pds/inventory khi đã login -> 503 BLOCKED-NO-API (không số tồn giả).
 * - /api/pds/dispense khi đã login -> 503 BLOCKED-JWT (token Sett.API).
 * - /api/connection-status khi đã login -> 200, 4 endpoint JWT đều blocked.
 *   LƯU Ý HARNESS: Playwright 1.55 `page.request`/`context.request` KHÔNG tự
 *   gắn cookie của browser context — các test API đã login phải gắn header
 *   `Cookie` tường minh lấy từ `context.cookies()` (xem web-mrqc
 *   mrqc.spec.ts:84-87, web-or or.spec.ts). Đây là giới hạn của harness,
 *   không phải lỗi BFF (curl + fetch trong trang đều trả đúng với cùng phiên).
 *
 * KHÔNG test sai mật khẩu: đã có 2 lần sai mật khẩu tích lũy ở P1 — lần thứ 3
 * khóa tài khoản demo 000000. Thông điệp 40004 đã verify live ở Phase 0/P1
 * qua cùng đường CheckPwd (AppId khác nhau, cùng BaseAPI).
 */

const DEMO_USER = '000000';

test.describe('PDS — login qua BFF', () => {
  test('chưa đăng nhập vào / thì thấy trang login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /PDS — Hệ thống dược/i })).toBeVisible();
  });

  test('đúng mật khẩu vào được dashboard thật', async ({ page }) => {
    const password = process.env.PDS_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env PDS_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Hệ thống dược/i })).toBeVisible();
    await expect(page.getByTestId('jwt-blocked-banner')).toContainText('BLOCKED-JWT');
    await expect(page.getByTestId('connection-status')).toContainText('Chưa kết nối được');
    // Dữ liệu thật: bảng cách dùng thuốc có dòng (AllowAnonymous).
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
    // Bảng cảnh báo thuốc + phát thuốc hôm nay: khung Willow có mặt, không thuốc giả.
    await expect(page.getByRole('heading', { name: 'Cảnh báo thuốc + phát thuốc hôm nay' })).toBeVisible();
  });
});

test.describe('PDS — shell + trạng thái chặn (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    const password = process.env.PDS_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env PDS_E2E_PASSWORD — bỏ qua nhóm test đã login');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Hệ thống dược/i })).toBeVisible();
  });

  test('điều hướng các trang shell đều hiển thị trạng thái chặn đúng', async ({ page }) => {
    const shells: { href: string; heading: RegExp; kind: string }[] = [
      { href: '/nhap-kho', heading: /Nhập kho thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/mua-thuoc', heading: /Mua thuốc \/ Đặt hàng/, kind: 'BLOCKED-NO-API' },
      { href: '/don-hang', heading: /Đơn hàng \/ Yêu cầu/, kind: 'BLOCKED-NO-API' },
      { href: '/chung-tu-nhap-xuat', heading: /Chứng từ nhập \/ xuất/, kind: 'BLOCKED-NO-API' },
      { href: '/xuat-kho', heading: /Xuất kho trực tiếp/, kind: 'BLOCKED-NO-API' },
      { href: '/cap-phat-khoa', heading: /Cấp phát cho khoa/, kind: 'BLOCKED-NO-API' },
      { href: '/chuyen-kho', heading: /Chuyển kho/, kind: 'BLOCKED-NO-API' },
      { href: '/tra-nha-cung-cap', heading: /Trả hàng nhà cung cấp/, kind: 'BLOCKED-NO-API' },
      { href: '/tra-kho', heading: /Trả lại kho/, kind: 'BLOCKED-NO-API' },
      { href: '/phat-thuoc-ngoai-tru', heading: /Phát thuốc ngoại trú/, kind: 'BLOCKED-JWT' },
      { href: '/phat-thuoc-noi-tru', heading: /Phát thuốc nội trú/, kind: 'BLOCKED-NO-API' },
      { href: '/linh-thuoc', heading: /Yêu cầu lĩnh thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/duoc-khoa', heading: /Dược khoa \/ Kho thuốc khoa/, kind: 'BLOCKED-NO-API' },
      { href: '/quay-thuoc', heading: /Quầy thuốc \/ Cửa sổ phát/, kind: 'BLOCKED-NO-API' },
      { href: '/ton-kho', heading: /Tồn kho thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/kiem-ke', heading: /Kiểm kê kho/, kind: 'BLOCKED-NO-API' },
      { href: '/tra-cuu-ton-kho', heading: /Tra cứu tồn kho/, kind: 'BLOCKED-NO-API' },
      { href: '/thuoc-qua-han', heading: /Thuốc quá hạn/, kind: 'BLOCKED-NO-API' },
      { href: '/thuoc-sap-het-han', heading: /Thuốc sắp hết hạn/, kind: 'BLOCKED-NO-API' },
      { href: '/duyet-gia', heading: /Duyệt điều chỉnh giá/, kind: 'BLOCKED-NO-API' },
      { href: '/danh-muc-thuoc', heading: /Danh mục thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/danh-muc-he-thong', heading: /Danh mục thuốc hệ thống/, kind: 'BLOCKED-NO-API' },
      { href: '/tu-dien', heading: /Từ điển dùng chung/, kind: 'BLOCKED-NO-API' },
      { href: '/khang-sinh', heading: /Phân loại kháng sinh/, kind: 'BLOCKED-NO-API' },
      { href: '/kho-duoc', heading: /Kho dược/, kind: 'BLOCKED-NO-API' },
      { href: '/phuong-thuc-xuat-nhap', heading: /Phương thức xuất \/ nhập/, kind: 'BLOCKED-NO-API' },
      { href: '/bao-cao', heading: /Báo cáo dược/, kind: 'BLOCKED-NO-API' },
      { href: '/he-thong', heading: /Quản trị hệ thống/, kind: 'BLOCKED-JWT' },
    ];
    for (const s of shells) {
      await page.goto(s.href);
      await expect(page.getByRole('heading', { name: s.heading }).first()).toBeVisible();
      await expect(page.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', s.kind);
    }
  });

  test('tra cứu tồn kho trả trạng thái chặn thật, không bảng giả', async ({ page }) => {
    await page.goto('/ton-kho');
    await page.getByRole('button', { name: 'Tra cứu tồn kho' }).click();
    await expect(page.getByTestId('drug-search-result')).toContainText('BLOCKED-NO-API');
  });

  test('form lưu yêu cầu lĩnh thuốc bị chặn hiện đúng trạng thái, không lưu giả', async ({ page }) => {
    await page.goto('/linh-thuoc');
    await page.getByLabel('Số đơn lĩnh (sldh)').fill('SL00000001');
    await page.getByRole('button', { name: 'Tìm đơn lĩnh thuốc' }).click();
    await expect(page.getByTestId('blocked-action-result')).toContainText('BLOCKED-NO-API');
  });

  test('/api/pds/inventory khi đã login trả 503 BLOCKED-NO-API', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session');
    const res = await page.request.get('/api/pds/inventory?ypCode=TEST', {
      headers: { Cookie: `ohis_next_session=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(503);
    const json = (await res.json()) as { kind: string };
    expect(json.kind).toBe('BLOCKED-NO-API');
  });

  test('/api/pds/dispense khi đã login trả 503 BLOCKED-JWT', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session');
    const res = await page.request.get('/api/pds/dispense?cfh=TEST', {
      headers: { Cookie: `ohis_next_session=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(503);
    const json = (await res.json()) as { kind: string };
    expect(json.kind).toBe('BLOCKED-JWT');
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
