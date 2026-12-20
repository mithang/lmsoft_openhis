import { expect, test } from '@playwright/test';

/**
 * E2E luồng chính làm được ở đợt 3 hạn chế (portal PDS):
 * - Chưa đăng nhập -> vào trang shell bị đưa về /login (middleware rewrite).
 * - Đúng mật khẩu (env PDS_E2E_PASSWORD) -> vào dashboard, thấy dữ liệu thật
 *   (cách dùng thuốc) + banner BLOCKED-JWT + điều hướng các trang shell đều
 *   hiển thị trạng thái chặn đúng.
 * - /api/pds/inventory khi đã login -> 503 BLOCKED-NO-API (không số tồn giả).
 * - /api/pds/dispense khi đã login -> 200 đọc thật WaitingDispenseMedicineQuery (dot-163).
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
    // dot-160: 5 endpoint trang chủ đã nối JWT dịch vụ — banner chỉ còn khi có endpoint lỗi thật.
    const banner = page.getByTestId('jwt-blocked-banner');
    if (await banner.count()) await expect(banner).toContainText('chưa kết nối được');
    await expect(page.getByTestId('connection-status')).toContainText(/Kết nối được|Chưa kết nối được/);
    // Dữ liệu thật: bảng cách dùng thuốc có dòng (AllowAnonymous).
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
    // Bảng cảnh báo thuốc + phát thuốc hôm nay: khung Willow có mặt, không thuốc giả.
    await expect(page.getByRole('heading', { name: 'Cảnh báo thuốc + phát thuốc hôm nay' })).toBeVisible();
  });
});

test.describe('PDS #26 — tra cứu cách dùng thuốc (dot-17)', () => {
  test.beforeEach(async ({ page }) => {
    const password = process.env.PDS_E2E_PASSWORD;
    test.skip(!password, 'Thiếu env PDS_E2E_PASSWORD — bỏ qua nhóm test đã login');
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password!);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Hệ thống dược/i })).toBeVisible();
  });

  test('trang tra cứu hiện 43 cách dùng + 36 dạng bào chế thật, có ghi rõ phạm vi từ điển', async ({ page }) => {
    await page.goto('/tra-cuu-cach-dung-thuoc');
    await expect(page.getByRole('heading', { name: 'Tra cứu cách dùng thuốc' })).toBeVisible();
    await expect(page.getByText('không phải đơn thuốc của một bệnh nhân')).toBeVisible();
    await expect(page.getByText('Tổng 43 cách dùng')).toBeVisible();
    await expect(page.getByText('Tổng 36 dạng bào chế')).toBeVisible();
    await expect(page.getByTestId('drug-usage-row').first()).toBeVisible();
    await expect(page.getByTestId('drug-usage-pageinfo')).toContainText('Trang 1 / 5');
  });

  test('tìm "Sac truoc" trả đúng 1 dòng; lọc đông y trả 13 dòng; bấm Chép mã điền yfCode vào ô', async ({ page }) => {
    await page.goto('/tra-cuu-cach-dung-thuoc');
    await expect(page.getByText('Tổng 43 cách dùng')).toBeVisible();
    await page.getByLabel('Từ khóa (tên / mã / chữ đầu phiên âm)').fill('Sac truoc');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(page.getByText('Tổng 1 cách dùng')).toBeVisible();
    await expect(page.getByTestId('drug-usage-row')).toHaveText('00001');
    // Chép mã: ô "Mã cách dùng đã chọn" nhận đúng mã + hiện phản hồi (copy client-side).
    await page.getByTestId('drug-usage-copy').first().click();
    await expect(page.getByTestId('drug-usage-copied-code')).toHaveValue('00001');
    await expect(page.getByTestId('drug-usage-copy-feedback')).toContainText('Đã chép mã 00001');
    // Lọc đông y (yplx=2): 13 dòng thật.
    await page.getByLabel('Từ khóa (tên / mã / chữ đầu phiên âm)').fill('');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await page.getByRole('button', { name: /Thuốc đông y/ }).click();
    await expect(page.getByText('Tổng 13 cách dùng')).toBeVisible();
    await expect(page.getByText('Tổng 1 dạng bào chế')).toBeVisible();
  });

  test('từ khóa không khớp hiện trạng thái empty, không bảng giả', async ({ page }) => {
    await page.goto('/tra-cuu-cach-dung-thuoc');
    await expect(page.getByText('Tổng 43 cách dùng')).toBeVisible();
    await page.getByLabel('Từ khóa (tên / mã / chữ đầu phiên âm)').fill('khong-co-cach-dung-nay');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(page.getByTestId('drug-usage-empty')).toBeVisible();
    await expect(page.getByTestId('drug-formulation-empty')).toBeVisible();
  });

  test('cả 2 trang phát thuốc đều có panel link tới tra cứu cách dùng', async ({ page }) => {
    for (const href of ['/phat-thuoc-ngoai-tru', '/phat-thuoc-noi-tru']) {
      await page.goto(href);
      await expect(page.getByTestId('drug-usage-link-panel')).toBeVisible();
      await page.getByTestId('drug-usage-link-panel').getByRole('link', { name: 'Mở tra cứu cách dùng thuốc' }).click();
      await expect(page).toHaveURL(/tra-cuu-cach-dung-thuoc/);
      await expect(page.getByRole('heading', { name: 'Tra cứu cách dùng thuốc' })).toBeVisible();
    }
  });

  test('/api/drug-usage lọc yplx client-side (đông y = 13); /api/drug-formulations đã join + phân trang', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_pds');
    const headers = { Cookie: `ohis_next_session_pds=${session?.value ?? ''}` };
    const uRes = await page.request.get('/api/drug-usage?yplx=2&rows=50', { headers });
    expect(uRes.status()).toBe(200);
    const uJson = (await uRes.json()) as { ok: boolean; pagedByBff: boolean; data: { total: number; rows: { yplx: string }[] } };
    expect(uJson.ok).toBe(true);
    expect(uJson.pagedByBff).toBe(true);
    expect(uJson.data.total).toBe(13);
    expect(uJson.data.rows.every((r) => r.yplx === '2')).toBe(true);
    const fRes = await page.request.get('/api/drug-formulations?rows=50', { headers });
    expect(fRes.status()).toBe(200);
    const fJson = (await fRes.json()) as {
      ok: boolean;
      pagedByBff: boolean;
      data: { total: number; rows: { jxCode: string; yfNames: (string | null)[]; yplxDominant: string }[] };
    };
    expect(fJson.ok).toBe(true);
    expect(fJson.pagedByBff).toBe(true);
    expect(fJson.data.total).toBe(36);
    const jx33 = fJson.data.rows.find((r) => r.jxCode === '33');
    expect(jx33).toBeDefined();
    expect(jx33!.yfNames).toContain('Sac truoc');
    expect(jx33!.yplxDominant).toBe('2');
  });

  test('/api/drug-usage không cookie trả 401', async ({ page }) => {
    const res = await page.request.get('/api/drug-usage');
    expect(res.status()).toBe(401);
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
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_pds');
    const res = await page.request.get('/api/pds/inventory?ypCode=TEST', {
      headers: { Cookie: `ohis_next_session_pds=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(503);
    const json = (await res.json()) as { kind: string };
    expect(json.kind).toBe('BLOCKED-NO-API');
  });

  test('/phat-thuoc-ngoai-tru đọc thật danh sách phát thuốc (dot-163)', async ({ page }) => {
    await page.goto('/phat-thuoc-ngoai-tru');
    await expect(page.getByRole('heading', { name: /Phát thuốc ngoại trú/ }).first()).toBeVisible();
    await expect(page.getByTestId('fy-main-count')).toBeVisible();
    await expect(page.getByTestId('waiting-count')).toBeVisible();
  });

  test('/api/pds/dispense khi đã login trả 200 đọc thật', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_pds');
    const res = await page.request.get('/api/pds/dispense?cfh=TEST', {
      headers: { Cookie: `ohis_next_session_pds=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { ok: boolean; count: number };
    expect(json.ok).toBe(true);
    expect(typeof json.count).toBe('number');
  });

  test('/api/connection-status khi đã login trả 200, 4 endpoint JWT đều blocked', async ({ page, context }) => {
    const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_pds');
    const res = await page.request.get('/api/connection-status', {
      headers: { Cookie: `ohis_next_session_pds=${session?.value ?? ''}` },
    });
    expect(res.status()).toBe(200);
    const json = (await res.json()) as { ok: boolean; data: { blocked: boolean }[] };
    expect(json.ok).toBe(true);
    expect(json.data).toHaveLength(4);
    expect(json.data.every((d) => d.blocked)).toBe(true);
  });
});
