import { expect, test } from '@playwright/test';

/**
 * E2E luồng chính làm được ở đợt 4 hạn chế (Base HOSP):
 * - Chưa đăng nhập -> vào trang shell bị đưa về /login (middleware rewrite).
 * - Đúng mật khẩu (env BASEHOSP_E2E_PASSWORD) -> vào trang chủ, thấy dữ liệu thật
 *   (cách dùng thuốc) + banner BLOCKED-JWT + điều hướng các trang shell đều
 *   hiển thị trạng thái chặn đúng.
 * - /api/menu khi đã login -> 200 menu thật theo vai trò (JWT dịch vụ dot-160) hoặc 502 upstream, không menu giả.
 * - /api/clients-data, /api/applications, /api/hosp/organize,
 *   /api/hosp/staff khi đã login -> 503 BLOCKED-NO-API.
 * - /api/visit-num khi đã login -> 200 dữ liệu thật 12 tháng (dot-161,
 *   HOSP.API Home_GetVisitNum) hoặc 502 upstream, không số giả.
 * - /api/hosp/notice GET khi đã login -> 405 (HOSP.API không có endpoint đọc); POST thiếu user/message -> 400.
 * - /api/connection-status khi đã login -> 200, 5 endpoint JWT đều blocked.
 * - /gioi-thieu là trang tĩnh DONE.
 * - API đã login phải gọi bằng fetch trong page.evaluate (Playwright 1.55
 *   page.request/context.request KHÔNG tự gắn cookie browser context —
 *   xem apps/web-mrqc/tests/e2e/mrqc.spec.ts:84-87).
 *
 * KHÔNG có test sai mật khẩu trong suite này — đã có 2 lần sai mật khẩu tích
 * lũy ở P1 (1 probe + 1 E2E), lần sai thứ 3 = ngưỡng khóa tài khoản demo 000000
 * (LoginFailedTimesLimit_Count=3, bài học 2026-11-07). Thông điệp sai mật khẩu
 * đã được verify live ở Phase 0/P1 qua cùng đường CheckPwd.
 */

const DEMO_USER = '000000';

async function login(page: import('@playwright/test').Page) {
  const password = process.env.BASEHOSP_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env BASEHOSP_E2E_PASSWORD — bỏ qua test cần login đúng');
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Trang chủ — Quản trị bệnh viện/i })).toBeVisible();
}

