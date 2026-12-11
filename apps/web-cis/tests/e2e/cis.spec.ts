import { expect, test } from '@playwright/test';

/**
 * E2E luồng chính làm được ở đợt 4 hạn chế (portal CIS):
 * - Chưa đăng nhập -> vào trang shell bị đưa về /login (middleware rewrite).
 * - Đúng mật khẩu (env CIS_E2E_PASSWORD) -> vào dashboard, thấy dữ liệu thật
 *   (cách dùng thuốc) + banner BLOCKED-JWT + điều hướng các trang shell đều
 *   hiển thị trạng thái chặn đúng.
 * - /api/cis/patients khi đã login -> 503 BLOCKED-NO-API (không bệnh nhân giả).
 * - /api/cis/encounter khi đã login -> 503 BLOCKED-NO-API (không bệnh án giả).
 * - /api/cis/sett-query khi đã login -> 503 BLOCKED-JWT (token Sett.API).
 * - /api/menu khi đã login -> 503 BLOCKED-JWT.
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

test.describe('CIS — login qua BFF', () => {
  test('chưa đăng nhập vào / thì thấy trang login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /CIS — Khám chữa bệnh ngoại trú/i })).toBeVisible();
  });

  test('đúng mật khẩu vào được dashboard thật', async ({ page }) => {
    const password = process.env.CIS_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env CIS_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Khám chữa bệnh ngoại trú/i })).toBeVisible();
    await expect(page.getByTestId('jwt-blocked-banner')).toContainText('BLOCKED-JWT');
    await expect(page.getByTestId('connection-status')).toContainText('Chưa kết nối được');
    // Dữ liệu thật: bảng cách dùng thuốc có dòng (AllowAnonymous).
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
    // Hàng đợi khám + cảnh báo dị ứng hôm nay: khung Ambulatory có mặt, không bệnh nhân giả.
    await expect(page.getByRole('heading', { name: 'Hàng đợi khám + cảnh báo dị ứng hôm nay' })).toBeVisible();
  });
});

test.describe('CIS — shell + trạng thái chặn (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    const password = process.env.CIS_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env CIS_E2E_PASSWORD — bỏ qua nhóm test đã login');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Khám chữa bệnh ngoại trú/i })).toBeVisible();
  });

  test('điều hướng các trang shell đều hiển thị trạng thái chặn đúng', async ({ page }) => {
    const shells: { href: string; heading: RegExp; kind: string }[] = [
      { href: '/dang-ky-kham', heading: /Đăng ký khám/, kind: 'BLOCKED-NO-API' },
      { href: '/danh-sach-benh-nhan', heading: /Danh sách bệnh nhân/, kind: 'BLOCKED-NO-API' },
      { href: '/kham-benh', heading: /Khám bệnh \(Encounter\)/, kind: 'BLOCKED-NO-API' },
      { href: '/don-thuoc', heading: /Đơn thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/don-thuoc-dien-tu', heading: /Đơn thuốc điện tử/, kind: 'BLOCKED-NO-API' },
      { href: '/chi-dinh', heading: /Chỉ định \/ Y lệnh/, kind: 'BLOCKED-NO-API' },
      { href: '/chi-dinh-xet-nghiem', heading: /Chỉ định xét nghiệm \/ CĐHA/, kind: 'BLOCKED-NO-API' },
      { href: '/chi-dinh-phau-thuat', heading: /Chỉ định phẫu thuật/, kind: 'BLOCKED-NO-API' },
      { href: '/vat-ly-tri-lieu', heading: /Vật lý trị liệu \/ Phục hồi chức năng/, kind: 'BLOCKED-NO-API' },
      { href: '/tu-van-dinh-duong', heading: /Tư vấn dinh dưỡng/, kind: 'BLOCKED-NO-API' },
      { href: '/tra-cuu-ngoai-tru', heading: /Tra cứu ngoại trú/, kind: 'BLOCKED-NO-API' },
      { href: '/dieu-duong-ngoai-tru', heading: /Điều dưỡng ngoại trú/, kind: 'BLOCKED-NO-API' },
      { href: '/hang-doi', heading: /Hàng đợi \/ Gọi số khám/, kind: 'BLOCKED-NO-API' },
      { href: '/truyen-dich', heading: /Truyền dịch \/ Tiêm/, kind: 'BLOCKED-NO-API' },
      { href: '/nhap-vien', heading: /Nhập viện \/ Vào khu/, kind: 'BLOCKED-NO-API' },
      { href: '/danh-sach-noi-tru', heading: /Danh sách nội trú/, kind: 'BLOCKED-NO-API' },
      { href: '/sinh-hieu', heading: /Sinh hiệu nội trú/, kind: 'BLOCKED-NO-API' },
      { href: '/thuc-hien-y-lenh', heading: /Thực hiện y lệnh/, kind: 'BLOCKED-NO-API' },
      { href: '/duyet-y-lenh', heading: /Duyệt y lệnh \/ Thử phản ứng/, kind: 'BLOCKED-NO-API' },
      { href: '/di-ung', heading: /Dị ứng thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/chuan-bi-thuoc', heading: /Chuẩn bị thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/tra-thuoc-noi-tru', heading: /Trả thuốc nội trú/, kind: 'BLOCKED-NO-API' },
      { href: '/bao-cao', heading: /Báo cáo khám chữa bệnh/, kind: 'BLOCKED-NO-API' },
      { href: '/mau-benh-an', heading: /Mẫu bệnh án \/ Mẫu chẩn đoán/, kind: 'BLOCKED-NO-API' },
      { href: '/mau-don-thuoc', heading: /Mẫu đơn thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/mau-chi-dinh', heading: /Mẫu chỉ định \/ Gói dịch vụ/, kind: 'BLOCKED-NO-API' },
      { href: '/lich-hen-phong-kham', heading: /Lịch hẹn phòng khám \/ Hội chẩn/, kind: 'BLOCKED-NO-API' },
      { href: '/tu-dien-phu', heading: /Từ điển phụ \/ Bộ phận cơ thể/, kind: 'BLOCKED-NO-API' },
      { href: '/danh-muc', heading: /Danh mục hệ thống CIS/, kind: 'BLOCKED-NO-API' },
      { href: '/khoa-phong', heading: /Khoa \/ Phòng/, kind: 'BLOCKED-NO-API' },
      { href: '/he-thong', heading: /Quản trị hệ thống/, kind: 'BLOCKED-NO-API' },
      { href: '/kho-khoa', heading: /Kho khoa \/ Vật tư khoa/, kind: 'BLOCKED-NO-API' },
      { href: '/in-an', heading: /In ấn điều trị/, kind: 'BLOCKED-NO-API' },
      { href: '/quan-ly-giuong', heading: /Quản lý giường \/ Mức phí giường/, kind: 'BLOCKED-NO-API' },
      { href: '/tu-van-benh-nhan', heading: /Tư vấn bệnh nhân ngoại trú/, kind: 'BLOCKED-NO-API' },
      { href: '/hoi-chan', heading: /Hội chẩn/, kind: 'BLOCKED-NO-API' },
      { href: '/tu-vung-bac-si', heading: /Từ vựng bác sĩ/, kind: 'BLOCKED-NO-API' },
      { href: '/benh-an-goc', heading: /Bệnh án gốc/, kind: 'BLOCKED-NO-API' },
      { href: '/nghiep-vu-chinh', heading: /Nghiệp vụ chính/, kind: 'BLOCKED-NO-API' },
    ];
    for (const s of shells) {
      await page.goto(s.href);
      await expect(page.getByRole('heading', { name: s.heading }).first()).toBeVisible();
      await expect(page.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', s.kind);
    }
  });

  test('tra cứu bệnh nhân trả trạng thái chặn thật, không bảng giả', async ({ page }) => {
    await page.goto('/danh-sach-benh-nhan');
    await page.getByRole('button', { name: 'Tra cứu' }).click();
    await expect(page.getByTestId('patient-search-result')).toContainText('BLOCKED-NO-API');
  });

  test('tra cứu lượt khám trả trạng thái chặn thật, không bệnh án giả', async ({ page }) => {
    await page.goto('/kham-benh');
    await page.getByRole('button', { name: 'Tra cứu' }).click();
    await expect(page.getByTestId('encounter-search-result')).toContainText('BLOCKED-NO-API');
  });

  test('form gọi số ở hàng đợi bị chặn JWT, không gọi số giả', async ({ page }) => {
    await page.goto('/hang-doi');
    await page.getByRole('button', { name: 'Gọi số' }).click();
    await expect(page.getByTestId('blocked-action-result')).toContainText('BLOCKED-JWT');
  });

  test('form lưu y lệnh bị chặn hiện đúng trạng thái, không lưu giả', async ({ page }) => {
    await page.goto('/chi-dinh');
    await page.getByLabel('Số nội trú (zyh)').fill('00000001');
    await page.getByRole('button', { name: 'Tra cứu y lệnh' }).click();
    await expect(page.getByTestId('blocked-action-result')).toContainText('BLOCKED-NO-API');
  });

  test('/api/cis/patients khi đã login trả 503 BLOCKED-NO-API', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session');
    const res = await page.request.get('/api/cis/patients?mzh=TEST', {
      headers: { Cookie: `ohis_next_session=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(503);
    const json = (await res.json()) as { kind: string };
    expect(json.kind).toBe('BLOCKED-NO-API');
  });

  test('/api/cis/encounter khi đã login trả 503 BLOCKED-NO-API', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session');
    const res = await page.request.get('/api/cis/encounter?jzId=TEST', {
      headers: { Cookie: `ohis_next_session=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(503);
    const json = (await res.json()) as { kind: string };
    expect(json.kind).toBe('BLOCKED-NO-API');
  });

  test('/api/cis/sett-query khi đã login trả 503 BLOCKED-JWT', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session');
    const res = await page.request.get('/api/cis/sett-query?action=SelectNotYetTreateList', {
      headers: { Cookie: `ohis_next_session=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(503);
    const json = (await res.json()) as { kind: string };
    expect(json.kind).toBe('BLOCKED-JWT');
  });

  test('/api/menu khi đã login trả 503 BLOCKED-JWT', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session');
    const res = await page.request.get('/api/menu', {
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
    expect(json.data.length).toBe(4);
    expect(json.data.every((d) => d.blocked)).toBe(true);
  });
});
