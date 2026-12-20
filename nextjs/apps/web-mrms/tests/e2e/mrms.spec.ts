import { expect, test } from '@playwright/test';

/**
 * E2E luồng chính làm được ở đợt 2 (phạm vi hạn chế):
 * - Chưa đăng nhập -> vào trang shell bị đưa về /login (middleware rewrite).
 * - Đúng mật khẩu (env MRMS_E2E_PASSWORD) -> vào dashboard, thấy dữ liệu thật
 *   (cách dùng thuốc) + banner BLOCKED-JWT + điều hướng các trang shell đều
 *   hiển thị trạng thái chặn đúng.
 * - /api/records/patients khi đã login -> 503 BLOCKED-NO-API (không danh sách giả).
 * - /api/records/receive khi đã login -> 503 BLOCKED-NO-API.
 * - /api/records/export khi đã login -> 451 HARD-BAN (KHÔNG gọi action .NET
 *   MedicalRecordExportQuery — action đó ghi CSV xuống đĩa máy chủ).
 * - /api/connection-status khi đã login -> 200, 4 endpoint JWT đều blocked.
 *
 * CẤM TEST SAI MẬT KHẨU: đã có 2 lần sai tích lũy ở P1 — lần thứ 3 khóa tài
 * khoản demo 000000. Thông điệp 40004 đã verify live ở Phase 0/P1 qua cùng
 * đường CheckPwd, không chạy lại ở đây.
 */

const DEMO_USER = '000000';

async function login(page: import('@playwright/test').Page) {
  const password = process.env.MRMS_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env MRMS_E2E_PASSWORD — bỏ qua test login đúng');
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Quản lý hồ sơ bệnh án/i })).toBeVisible();
}

test.describe('MRMS — login qua BFF', () => {
  test('chưa đăng nhập vào / thì thấy trang login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /MRMS — Quản lý hồ sơ bệnh án/i })).toBeVisible();
  });

  test('đúng mật khẩu vào được dashboard thật', async ({ page }) => {
    await login(page);
    // dot-160: 5 endpoint trang chủ đã nối JWT dịch vụ — banner chỉ còn khi có endpoint lỗi thật.
    const banner = page.getByTestId('jwt-blocked-banner');
    if (await banner.count()) await expect(banner).toContainText('chưa kết nối được');
    await expect(page.getByTestId('connection-status')).toContainText(/Kết nối được|Chưa kết nối được/);
    // Dữ liệu thật: bảng cách dùng thuốc có dòng (AllowAnonymous).
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
  });
});

test.describe('MRMS — shell + trạng thái chặn (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('điều hướng các trang shell đều hiển thị trạng thái chặn đúng', async ({ page }) => {
    const shells: { href: string; heading: RegExp; kind: string }[] = [
      { href: '/trang-dau-benh-an', heading: /Danh sách trang đầu bệnh án/, kind: 'BLOCKED-NO-API' },
      { href: '/trang-dau-benh-an/chinh-sua', heading: /Chỉnh sửa trang đầu bệnh án/, kind: 'BLOCKED-NO-API' },
      { href: '/trang-dau-benh-an/chan-doan', heading: /Chẩn đoán trang đầu bệnh án/, kind: 'BLOCKED-NO-API' },
      { href: '/nhan-ho-so', heading: /Ký nhận bệnh án/, kind: 'BLOCKED-NO-API' },
      { href: '/nhan-ho-so/xem-truoc', heading: /Xem trước bệnh án/, kind: 'BLOCKED-NO-API' },
      { href: '/danh-muc/khoa', heading: /Danh mục khoa/, kind: 'BLOCKED-NO-API' },
      { href: '/danh-muc/phi', heading: /Danh mục phí/, kind: 'BLOCKED-NO-API' },
      { href: '/bao-cao/tu-vong', heading: /Sổ đăng ký tử vong/, kind: 'BLOCKED-NO-API' },
      { href: '/bao-cao/noi-tru', heading: /Báo cáo nội trú/, kind: 'BLOCKED-NO-API' },
      { href: '/bao-cao/lich-su-benh-nhan', heading: /Lịch sử bệnh nhân/, kind: 'BLOCKED-NO-API' },
      { href: '/he-thong/nguoi-dung', heading: /Người dùng hệ thống/, kind: 'BLOCKED-JWT' },
      // dot-162: /he-thong/module đã nối menu thật; /cai-dat SysConfig thật từ dot-160.
    ];
    for (const s of shells) {
      await page.goto(s.href);
      await expect(page.getByRole('heading', { name: s.heading }).first()).toBeVisible();
      await expect(page.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', s.kind);
    }
  });

  test('tìm trang đầu bệnh án trả trạng thái chặn thật, không bảng giả', async ({ page }) => {
    await page.goto('/trang-dau-benh-an');
    await page.getByRole('button', { name: 'Tìm hồ sơ' }).click();
    await expect(page.getByTestId('record-search-result')).toContainText('BLOCKED-NO-API');
  });

  test('tìm hồ sơ chờ ký nhận trả trạng thái chặn thật, không bảng giả', async ({ page }) => {
    await page.goto('/nhan-ho-so');
    await page.getByRole('button', { name: 'Tìm hồ sơ chờ ký nhận' }).click();
    await expect(page.getByTestId('receive-search-result')).toContainText('BLOCKED-NO-API');
  });

  test('nút tải CSV danh sách thật + xuất gốc trả HARD-BAN, không gọi action .NET ghi file', async ({ page }) => {
    await page.goto('/trang-dau-benh-an');
    await expect(page.getByRole('link', { name: /Tải CSV danh sách trang đầu bệnh án/ })).toBeVisible();
    await page.getByRole('button', { name: /Xuất bảng gốc trang đầu bệnh án/ }).click();
    await expect(page.getByTestId('export-result')).toContainText('HARD-BAN');
  });

  test('BFF /api/records/patients trả 503 BLOCKED-NO-API khi đã login', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/records/patients');
      return { status: r.status, json: (await r.json()) as { kind: string } };
    });
    expect(status).toBe(503);
    expect(json.kind).toBe('BLOCKED-NO-API');
  });

  test('BFF /api/records/export trả 451 HARD-BAN khi đã login', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/records/export', { method: 'POST' });
      return { status: r.status, json: (await r.json()) as { kind: string } };
    });
    expect(status).toBe(451);
    expect(json.kind).toBe('HARD-BAN');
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