const SHELLS: { href: string; heading: RegExp }[] = [
  { href: '/chon-co-so', heading: /Chọn cơ sở y tế/ },
  { href: '/thong-bao', heading: /Thông báo hệ thống/ },
  { href: '/to-chuc', heading: /Quản lý tổ chức/ },
  { href: '/to-chuc/khoa-phong', heading: /Khoa \/ Phòng/ },
  { href: '/to-chuc/nhan-vien', heading: /Nhân viên/ },
  { href: '/to-chuc/chuc-vu', heading: /Chức vụ/ },
  { href: '/to-chuc/vai-tro', heading: /Vai trò/ },
  { href: '/to-chuc/phan-quyen', heading: /Phân quyền vai trò/ },
  { href: '/to-chuc/nguoi-dung', heading: /Người dùng/ },
  { href: '/to-chuc/menu', heading: /Menu chức năng/ },
  { href: '/to-chuc/nut-chuc-nang', heading: /Nút chức năng/ },
  { href: '/to-chuc/ung-dung', heading: /Ứng dụng hệ thống/ },
  { href: '/to-chuc/to-hop', heading: /Tổ hợp \(mẫu gộp\)/ },
  { href: '/to-chuc/du-an', heading: /Dự án \/ gói mẫu/ },
  { href: '/tu-dien', heading: /Quản lý từ điển/ },
  { href: '/tu-dien/loai-tu-dien', heading: /Loại từ điển/ },
  { href: '/du-lieu-co-ban/dan-toc', heading: /Dân tộc/ },
  { href: '/du-lieu-co-ban/quoc-tich', heading: /Quốc tịch/ },
  { href: '/du-lieu-co-ban/chan-doan', heading: /Chẩn đoán/ },
  { href: '/du-lieu-co-ban/chung-hau-dong-y', heading: /Chứng hậu Đông y/ },
  { href: '/du-lieu-co-ban/cach-dung-thuoc', heading: /Cách dùng thuốc/ },
  { href: '/du-lieu-co-ban/dang-bao-che', heading: /Dạng bào chế thuốc/ },
  { href: '/du-lieu-co-ban/don-vi-thuoc', heading: /Đơn vị thuốc/ },
  { href: '/du-lieu-co-ban/phan-loai-thuoc', heading: /Phân loại thuốc/ },
  { href: '/du-lieu-co-ban/phuong-thuc-nhap-xuat', heading: /Phương thức nhập\/xuất thuốc/ },
  { href: '/du-lieu-co-ban/thuoc', heading: /Thuốc \(danh mục\)/ },
  { href: '/du-lieu-co-ban/nha-cung-cap-thuoc', heading: /Nhà cung cấp thuốc/ },
  { href: '/du-lieu-co-ban/khoa-duoc', heading: /Khoa dược/ },
  { href: '/du-lieu-co-ban/cua-so-phat-thuoc', heading: /Cửa sổ phát thuốc/ },
  { href: '/du-lieu-co-ban/loai-khang-sinh', heading: /Loại kháng sinh/ },
  { href: '/du-lieu-co-ban/don-thuoc-dien-tu', heading: /Đơn thuốc điện tử/ },
  { href: '/thanh-toan/phan-loai-phi', heading: /Phân loại phí \(cây\)/ },
  { href: '/thanh-toan/danh-muc-phan-loai-phi', heading: /Danh mục phân loại phí/ },
  { href: '/thanh-toan/hang-muc-phi', heading: /Hạng mục phí/ },
  { href: '/thanh-toan/quan-he-phan-loai-phi', heading: /Quan hệ loại phí/ },
  { href: '/thanh-toan/tan-suat-y-lenh', heading: /Tần suất y lệnh/ },
  { href: '/thanh-toan/phan-loai-bao-hiem-nong-nghiep', heading: /Phân loại BH nông nghiệp/ },
  { href: '/thanh-toan/phan-loai-phi-benh-an', heading: /Phân loại phí bệnh án/ },
  { href: '/thanh-toan/uy-quyen-thuoc', heading: /Ủy quyền thuốc/ },
  { href: '/thanh-toan/quan-he-uy-quyen-thuoc', heading: /Quan hệ ủy quyền thuốc/ },
  { href: '/thanh-toan/khu-phong', heading: /Khu \/ Buồng bệnh/ },
  { href: '/thanh-toan/phong-benh', heading: /Phòng bệnh/ },
  { href: '/thanh-toan/giuong-benh', heading: /Giường bệnh/ },
  { href: '/thanh-toan/du-lieu-bao-hiem-y-te', heading: /Dữ liệu BHYT/ },
  { href: '/thanh-toan/co-so-bao-hiem-y-te', heading: /Cơ sở dữ liệu BHYT/ },
  { href: '/phuc-hoi/phan-loai-phi', heading: /Phân loại phí phục hồi/ },
  { href: '/phuc-hoi/hang-muc-phi', heading: /Hạng mục phí phục hồi/ },
  { href: '/phuc-hoi/doi-chieu-hang-muc', heading: /Đối chiếu hạng mục/ },
  { href: '/san-pham/loai-san-pham', heading: /Loại sản phẩm/ },
  { href: '/san-pham/don-vi-san-pham', heading: /Đơn vị sản phẩm/ },
  { href: '/san-pham/phuong-thuc-nhap-xuat', heading: /Phương thức nhập\/xuất/ },
  { href: '/he-thong/cau-hinh-toan-cuc', heading: /Cấu hình toàn cục/ },
  { href: '/he-thong/dang-ky-truy-cap', heading: /Đăng ký truy cập \(API\)/ },
  { href: '/he-thong/bao-cao', heading: /Quản lý báo cáo/ },
  { href: '/he-thong/thu-vien-chung', heading: /Thư viện dùng chung/ },
  { href: '/he-thong/tu-van', heading: /Hội chẩn \/ Tư vấn/ },
];

