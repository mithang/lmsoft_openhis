import { expect, test } from '@playwright/test';

/**
 * E2E luồng chính làm được ở đợt 2 hạn chế (Base Web):
 * - Chưa đăng nhập -> vào trang shell bị đưa về /login (middleware rewrite).
 * - Đúng mật khẩu (env BASEWEB_E2E_PASSWORD) -> vào trang chủ, thấy dữ liệu thật
 *   (cách dùng thuốc) + banner BLOCKED-JWT + điều hướng các trang shell đều
 *   hiển thị trạng thái chặn đúng.
 * - /api/menu khi đã login -> 200 menu thật theo vai trò (JWT dịch vụ dot-160) hoặc 502 upstream, không menu giả.
 * - /api/applications khi đã login -> 200 dữ liệu thật (dot-123 GetRegAppList) hoặc 502 upstream.
 * - /api/clients-data đã gỡ dot-1999 (BFF 503 chết, caller UI = 0).
 * - /api/visit-num khi đã login -> 200 dữ liệu thật 12 tháng (dot-161,
 *   HOSP.API Home_GetVisitNum) hoặc 502 upstream, không số giả.
 * - /api/connection-status khi đã login -> 200, 5 endpoint JWT đều blocked.
 * - /gioi-thieu là trang tĩnh DONE.
 *
 * KHÔNG có test sai mật khẩu trong suite này — đã có 2 lần sai mật khẩu tích
 * lũy ở P1 (1 probe + 1 E2E), lần sai thứ 3 = ngưỡng khóa tài khoản demo 000000
 * (LoginFailedTimesLimit_Count=3, bài học 2026-11-07). Thông điệp sai mật khẩu
 * đã được verify live ở Phase 0/P1 qua cùng đường CheckPwd.
 */

const DEMO_USER = '000000';

async function login(page: import('@playwright/test').Page) {
  const password = process.env.BASEWEB_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env BASEWEB_E2E_PASSWORD — bỏ qua test cần login đúng');
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Trang chủ — Quản trị dữ liệu cơ sở/i })).toBeVisible();
}

test.describe('Base Web — login qua BFF', () => {
  test('chưa đăng nhập vào / thì thấy trang login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Quản trị dữ liệu cơ sở \(Base Web\)/i })).toBeVisible();
  });

  test('đúng mật khẩu vào được trang chủ thật', async ({ page }) => {
    await login(page);
    // dot-160: 5 endpoint trang chủ đã nối JWT dịch vụ — banner chỉ còn khi có endpoint lỗi thật.
    const banner = page.getByTestId('jwt-blocked-banner');
    if (await banner.count()) await expect(banner).toContainText('chưa kết nối được');
    await expect(page.getByTestId('connection-status')).toContainText(/Kết nối được|Chưa kết nối được/);
    // Dữ liệu thật: bảng cách dùng thuốc có dòng (AllowAnonymous).
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
    // Menu tĩnh 3 nhóm hiển thị ở sidebar (trùng tên với card nhóm ở trang chủ nên lấy .first()).
    await expect(page.getByRole('link', { name: /Quản lý từ điển/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Quản lý cơ sở/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Đơn vị thuốc/ }).first()).toBeVisible();
  });

  test('trang tĩnh giới thiệu hiển thị được (DONE)', async ({ page }) => {
    await login(page);
    await page.goto('/gioi-thieu');
    await expect(page.getByRole('heading', { name: /Giới thiệu nền tảng Newtouch/ }).first()).toBeVisible();
  });
});

