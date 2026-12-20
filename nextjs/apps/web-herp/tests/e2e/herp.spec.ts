import { expect, test } from '@playwright/test';

/**
 * E2E luồng chính làm được ở đợt 3 hạn chế (portal Herp):
 * - Chưa đăng nhập -> vào trang shell bị đưa về /login (middleware rewrite).
 * - Đúng mật khẩu (env HERP_E2E_PASSWORD) -> vào dashboard, thấy dữ liệu thật
 *   (cách dùng thuốc) + banner BLOCKED-JWT + điều hướng các trang shell đều
 *   hiển thị trạng thái chặn đúng.
 * - /api/herp/stock khi đã login -> 503 BLOCKED-NO-API (không danh sách giả).
 * - /api/connection-status khi đã login -> 200, 4 endpoint JWT đều blocked.
 *   LƯU Ý HARNESS: Playwright 1.55 `page.request`/`context.request` KHÔNG tự
 *   gắn cookie của browser context — 2 test API đã login phải gắn header
 *   `Cookie` tường minh lấy từ `context.cookies()`; fetch trong trang thì gửi
 *   cookie bình thường (xem apps/web-mrqc/tests/e2e/mrqc.spec.ts:84-87).
 *
 * KHÔNG test sai mật khẩu: đã có 2 lần sai mật khẩu tích lũy ở P1 — lần thứ 3
 * khóa tài khoản demo 000000. Thông điệp 40004 đã verify live ở Phase 0/P1
 * qua cùng đường CheckPwd (AppId khác nhau, cùng BaseAPI).
 */

const DEMO_USER = '000000';

test.describe('Herp — login qua BFF', () => {
  test('chưa đăng nhập vào / thì thấy trang login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Herp — Vật tư & Kho/i })).toBeVisible();
  });

  test('đúng mật khẩu vào được dashboard thật', async ({ page }) => {
    const password = process.env.HERP_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env HERP_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Vật tư & Kho/i })).toBeVisible();
    // dot-160: 5 endpoint trang chủ đã nối JWT dịch vụ — banner chỉ còn khi có endpoint lỗi thật.
    const banner = page.getByTestId('jwt-blocked-banner');
    if (await banner.count()) await expect(banner).toContainText('chưa kết nối được');
    await expect(page.getByTestId('connection-status')).toContainText(/Kết nối được|Chưa kết nối được/);
    // Dữ liệu thật: bảng cách dùng thuốc có dòng (AllowAnonymous).
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
    // Bảng tồn kho theo trạng thái: khung SCM có mặt, không vật tư giả.
    await expect(page.getByRole('heading', { name: 'Bảng tồn kho theo trạng thái' })).toBeVisible();
  });
});