test.describe('Base HOSP — login qua BFF', () => {
  test('chưa đăng nhập vào / thì thấy trang login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Quản trị bệnh viện \(Base HOSP\)/i })).toBeVisible();
  });

  test('đúng mật khẩu vào được trang chủ thật', async ({ page }) => {
    await login(page);
    // dot-160: 5 endpoint trang chủ đã nối JWT dịch vụ — banner chỉ còn khi có endpoint lỗi thật.
    const banner = page.getByTestId('jwt-blocked-banner');
    if (await banner.count()) await expect(banner).toContainText('chưa kết nối được');
    await expect(page.getByTestId('connection-status')).toContainText(/Kết nối được|Chưa kết nối được/);
    // Dữ liệu thật: bảng cách dùng thuốc có dòng (AllowAnonymous).
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
    // Nhóm điều hướng theo luồng quản trị hiển thị ở sidebar.
    await expect(page.getByRole('link', { name: /Quản lý tổ chức/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Nhân viên/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Khoa dược/ }).first()).toBeVisible();
  });

  test('trang tĩnh giới thiệu hiển thị được (DONE)', async ({ page }) => {
    await login(page);
    await page.goto('/gioi-thieu');
    await expect(page.getByRole('heading', { name: /Giới thiệu nền tảng — Base HOSP/ }).first()).toBeVisible();
  });
});

test.describe('Base HOSP — shell + trạng thái chặn (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('điều hướng mọi trang shell đều hiển thị trạng thái chặn đúng', async ({ page }) => {
    test.setTimeout(240_000);
    for (const s of SHELLS) {
      await page.goto(s.href);
      await expect(page.getByRole('heading', { name: s.heading }).first()).toBeVisible();
      await expect(page.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', /BLOCKED-NO-API|BLOCKED-JWT/);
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

  test('BFF /api/hosp/notice GET trả 405, POST thiếu user/message trả 400 khi đã login (dot-160)', async ({ page }) => {
    const res = await page.evaluate(async () => {
      const g = await fetch('/api/hosp/notice');
      const p = await fetch('/api/hosp/notice', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      return { get: g.status, post: p.status };
    });
    expect(res.get).toBe(405);
    expect(res.post).toBe(400);
  });

  test('BFF các route NO-API trả 503 BLOCKED-NO-API khi đã login', async ({ page }) => {
    const results = await page.evaluate(async () => {
      const out: { url: string; status: number; kind: string }[] = [];
      for (const url of ['/api/clients-data', '/api/applications', '/api/hosp/organize', '/api/hosp/staff']) {
        const r = await fetch(url);
        const j = (await r.json()) as { kind: string };
        out.push({ url, status: r.status, kind: j.kind });
      }
      return out;
    });
    for (const r of results) {
      expect(r.status).toBe(503);
      expect(r.kind).toBe('BLOCKED-NO-API');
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

  test('BFF /api/connection-status trả 200, đủ 5 endpoint trang chủ (JWT dịch vụ dot-160)', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/connection-status');
      return { status: r.status, json: (await r.json()) as { ok: boolean; data: { reachable: boolean }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.data).toHaveLength(5);
    expect(json.data.every((d) => typeof d.reachable === 'boolean')).toBe(true);
  });

  test('BFF /api/menu không cookie trả 401', async ({ page }) => {
    // page.request KHÔNG tự gắn cookie của browser context (Playwright 1.55)
    // nên gọi này đúng là "không cookie" -> 401, không cần xóa cookie httpOnly.
    const r = await page.request.get('/api/menu');
    expect(r.status()).toBe(401);
  });
});