test.describe('Base Web — shell + trạng thái chặn (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('điều hướng các trang shell đều hiển thị trạng thái chặn đúng', async ({ page }) => {
    const shells: { href: string; heading: RegExp; kind: string }[] = [
      { href: '/tu-dien', heading: /Quản lý từ điển/, kind: 'BLOCKED-NO-API' },
      { href: '/co-so', heading: /Quản lý cơ sở/, kind: 'BLOCKED-NO-API' },
      { href: '/co-so/chi-tiet', heading: /Chi tiết cơ sở/, kind: 'BLOCKED-NO-API' },
      { href: '/co-so/ung-dung', heading: /Ứng dụng của cơ sở/, kind: 'BLOCKED-NO-API' },
      { href: '/ung-dung', heading: /Ứng dụng hệ thống/, kind: 'BLOCKED-NO-API' },
      { href: '/ung-dung/co-so', heading: /Cơ sở của ứng dụng/, kind: 'BLOCKED-NO-API' },
      { href: '/cau-hinh-toan-cuc', heading: /Cấu hình toàn cục/, kind: 'BLOCKED-NO-API' },
      { href: '/phuc-hoi/phan-loai-phi', heading: /Phân loại phí phục hồi/, kind: 'BLOCKED-NO-API' },
      { href: '/phuc-hoi/khoan-thu', heading: /Khoản thu phục hồi/, kind: 'BLOCKED-NO-API' },
      { href: '/du-lieu-co-ban/don-vi-thuoc', heading: /Đơn vị thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/du-lieu-co-ban/dang-bao-che', heading: /Dạng bào chế thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/du-lieu-co-ban/cach-dung-thuoc', heading: /Cách dùng thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/du-lieu-co-ban/phan-loai-thuoc', heading: /Phân loại thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/du-lieu-co-ban/vi-tri', heading: /Vị trí hệ thống/, kind: 'BLOCKED-NO-API' },
      { href: '/du-lieu-co-ban/chan-doan', heading: /Chẩn đoán hệ thống/, kind: 'BLOCKED-NO-API' },
      { href: '/du-lieu-co-ban/quoc-tich', heading: /Quốc tịch hệ thống/, kind: 'BLOCKED-NO-API' },
      { href: '/du-lieu-co-ban/dan-toc', heading: /Dân tộc hệ thống/, kind: 'BLOCKED-NO-API' },
      { href: '/du-lieu-co-ban/phuong-thuc-nhap-xuat', heading: /Phương thức nhập\/xuất thuốc/, kind: 'BLOCKED-NO-API' },
      { href: '/du-lieu-co-ban/chung-hau-dong-y', heading: /Chứng hậu Đông y/, kind: 'BLOCKED-NO-API' },
      { href: '/du-lieu-co-ban/dang-bao-che/lien-he-cach-dung', heading: /Liên hệ dạng bào chế – cách dùng/, kind: 'BLOCKED-NO-API' },
    ];
    for (const s of shells) {
      await page.goto(s.href);
      await expect(page.getByRole('heading', { name: s.heading }).first()).toBeVisible();
      await expect(page.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', s.kind);
    }
  });

  test('BFF /api/menu trả menu thật (200) hoặc lỗi upstream thật (502) khi đã login — không còn 503 BLOCKED-JWT', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/menu');
      return { status: r.status, json: (await r.json()) as { ok: boolean; data?: unknown[]; kind?: string } };
    });
    expect([200, 502]).toContain(status);
    if (status === 200) {
      expect(json.ok).toBe(true);
      expect(Array.isArray(json.data)).toBe(true);
    } else {
      expect(json.kind).toBe('UPSTREAM');
    }
  });

  test('BFF /api/applications trả dữ liệu thật (200) hoặc lỗi upstream thật (502) khi đã login — không còn 503', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/applications');
      return { status: r.status, json: (await r.json()) as { ok: boolean; data?: unknown[]; kind?: string } };
    });
    expect([200, 502]).toContain(status);
    if (status === 200) {
      expect(json.ok).toBe(true);
      expect(Array.isArray(json.data)).toBe(true);
    } else {
      expect(json.ok).toBe(false);
      expect(json.kind).toBe('UPSTREAM');
    }
  });

  test('BFF /api/visit-num trả 200 đủ 12 tháng hoặc 502 upstream khi đã login (dot-161)', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/visit-num');
      return { status: r.status, json: (await r.json()) as { ok: boolean; data?: { months: unknown[] } } };
    });
    if (status === 200) {
      expect(json.ok).toBe(true);
      expect(json.data?.months).toHaveLength(12);
    } else {
      expect(status).toBe(502);
      expect(json.ok).toBe(false);
    }
  });

  test('BFF /api/connection-status probe đủ 5 endpoint trang chủ (JWT dịch vụ dot-160)', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/connection-status');
      return { status: r.status, json: (await r.json()) as { ok: boolean; data: { id: string; blocked: boolean }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.data.map((d) => d.id).sort()).toEqual(['departments', 'menu', 'orgs', 'reg-apps', 'users']);
    expect(json.data.every((d) => typeof d.blocked === 'boolean')).toBe(true);
  });
});