test.describe('Herp — shell + trạng thái chặn (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    const password = process.env.HERP_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env HERP_E2E_PASSWORD — bỏ qua nhóm test đã login');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Vật tư & Kho/i })).toBeVisible();
  });

  test('điều hướng các trang shell đều hiển thị trạng thái chặn đúng', async ({ page }) => {
    // 35 trang điều hướng liên tiếp trên VM 1.5 CPU — cần timeout dài hơn
    // mặc định 60s khi sibling đang build (load >10); không phải nới lỗi.
    test.setTimeout(240_000);
    const shells: { href: string; heading: RegExp; kind: string }[] = [
      { href: '/mua-hang/ke-hoach', heading: /Kế hoạch mua hàng/, kind: 'BLOCKED-NO-API' },
      { href: '/mua-hang/don-hang', heading: /Đơn mua hàng/, kind: 'BLOCKED-NO-API' },
      { href: '/mua-hang', heading: /^Mua hàng$/, kind: 'BLOCKED-NO-API' },
      { href: '/mua-hang/hoa-don', heading: /Hóa đơn mua hàng/, kind: 'BLOCKED-NO-API' },
      { href: '/mua-hang/giao-hang', heading: /Giao hàng/, kind: 'BLOCKED-NO-API' },
      { href: '/mua-hang/thanh-toan', heading: /Thanh toán/, kind: 'BLOCKED-NO-API' },
      { href: '/mua-hang/tra-hang', heading: /Trả hàng/, kind: 'BLOCKED-NO-API' },
      { href: '/mua-hang/tra-cuu', heading: /Tra cứu mua hàng/, kind: 'BLOCKED-NO-API' },
      { href: '/kho/nhap-kho', heading: /Nhập kho/, kind: 'BLOCKED-NO-API' },
      { href: '/kho/xuat-kho', heading: /Xuất kho/, kind: 'BLOCKED-NO-API' },
      { href: '/kho/xuat-truc-tiep', heading: /Xuất trực tiếp/, kind: 'BLOCKED-NO-API' },
      { href: '/kho/tra-ve', heading: /Trả về kho/, kind: 'BLOCKED-NO-API' },
      { href: '/kho/cap-phat', heading: /Cấp phát cho khoa/, kind: 'BLOCKED-NO-API' },
      { href: '/kho/ton-kho', heading: /^Tồn kho$/, kind: 'BLOCKED-NO-API' },
      // dot-1314: kiểm kê đã nối thật (dropdown đợt InventoryDates) — không còn blocked-panel.
      { href: '/kho/kiem-ke', heading: /Kiểm kê kho/, kind: 'REAL' },
      { href: '/kho/ket-chuyen', heading: /Kết chuyển kho/, kind: 'BLOCKED-NO-API' },
      { href: '/kho/thong-ke', heading: /Thống kê nhập–xuất–tồn/, kind: 'BLOCKED-NO-API' },
      { href: '/kho/het-han', heading: /Vật tư hết hạn/, kind: 'BLOCKED-NO-API' },
      { href: '/chung-tu', heading: /^Chứng từ kho$/, kind: 'BLOCKED-NO-API' },
      { href: '/chung-tu/duyet', heading: /Duyệt chứng từ/, kind: 'BLOCKED-NO-API' },
      { href: '/chung-tu/tam-luu', heading: /Chứng từ tạm lưu/, kind: 'BLOCKED-NO-API' },
      { href: '/vat-tu', heading: /^Danh mục vật tư$/, kind: 'BLOCKED-NO-API' },
      { href: '/vat-tu/loai', heading: /Loại vật tư/, kind: 'BLOCKED-NO-API' },
      { href: '/vat-tu/don-vi', heading: /Đơn vị tính/, kind: 'BLOCKED-NO-API' },
      { href: '/vat-tu/phuong-thuc', heading: /Phương thức nhập\/xuất/, kind: 'BLOCKED-NO-API' },
      { href: '/vat-tu/chi-phi', heading: /Khoản thu chi vật tư/, kind: 'BLOCKED-NO-API' },
      { href: '/nha-cung-cap', heading: /^Nhà cung cấp$/, kind: 'BLOCKED-NO-API' },
      { href: '/nha-cung-cap/giay-phep', heading: /Giấy phép nhà cung cấp/, kind: 'BLOCKED-NO-API' },
      { href: '/dieu-chinh-gia', heading: /Điều chỉnh giá/, kind: 'BLOCKED-NO-API' },
      { href: '/lai-lo', heading: /Lãi \/ lỗ kho/, kind: 'BLOCKED-NO-API' },
      { href: '/kho-hang', heading: /Kho hàng/, kind: 'BLOCKED-NO-API' },
      { href: '/bao-cao', heading: /^Báo cáo$/, kind: 'HARD-BAN' },
      { href: '/nguoi-dung', heading: /Người dùng hệ thống/, kind: 'BLOCKED-JWT' },
      { href: '/gioi-thieu', heading: /Giới thiệu — Herp/, kind: 'BLOCKED-NO-API' },
    ];
    for (const s of shells) {
      await page.goto(s.href);
      await expect(page.getByRole('heading', { name: s.heading }).first()).toBeVisible();
      if (s.href === '/kho/kiem-ke') {
        await expect(page.getByLabel(/Ngày kiểm kê/)).toBeVisible();
        // dot-1320: đã có nút Lưu kiểm kê (sửa deptSjsl/minSjsl + SaveInventory).
        await expect(page.getByRole('button', { name: /Lưu kiểm kê/ })).toBeVisible();
      } else if (s.href !== '/gioi-thieu') {
        await expect(page.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', s.kind);
      }
    }
  });

  test('/he-thong + cấu hình/nhật ký/vai trò đọc thật (dot-163)', async ({ page }) => {
    await page.goto('/he-thong');
    await expect(page.getByRole('heading', { name: /Quản trị hệ thống/ }).first()).toBeVisible();
    await page.goto('/cau-hinh');
    await expect(page.getByTestId('herp-sys-config-count')).toBeVisible();
    await page.goto('/nhat-ky');
    await expect(page.getByTestId('herp-sys-log-count')).toBeVisible();
    await page.goto('/vai-tro');
    await expect(page.getByTestId('herp-sys-role-count')).toBeVisible();
  });

  test('tìm tồn kho trả trạng thái chặn thật, không bảng giả', async ({ page }) => {
    await page.goto('/kho/ton-kho');
    await page.getByRole('button', { name: 'Tìm tồn kho' }).click();
    await expect(page.getByTestId('stock-search-result')).toContainText('BLOCKED-NO-API');
  });

  test('form lưu kế hoạch mua bị chặn hiện đúng trạng thái, không lưu giả', async ({ page }) => {
    await page.goto('/mua-hang/ke-hoach');
    await page.getByLabel('Số kế hoạch (cgjh)').fill('KHMS00000001');
    await page.getByRole('button', { name: 'Tìm kế hoạch' }).click();
    await expect(page.getByTestId('blocked-action-result')).toContainText('BLOCKED-NO-API');
  });

  test('/api/herp/stock khi đã login trả 503 BLOCKED-NO-API', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_herp');
    const res = await page.request.get('/api/herp/stock?kf=K01', {
      headers: { Cookie: `ohis_next_session_herp=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(503);
    const json = (await res.json()) as { kind: string };
    expect(json.kind).toBe('BLOCKED-NO-API');
  });

  test('/api/connection-status khi đã login trả 200, 4 endpoint JWT đều blocked', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_herp');
    const res = await page.request.get('/api/connection-status', {
      headers: { Cookie: `ohis_next_session_herp=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { ok: boolean; data: { blocked: boolean }[] };
    expect(json.ok).toBe(true);
    expect(json.data).toHaveLength(4);
    expect(json.data.every((d) => d.blocked)).toBe(true);
  });
});
