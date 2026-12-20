import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E luồng chính làm được ở vòng Sett (portal cuối, phạm vi hạn chế):
 * - Chưa đăng nhập -> vào trang shell bị đưa về /login (middleware rewrite).
 * - Đúng mật khẩu (env SETT_E2E_PASSWORD) -> vào dashboard, thấy dữ liệu thật
 *   (đăng ký chờ khám qua Sett.API + cách dùng thuốc) + banner BLOCKED-JWT +
 *   điều hướng các trang shell đều hiển thị trạng thái chặn đúng.
 * - /api/sett/registration khi đã login -> 200, danh sách thật (1 ca chờ khám).
 * - /api/sett/reg-record?kh=10000 khi đã login -> 200, 4 dòng thật (tiền ghf/zlf).
 * - /api/sett/orders?visitNo=2410120860003 khi đã login -> 200, danh sách rỗng
 *   (demo chưa có đơn hàng — kết quả đúng).
 * - /api/menu khi đã login -> 200 menu thật (JWT dịch vụ dot-160), hoặc
 *   503 BLOCKED-JWT kèm unlock khi upstream lỗi thật (dot-2002 prune).
 * - /api/connection-status khi đã login -> 200, 5 probe live; mục lỗi có unlock dự phòng.
 *   LƯU Ý HARNESS: Playwright 1.55 `page.request`/`context.request` KHÔNG tự
 *   gắn cookie của browser context — các test API đã login dùng `fetch` trong
 *   `page.evaluate` (giống browser thật), xem web-mrqc mrqc.spec.ts:84-87.
 *
 * KHÔNG test sai mật khẩu: đã có 2 lần sai mật khẩu tích lũy ở P1 — lần thứ 3
 * khóa tài khoản demo 000000. Thông điệp 40004 đã verify live ở Phase 0/P1
 * qua cùng đường CheckPwd (AppId khác nhau, cùng BaseAPI).
 */

const DEMO_USER = '000000';

async function login(page: import('@playwright/test').Page) {
  const password = process.env.SETT_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
}

test.describe('Sett — login qua BFF', () => {
  test('chưa đăng nhập vào / thì thấy trang login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
  });

  test('đúng mật khẩu vào được dashboard thật', async ({ page }) => {
    await login(page);
    // dot-160: 5 endpoint trang chủ đã nối JWT dịch vụ — banner chỉ còn khi có endpoint lỗi thật.
    const banner = page.getByTestId('jwt-blocked-banner');
    if (await banner.count()) await expect(banner).toContainText('chưa kết nối được');
    await expect(page.getByTestId('connection-status')).toContainText(/Kết nối được|Chưa kết nối được/);
    // Dữ liệu thật: đăng ký chờ khám qua Sett.API (1 ca) + bảng cách dùng thuốc (AllowAnonymous).
    await expect(page.getByRole('table', { name: 'Danh sách đăng ký chờ khám' })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
    // Biểu đồ lượt khám: khung Resolute có mặt, không biểu đồ giả.
    await expect(page.getByRole('heading', { name: 'Biểu đồ lượt khám (Home/Default)' })).toBeVisible();
  });
});

test.describe('Sett — shell + trạng thái chặn (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('điều hướng các trang shell đều hiển thị trạng thái chặn đúng', async ({ page }) => {
    const shells: { href: string; heading: RegExp; kind: string }[] = [
      { href: '/dat-lich-kham', heading: /Đặt lịch khám/, kind: 'BLOCKED-NO-API' },
      { href: '/thu-ngan-ngoai-tru', heading: /Thu ngân ngoại trú/, kind: 'BLOCKED-NO-API' },
      { href: '/hoan-tien-ngoai-tru', heading: /Hoàn tiền ngoại trú/, kind: 'BLOCKED-NO-API' },
      { href: '/quyet-toan-ngoai-tru', heading: /Quyết toán ngoại trú/, kind: 'BLOCKED-NO-API' },
      { href: '/tra-cuu-thu-phi', heading: /Tra cứu thu phí ngoại trú/, kind: 'BLOCKED-NO-API' },
      { href: '/ghi-so-noi-tru', heading: /Ghi sổ nội trú/, kind: 'BLOCKED-NO-API' },
      { href: '/quyet-toan-ra-vien', heading: /Quyết toán ra viện/, kind: 'BLOCKED-NO-API' },
      { href: '/hoan-tien-noi-tru', heading: /Hoàn tiền nội trú/, kind: 'BLOCKED-NO-API' },
      { href: '/xac-nhan-phi', heading: /Xác nhận phí/, kind: 'BLOCKED-NO-API' },
      { href: '/phieu-dieu-tri', heading: /Phiếu điều trị/, kind: 'BLOCKED-NO-API' },
      { href: '/bao-hiem', heading: /Bảo hiểm thương mại/, kind: 'BLOCKED-NO-API' },
      { href: '/drg', heading: /Tải lên DRG \/ JG/, kind: 'BLOCKED-NO-API' },
      { href: '/thanh-toan-vi', heading: /Thanh toán ví \(MicroPay\)/, kind: 'BLOCKED-NO-API' },
      { href: '/quyet-toan-ngay', heading: /Quyết toán ngày/, kind: 'BLOCKED-NO-API' },
      { href: '/bao-cao', heading: /Báo cáo viện phí/, kind: 'BLOCKED-NO-API' },
      { href: '/vien-truong', heading: /Tra cứu viện trưởng/, kind: 'BLOCKED-NO-API' },
      { href: '/he-thong', heading: /Quản trị hệ thống/, kind: 'BLOCKED-NO-API' },
      { href: '/danh-muc-phi', heading: /Danh mục phí \/ Giá dịch vụ/, kind: 'BLOCKED-NO-API' },
      { href: '/nguoi-dung', heading: /Người dùng/, kind: 'BLOCKED-NO-API' },
      { href: '/vai-tro', heading: /Vai trò \/ Phân quyền/, kind: 'BLOCKED-NO-API' },
      { href: '/bao-mat', heading: /Bảo mật hệ thống/, kind: 'BLOCKED-NO-API' },
      { href: '/vi-du', heading: /Ví dụ/, kind: 'HARD-BAN' },
      { href: '/bieu-do', heading: /Biểu đồ lượt khám thật/, kind: 'HARD-BAN' },
    ];
    for (const s of shells) {
      await page.goto(s.href);
      await expect(page.getByRole('heading', { name: s.heading }).first()).toBeVisible();
      await expect(page.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', s.kind);
    }
  });

  test('trang đăng ký ngoại trú tra cứu thật qua Sett.API', async ({ page }) => {
    await page.goto('/dang-ky-ngoai-tru');
    await expect(page.getByRole('heading', { name: /Đăng ký khám ngoại trú/ })).toBeVisible();
    await page.getByRole('button', { name: 'Tra cứu đăng ký chờ khám' }).click();
    await expect(page.getByTestId('registration-search-result')).toContainText('2410120860003');
    await expect(page.getByTestId('registration-search-result')).toContainText('A Binh');
  });

  test('trang tài khoản bệnh nhân tra cứu hồ sơ đăng ký thật', async ({ page }) => {
    await page.goto('/tai-khoan-benh-nhan');
    await expect(page.getByRole('heading', { name: /Tài khoản bệnh nhân/ })).toBeVisible();
    await page.getByPlaceholder('Số thẻ (kh)').fill('10000');
    await page.getByRole('button', { name: 'Tra cứu hồ sơ đăng ký' }).click();
    await expect(page.getByTestId('reg-record-result')).toContainText('2410221740001');
    await expect(page.getByTestId('reg-record-result')).toContainText('A Binh');
  });

  test('trang đơn hàng trả danh sách rỗng đúng (demo chưa có đơn)', async ({ page }) => {
    await page.goto('/don-hang');
    await page.getByLabel('Số khám bệnh').fill('2410120860003');
    await page.getByRole('button', { name: 'Tra cứu đơn hàng' }).click();
    await expect(page.getByTestId('order-search-result')).toContainText('Không tìm thấy đơn hàng');
  });

  test('trang tra cứu xét nghiệm trả rỗng thật (demo chưa có báo cáo)', async ({ page }) => {
    await page.goto('/tra-cuu-xet-nghiem');
    await expect(page.getByRole('heading', { name: /Tra cứu báo cáo xét nghiệm/ })).toBeVisible();
    await page.getByLabel('Số khám bệnh (mzh)').fill('2410120860003');
    await page.getByRole('button', { name: 'Tra cứu báo cáo xét nghiệm' }).click();
    await expect(page.getByTestId('lis-report-result')).toContainText('Không tìm thấy báo cáo xét nghiệm');
  });

  test('trang tra cứu xét nghiệm: tra chi tiết sqdh không có trả rỗng thật', async ({ page }) => {
    await page.goto('/tra-cuu-xet-nghiem');
    await page.getByLabel('Số phiếu xét nghiệm (sqdh) — tra chi tiết trực tiếp').fill('NOPE');
    await page.getByRole('button', { name: 'Tra cứu báo cáo xét nghiệm' }).click();
    await expect(page.getByTestId('lis-report-detail-result')).toContainText('Không tìm thấy chi tiết báo cáo xét nghiệm');
  });
});

test.describe('Sett — BFF API (đã login, fetch trong trang)', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('/api/sett/registration trả danh sách thật', async ({ page }) => {
    const json = await page.evaluate(async () => {
      const res = await fetch('/api/sett/registration?rows=5&page=1');
      return { status: res.status, body: await res.json() };
    });
    expect(json.status).toBe(200);
    expect(json.body.ok).toBe(true);
    expect(json.body.data.list[0].mzh).toBe('2410120860003');
  });

  test('/api/sett/reg-record?kh=10000 trả danh sách thật', async ({ page }) => {
    const json = await page.evaluate(async () => {
      const res = await fetch('/api/sett/reg-record?kh=10000');
      return { status: res.status, body: await res.json() };
    });
    expect(json.status).toBe(200);
    expect(json.body.ok).toBe(true);
    expect(json.body.data.length).toBeGreaterThanOrEqual(3);
    expect(json.body.data.map((r: { mzh: string }) => r.mzh)).toContain('2410221740001');
  });

  test('/api/sett/lis-report?ywlx=1&mzh=2410120860003 trả rỗng thật (40004 -> [])', async ({ page }) => {
    const json = await page.evaluate(async () => {
      const res = await fetch('/api/sett/lis-report?ywlx=1&mzh=2410120860003');
      return { status: res.status, body: await res.json() };
    });
    expect(json.status).toBe(200);
    expect(json.body.ok).toBe(true);
    expect(json.body.data).toEqual([]);
    expect(json.body.note).toContain('Không tìm thấy báo cáo xét nghiệm');
  });

  test('/api/sett/lis-report-detail?sqdh=NOPE trả rỗng thật (40004 -> [])', async ({ page }) => {
    const json = await page.evaluate(async () => {
      const res = await fetch('/api/sett/lis-report-detail?sqdh=NOPE&ywlx=1');
      return { status: res.status, body: await res.json() };
    });
    expect(json.status).toBe(200);
    expect(json.body.ok).toBe(true);
    expect(json.body.data).toEqual([]);
    expect(json.body.note).toContain('Không tìm thấy chi tiết báo cáo xét nghiệm');
  });

  test('/api/menu trả menu thật hoặc 503 BLOCKED-JWT kèm unlock', async ({ page }) => {
    const json = await page.evaluate(async () => {
      const res = await fetch('/api/menu');
      return { status: res.status, body: await res.json() };
    });
    if (json.status === 200) {
      expect(json.body.ok).toBe(true);
      expect(Array.isArray(json.body.data)).toBe(true);
    } else {
      expect(json.status).toBe(503);
      expect(json.body.kind).toBe('BLOCKED-JWT');
      expect(json.body.unlock.length).toBeGreaterThan(0);
    }
  });

  test('/api/connection-status trả 200, 5 probe live, mục lỗi có unlock dự phòng', async ({ page }) => {
    const json = await page.evaluate(async () => {
      const res = await fetch('/api/connection-status');
      return { status: res.status, body: await res.json() };
    });
    expect(json.status).toBe(200);
    expect(json.body.ok).toBe(true);
    expect(json.body.data).toHaveLength(5);
    for (const d of json.body.data as { reachable: boolean; blocked: boolean; unlock: string }[]) {
      expect(d.blocked).toBe(!d.reachable);
      expect(d.unlock.length).toBeGreaterThan(0);
    }
  });
});

test.describe('Sett — BFF API chưa login', () => {
  test('/api/sett/registration không cookie trả 401', async ({ request }) => {
    const res = await request.get('/api/sett/registration');
    expect(res.status()).toBe(401);
  });

  test('/api/sett/lis-report không cookie trả 401', async ({ request }) => {
    const res = await request.get('/api/sett/lis-report?ywlx=1&mzh=2410120860003');
    expect(res.status()).toBe(401);
  });

  test('/api/sett/lis-report-detail không cookie trả 401', async ({ request }) => {
    const res = await request.get('/api/sett/lis-report-detail?sqdh=NOPE&ywlx=1');
    expect(res.status()).toBe(401);
  });

  test('/api/menu không cookie trả 401', async ({ request }) => {
    const res = await request.get('/api/menu');
    expect(res.status()).toBe(401);
  });
});

test.describe('Sett — cổng tra cứu bệnh nhân tổng hợp /tra-cuu-benh-nhan (dot-7)', () => {
  /**
   * 1 test = 1 lần login đúng duy nhất cho cả 3 lần tra cứu + 1 probe BFF
   * trong cùng phiên (không login lại từng lần). Không test sai mật khẩu.
   * - mzh 2410120860003: đăng ký chờ khám thật (A Binh, queno 3) + hồ sơ đăng ký.
   * - kh 10000: hồ sơ đăng ký thật (4 dòng, có mzh 2410221740001).
   * - NOPE: cả 6 khối rỗng thật, panel chặn thanh toán/đặt lịch hiện đúng.
   * - BFF /api/sett/reg-record?kh=NOPE: 200, [] (sửa dot-7: 40004 -> rỗng, không còn 502).
   */
  test('tra cứu mzh -> kh -> mã không có, đủ 6 khối + chặn thanh toán/đặt lịch', async ({ page }) => {
    await login(page);
    await page.goto('/tra-cuu-benh-nhan');
    await expect(page.getByRole('heading', { name: /Tra cứu bệnh nhân/ })).toBeVisible();

    // 1) mzh thật 2410120860003 — đăng ký chờ khám + hồ sơ đăng ký có dòng thật.
    await page.getByLabel('Mã tra cứu (kh / mzh / zyh)').fill('2410120860003');
    await page.getByRole('button', { name: 'Tra cứu bệnh nhân' }).click();
    await expect(page.getByTestId('section-registration')).toContainText('A Binh');
    await expect(page.getByTestId('section-registration')).toContainText('Khoa Noi');
    await expect(page.getByTestId('section-orders')).toContainText('Không tìm thấy đơn hàng');
    await expect(page.getByTestId('section-lis-report')).toContainText('Không tìm thấy báo cáo xét nghiệm');

    // 2) kh thật 10000 — hồ sơ đăng ký có dòng thật.
    await page.getByLabel('Mã tra cứu (kh / mzh / zyh)').fill('10000');
    await page.getByRole('button', { name: 'Tra cứu bệnh nhân' }).click();
    await expect(page.getByTestId('section-reg-record')).toContainText('2410221740001');
    await expect(page.getByTestId('section-reg-record')).toContainText('A Binh');

    // 3) mã không có — cả 6 khối rỗng thật, không lỗi chặn sai chỗ.
    await page.getByLabel('Mã tra cứu (kh / mzh / zyh)').fill('NOPE');
    await page.getByRole('button', { name: 'Tra cứu bệnh nhân' }).click();
    await expect(page.getByTestId('section-registration')).toContainText('Không có ca chờ khám khớp mã này');
    await expect(page.getByTestId('section-reg-record')).toContainText('Không có hồ sơ đăng ký khớp mã này');
    await expect(page.getByTestId('section-in-hos')).toContainText('Không có bệnh nhân nội trú khớp mã này');
    await expect(page.getByTestId('section-in-hos-bill')).toContainText('Không có hóa đơn nội trú chưa thanh toán');
    await expect(page.getByTestId('section-lis-report')).toContainText('Không tìm thấy báo cáo xét nghiệm');

    // 4) Panel chặn thanh toán/đặt lịch hiện đúng id chặn thật (không nút giả).
    await expect(page.getByTestId('patient-lookup-result')).toContainText('Ghi đơn / thanh toán qua Sett.API');
    await expect(page.getByTestId('patient-lookup-result')).toContainText('Đặt lịch qua Sett.API');
    await expect(page.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', 'BLOCKED-NO-API');

    // 5) BFF reg-record với mã không có: 200 + [] (40004 -> rỗng, dot-7).
    const json = await page.evaluate(async () => {
      const res = await fetch('/api/sett/reg-record?kh=NOPE');
      return { status: res.status, body: await res.json() };
    });
    expect(json.status).toBe(200);
    expect(json.body.ok).toBe(true);
    expect(json.body.data).toEqual([]);
  });
});

test.describe('Sett — bảng hàng đợi khám ngoại trú /hang-doi-kham (tính năng #3, dot-8)', () => {
  test('tự tải hàng đợi thật, nhóm theo khoa, tìm nhanh + gọi số cục bộ', async ({ page }) => {
    await login(page);
    await page.goto('/hang-doi-kham');
    await expect(page.getByRole('heading', { name: /Bảng hàng đợi khám ngoại trú/ })).toBeVisible();
    // Tự tải khi mở trang (không cần bấm tìm): dòng thật đã probe live.
    const board = page.getByTestId('queue-board');
    await expect(board.getByTestId('queue-row').first()).toBeVisible();
    await expect(board).toContainText('A Binh');
    await expect(board).toContainText('Khoa Noi');
    await expect(board.getByTestId('queue-group').first()).toHaveAttribute('data-dept', 'Khoa Noi');
    await expect(board).toContainText('Tổng 1 ca chờ khám');
    // Nút "Làm mới ngay" tải lại được (kiểu Oracle Patient Queue Refresh Now).
    await page.getByRole('button', { name: 'Làm mới ngay' }).click();
    await expect(board.getByTestId('queue-row').first()).toBeVisible();
    await expect(board).toContainText('A Binh');
    // Tìm nhanh theo tên: khớp thì còn 1 dòng; không khớp thì empty thật.
    await page.getByPlaceholder(/Ví dụ: A Binh/).fill('A Binh');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(board.getByTestId('queue-row')).toHaveCount(1);
    await page.getByPlaceholder(/Ví dụ: A Binh/).fill('khong-co-benh-nhan-nay');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(board.getByTestId('queue-empty')).toContainText('Không có ca chờ khám');
    // Quay lại tất cả, gọi số chỉ hiển thị cục bộ (không ghi DB).
    await page.getByPlaceholder(/Ví dụ: A Binh/).fill('');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await page.getByRole('button', { name: 'Gọi số' }).first().click();
    await expect(board).toContainText('Đã gọi');
  });
});

test.describe('Sett — tra cứu cách dùng thuốc /tra-cuu-cach-dung-thuoc (tính năng #8, dot-9)', () => {
  test('tự tải 43 cách dùng + 36 dạng bào chế, tìm kiếm + lọc yplx + empty + join hiển thị đúng', async ({ page }) => {
    await login(page);
    await page.goto('/tra-cuu-cach-dung-thuoc');
    await expect(page.getByRole('heading', { name: /Tra cứu cách dùng thuốc/ })).toBeVisible();
    await expect(page.getByText(/không phải đơn thuốc của một bệnh nhân/)).toBeVisible();
    const usage = page.getByTestId('drug-usage-board');
    const forms = page.getByTestId('drug-formulation-board');
    // Tự tải khi mở trang: 43 cách dùng thật (30 tây + 13 đông), 36 dạng bào chế.
    await expect(usage.getByTestId('drug-usage-row').first()).toBeVisible();
    await expect(page.getByText('Tổng 43 cách dùng')).toBeVisible();
    await expect(usage.getByTestId('drug-usage-row')).toHaveCount(10);
    await expect(usage.getByTestId('drug-usage-pageinfo')).toContainText('Trang 1 / 5');
    await expect(forms.getByTestId('drug-formulation-row').first()).toBeVisible();
    await expect(page.getByText('Tổng 36 dạng bào chế')).toBeVisible();
    // Join hiển thị đúng: các dạng bào chế kèm tên cách dùng đã join ("Uong"
    // có trong danh sách của 34/36 dạng; jxCode 33 chỉ có 13 tên đông y).
    await expect(forms).toContainText('Uong');
    await expect(forms.getByRole('row', { name: /Uong/ }).first()).toBeVisible();
    // Phân trang bảng cách dùng: sang trang 2.
    await usage.getByRole('button', { name: 'Trang sau' }).click();
    await expect(usage.getByTestId('drug-usage-pageinfo')).toContainText('Trang 2 / 5');
    await usage.getByRole('button', { name: 'Trang trước' }).click();
    await expect(usage.getByTestId('drug-usage-pageinfo')).toContainText('Trang 1 / 5');
    // Tìm kiếm "Sac truoc": đúng 1 cách dùng (yfCode 00001, đông y) + chỉ dạng
    // bào chế jxCode 33 chứa mã 00001 trong chuỗi yfCode của nó.
    await page.getByPlaceholder(/Ví dụ: Sac truoc/).fill('Sac truoc');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(usage.getByTestId('drug-usage-row')).toHaveCount(1);
    await expect(usage).toContainText('Sac truoc');
    await expect(forms.getByTestId('drug-formulation-row')).toHaveCount(1);
    await expect(forms.getByRole('row', { name: /Sac truoc/ })).toHaveCount(1);
    await expect(forms.getByRole('row', { name: /Sac truoc/ }).first()).toContainText('Goi sac');
    // Empty thật: từ khóa không khớp.
    await page.getByPlaceholder(/Ví dụ: Sac truoc/).fill('khong-co-cach-dung-nay');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(usage.getByTestId('drug-usage-empty')).toContainText('Không tìm thấy cách dùng thuốc nào');
    await expect(forms.getByTestId('drug-formulation-empty')).toContainText('Không tìm thấy dạng bào chế nào');
    // Lọc thuốc đông y: 13 cách dùng + chỉ 1 dạng bào chế (jxCode 33).
    await page.getByPlaceholder(/Ví dụ: Sac truoc/).fill('');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await page.getByRole('button', { name: /Thuốc đông y/ }).click();
    await expect(page.getByText('Tổng 13 cách dùng')).toBeVisible();
    await expect(usage.getByTestId('drug-usage-row')).toHaveCount(10);
    await expect(page.getByText('Tổng 1 dạng bào chế')).toBeVisible();
    await expect(forms.getByTestId('drug-formulation-row')).toHaveCount(1);
    // Lọc thuốc tây: 30 cách dùng, dạng bào chế còn 35 (trừ jxCode 33).
    await page.getByRole('button', { name: /Thuốc tây/ }).click();
    await expect(page.getByText('Tổng 30 cách dùng')).toBeVisible();
    await expect(page.getByText('Tổng 35 dạng bào chế')).toBeVisible();
  });
});

test.describe('Sett — lịch sử khám ngoại trú /lich-su-kham (tính năng #6, dot-10)', () => {
  /**
   * Dữ liệu thật đã probe live 2026-12-12 (Sett.API 7002):
   * - kh=10000: reg-record 4 dòng thật (A Binh; mzh 2410221740001 zlf 5,
   *   2410221410001 / 2410150920001 / 2410120860003 zlf 15 mỗi dòng, ghf 0).
   * - Chỉ mzh 2410120860003 có thêm registration (Khoa Noi, queno 3,
   *   mjzbzValue "普通门诊" thô, brxzmc "Tu chi tra"); 3 lần khám còn lại
   *   chỉ có hồ sơ đăng ký -> ghi rõ field chưa có, không bịa khoa/bác sĩ.
   * - Tổng phí 4 lần khám: (0+5) + (0+15) x 3 = 50 -> "50 ₫".
   * Không test sai mật khẩu (lệnh cấm tích lũy).
   */
  test('kh=10000 -> 4 lần khám mới nhất lên đầu, đủ phí thật + link sang #2/#5', async ({ page }) => {
    await login(page);
    await page.goto('/lich-su-kham');
    await expect(page.getByRole('heading', { name: /Lịch sử khám ngoại trú/ })).toBeVisible();
    await expect(page.getByText(/timeline hành chính/)).toBeVisible();
    await page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)').fill('10000');
    await page.getByRole('button', { name: 'Xem lịch sử khám' }).click();
    const result = page.getByTestId('visit-timeline-result');
    await expect(result).toContainText('4 lần khám');
    await expect(result).toContainText('50 ₫');
    const items = result.getByTestId('visit-timeline-item');
    await expect(items).toHaveCount(4);
    // Mới nhất lên đầu: 2410221740001 (22/10 17:33) trước 2410120860003 (12/10).
    await expect(items.nth(0)).toHaveAttribute('data-mzh', '2410221740001');
    await expect(items.nth(0)).toContainText('22/10/2024');
    await expect(items.nth(3)).toHaveAttribute('data-mzh', '2410120860003');
    await expect(items.nth(3)).toContainText('Khoa Noi');
    await expect(items.nth(3)).toContainText('Số thứ tự');
    // 3 lần khám chỉ có reg-record: ghi rõ field chưa có, không bịa.
    await expect(items.nth(0)).toContainText('Chưa có ở lần khám này');
    await expect(items.nth(0)).toContainText('khoa');
    // Giá trị thô Sett.API giữ nguyên, không tự dịch.
    await expect(items.nth(3)).toContainText('普通门诊');
    // Panel chặn thanh toán/đặt lịch hiện đúng, không nút giả.
    await expect(result.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', 'BLOCKED-NO-API');
    // Link sang #2: mã mzh điền sẵn ở trang tra cứu tổng hợp.
    await items.nth(3).getByRole('link', { name: 'Xem chi tiết lần khám này' }).click();
    await expect(page).toHaveURL(/\/tra-cuu-benh-nhan\?code=2410120860003/);
    await expect(page.getByLabel('Mã tra cứu (kh / mzh / zyh)')).toHaveValue('2410120860003');
    // Quay lại timeline, link sang #5: mzh điền sẵn ở trang xét nghiệm.
    await page.goto('/lich-su-kham');
    await page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)').fill('10000');
    await page.getByRole('button', { name: 'Xem lịch sử khám' }).click();
    await page.getByTestId('visit-timeline-item').nth(3).getByRole('link', { name: 'Xem xét nghiệm lần khám này' }).click();
    await expect(page).toHaveURL(/\/tra-cuu-xet-nghiem\?mzh=2410120860003/);
    await expect(page.getByLabel('Số khám bệnh (mzh)')).toHaveValue('2410120860003');
  });

  test('mã không có -> timeline rỗng thật, không bịa lần khám', async ({ page }) => {
    await login(page);
    await page.goto('/lich-su-kham');
    await page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)').fill('99999999');
    await page.getByRole('button', { name: 'Xem lịch sử khám' }).click();
    await expect(page.getByTestId('visit-timeline-result')).toContainText('Không tìm thấy lần khám ngoại trú nào');
    await expect(page.getByTestId('visit-timeline-item')).toHaveCount(0);
  });
});

test.describe('Sett — tóm tắt đợt nằm viện /tom-tat-nam-vien (tính năng #7, dot-11)', () => {
  /**
   * Dữ liệu thật đã probe live 2026-12-12 ~04:43 ICT (coordinator, qua BFF
   * Sett 3521 — dùng đúng số này, không bịa thêm):
   * - InHosPatientQuery zyh=01000 -> 1 dòng thật: xm "阿炳" (giữ chữ Trung
   *   thô), kh "10000", bqmc "Khu 1 Khoa Noi", cw "01", ryrq 2024-10-16
   *   16:28:56, cyrq 2024-10-24 00:00:00, zyts 8, xb "1", zybz "3"
   *   (đã xuất viện), brxzmc "Tu chi tra", nl "25岁".
   * - InHosBillUnpaid zyh=01000 -> [] (0 dòng — CHƯA CÓ dữ liệu tiền thật,
   *   hiện empty, KHÔNG hiện 0 ₫ giả thành tiền đã trả).
   * - PatientLisReport ywlx=2 zyh=01000 -> [] "Không tìm thấy báo cáo xét
   *   nghiệm" (CHƯA CÓ dữ liệu, hiện empty, KHÔNG bịa xét nghiệm).
   * Không test sai mật khẩu (lệnh cấm tích lũy).
   */
  test('zyh=01000 -> đủ field hành chính thật + 2 khối tiền/xét nghiệm empty đúng + link sang #2', async ({ page }) => {
    await login(page);
    await page.goto('/tom-tat-nam-vien');
    await expect(page.getByRole('heading', { name: /Tóm tắt đợt nằm viện/ })).toBeVisible();
    await expect(page.getByText(/không phải bản tóm tắt ra viện lâm sàng/i).first()).toBeVisible();
    await page.getByLabel('Số nội trú (zyh) hoặc số thẻ (kh)').fill('01000');
    await page.getByRole('button', { name: 'Xem tóm tắt đợt nằm viện' }).click();
    const result = page.getByTestId('in-hos-summary-result');
    // Khung hành chính thật (zyh 01000) — giữ giá trị thô, không tự dịch.
    const admin = page.getByTestId('in-hos-summary-admin');
    await expect(admin).toContainText('阿炳');
    await expect(admin).toContainText('01000');
    await expect(admin).toContainText('10000');
    await expect(admin).toContainText('Khu 1 Khoa Noi');
    await expect(admin).toContainText('16/10/2024');
    await expect(admin).toContainText('24/10/2024');
    await expect(admin).toContainText('Tu chi tra');
    await expect(admin).toContainText('Đã xuất viện');
    // 2 khối chờ dữ liệu thật: rỗng đúng, không bịa số tiền / xét nghiệm.
    await expect(page.getByTestId('in-hos-summary-bills')).toContainText('Chưa có hóa đơn chưa thanh toán cho đợt này');
    await expect(page.getByTestId('in-hos-summary-bills')).not.toContainText('0 ₫');
    await expect(page.getByTestId('in-hos-summary-lis')).toContainText('Chưa có báo cáo xét nghiệm trong đợt này');
    // Panel chặn thanh toán/quyết toán ra viện hiện đúng, không nút giả.
    await expect(result.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', 'BLOCKED-NO-API');
    // Link sang #2: mã zyh điền sẵn ở trang tra cứu tổng hợp.
    await admin.getByRole('link', { name: 'Xem tra cứu tổng hợp bệnh nhân này' }).click();
    await expect(page).toHaveURL(/\/tra-cuu-benh-nhan\?code=01000/);
    await expect(page.getByLabel('Mã tra cứu (kh / mzh / zyh)')).toHaveValue('01000');
  });

  test('zyh không có -> tóm tắt rỗng thật, không bịa đợt nằm viện', async ({ page }) => {
    await login(page);
    await page.goto('/tom-tat-nam-vien');
    await page.getByLabel('Số nội trú (zyh) hoặc số thẻ (kh)').fill('99999999');
    await page.getByRole('button', { name: 'Xem tóm tắt đợt nằm viện' }).click();
    await expect(page.getByTestId('in-hos-summary-result')).toContainText('Không tìm thấy đợt nằm viện nào');
    await expect(page.getByTestId('in-hos-summary-admin')).toHaveCount(0);
  });
});

test.describe.serial('Sett — sao kê chi tiết viện phí /sao-ke-vien-phi (tính năng #9, dot-13)', () => {
  /**
   * Dữ liệu thật đã probe live 2026-12-12 qua Sett.API 7002 (không cần JWT)
   * + verify lại bằng curl BFF trong vòng dot-13:
   * - /api/sett/orders?visitNo=2410120860003 -> 200, [], note "Không tìm thấy
   *   đơn hàng"; cardNo=10000 và orderNo=NOPE cũng 200 [] cùng note.
   * - /api/sett/order-detail?orderNo=NOPE -> 200, [], note "Không tìm thấy
   *   đơn hàng hợp lệ".
   * Hệ quả: sao kê trên demo RỖNG THẬT ở mọi khóa — test assert đúng trạng
   * thái rỗng + lý do (demo chưa có đơn hàng nào), không bịa đơn mẫu; logic
   * cột động + lấy OrderNo chứng minh bằng unit test fixture.
   * Không có nút "Thanh toán" (sett-write bị chặn #1) và không có nút in
   * khi chưa có dữ liệu thật — assert cả 2 nút đều vắng mặt trên trang rỗng.
   *
   * CHỈ 1 LẦN LOGIN cho cả 2 test: beforeAll login 1 lần rồi lưu storageState
   * (test-results/dot13-auth.json — đã gitignore, không commit), 2 test dùng
   * chung phiên đó (mẫu dot-12). Không test sai mật khẩu (lệnh cấm tích lũy).
   */
  const AUTH_STATE = 'test-results/dot13-auth.json';

  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('test-results', { recursive: true });
    const password = process.env.SETT_E2E_PASSWORD;
    if (!password) {
      fs.writeFileSync(AUTH_STATE, JSON.stringify({ cookies: [], origins: [] }));
      return;
    }
    // test.use({ storageState }) ở cấp describe cũng áp lên beforeAll: phải
    // ghi đè storageState: undefined ở đây, nếu không newContext() đọc file
    // auth chưa tồn tại và fail trước cả login (bài học dot-12).
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('visitNo=2410120860003 -> 0 đơn, rỗng thật đúng lý do (demo chưa có đơn hàng nào)', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/sao-ke-vien-phi');
    await expect(page.getByRole('heading', { name: /Sao kê chi tiết viện phí/ })).toBeVisible();
    await page.getByLabel('Số khám bệnh').fill('2410120860003');
    await page.getByRole('button', { name: 'Tra cứu sao kê' }).click();
    const result = page.getByTestId('itemized-statement-result');
    await expect(result).toContainText('không có đơn hàng nào');
    await expect(result).toContainText('Không tìm thấy đơn hàng');
    await expect(result).toContainText('Demo chưa có đơn hàng nào');
    // Không nút "Xem chi tiết" nào (0 đơn) và không nút in khi chưa có dữ liệu thật.
    await expect(result.getByRole('button', { name: 'Xem chi tiết' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'In sao kê' })).toHaveCount(0);
    // Không có nút "Thanh toán" nào trên trang (sett-write bị chặn #1).
    await expect(page.getByRole('button', { name: 'Thanh toán', exact: true })).toHaveCount(0);
    // Panel chặn ghi đơn/thanh toán hiện đúng, không nút giả.
    const panels = page.getByTestId('blocked-panel');
    await expect(panels.first()).toHaveAttribute('data-block-kind', 'BLOCKED-NO-API');
    await expect(panels.first()).toContainText('Ghi đơn / thanh toán qua Sett.API');
    // Link sang #2: tra cứu bệnh nhân tổng hợp.
    await expect(page.getByRole('link', { name: 'Tra cứu bệnh nhân (tổng hợp)', exact: true })).toHaveAttribute('href', '/tra-cuu-benh-nhan');
  });

  test('orderNo=NOPE + BFF probe: rỗng thật cả 2 đường orders/order-detail', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/sao-ke-vien-phi?code=2410120860003');
    await expect(page.getByLabel('Số khám bệnh')).toHaveValue('2410120860003');
    await page.getByLabel('Số đơn hàng').fill('NOPE');
    await page.getByRole('button', { name: 'Tra cứu sao kê' }).click();
    const result = page.getByTestId('itemized-statement-result');
    await expect(result).toContainText('Không tìm thấy đơn hàng');
    await expect(result).toContainText('Demo chưa có đơn hàng nào');
    // BFF orders với mã không có: 200 + [] + note (40004 -> rỗng).
    const ordersJson = await page.evaluate(async () => {
      const res = await fetch('/api/sett/orders?orderNo=NOPE');
      return { status: res.status, body: await res.json() };
    });
    expect(ordersJson.status).toBe(200);
    expect(ordersJson.body.ok).toBe(true);
    expect(ordersJson.body.data).toEqual([]);
    expect(ordersJson.body.note).toContain('Không tìm thấy đơn hàng');
    // BFF order-detail với mã không có: 200 + [] + note (40004 -> rỗng).
    const detailJson = await page.evaluate(async () => {
      const res = await fetch('/api/sett/order-detail?orderNo=NOPE');
      return { status: res.status, body: await res.json() };
    });
    expect(detailJson.status).toBe(200);
    expect(detailJson.body.ok).toBe(true);
    expect(detailJson.body.data).toEqual([]);
    expect(detailJson.body.note).toContain('Không tìm thấy đơn hàng hợp lệ');
  });
});

test.describe.serial('Sett — lịch khám sắp tới /lich-kham-sap-toi (tính năng #10, dot-12)', () => {
  /**
   * Dữ liệu thật đã probe live 2026-12-12 qua Sett.API 7002 (không cần JWT):
   * - q=2410120860003 -> 1 dòng registration thật duy nhất: "A Binh", Khoa Noi,
   *   queno 3, ghsj 2024-10-12 17:08:11 (ĐÃ QUA), mjzbzValue "普通门诊" thô.
   * - q=10000 -> 0 dòng (keyword không khớp kh) nên phải đi 2 pha như dot-10:
   *   reg-record kh=10000 -> 4 dòng thật (4 mzh) -> registration theo từng mzh
   *   chỉ còn 1 dòng (2410120860003) trong danh sách chờ khám; 3 lần khám còn
   *   lại không còn trong danh sách chờ khám.
   * Hệ quả: danh sách "sắp tới" trên demo RỖNG THẬT ở cả 2 mã — test assert
   * đúng trạng thái rỗng + lý do (ngày 12/10/2024 đã qua), không bịa lịch
   * tương lai. Logic lọc đúng chứng minh bằng unit test fixture 2030-01-15.
   *
   * CHỈ 1 LẦN LOGIN cho cả 2 test: beforeAll login 1 lần rồi lưu storageState
   * (test-results/dot12-auth.json — đã gitignore, không commit), 2 test dùng
   * chung phiên đó. Không test sai mật khẩu (lệnh cấm tích lũy).
   */
  const AUTH_STATE = 'test-results/dot12-auth.json';

  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('test-results', { recursive: true });
    const password = process.env.SETT_E2E_PASSWORD;
    if (!password) {
      fs.writeFileSync(AUTH_STATE, JSON.stringify({ cookies: [], origins: [] }));
      return;
    }
    // test.use({ storageState }) ở cấp describe cũng áp lên beforeAll: phải
    // ghi đè storageState: undefined ở đây, nếu không newContext() đọc file
    // auth chưa tồn tại và fail trước cả khi login.
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('mzh=2410120860003 -> 0 lịch sắp tới, rỗng thật đúng lý do (lần duy nhất 12/10/2024 đã qua)', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/lich-kham-sap-toi');
    await expect(page.getByRole('heading', { name: /Lịch khám sắp tới/ })).toBeVisible();
    await page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)').fill('2410120860003');
    await page.getByRole('button', { name: 'Xem lịch khám sắp tới' }).click();
    const result = page.getByTestId('upcoming-appointments-result');
    await expect(result).toContainText('0 lịch khám sắp tới');
    await expect(result).toContainText('Không có lịch khám sắp tới');
    // Lý do rỗng thật: lần đăng ký duy nhất ngày 12/10/2024 đã qua.
    await expect(result).toContainText('12/10/2024');
    await expect(result).toContainText('đã qua');
    await expect(result.getByTestId('upcoming-appointment-item')).toHaveCount(0);
    // Panel chặn nhắc hẹn + hủy/đổi lịch hiện đúng, không nút giả.
    const panels = result.getByTestId('blocked-panel');
    await expect(panels).toHaveCount(2);
    await expect(panels.nth(0)).toHaveAttribute('data-block-kind', 'BLOCKED-NO-API');
    await expect(panels.nth(0)).toContainText('Nhắc hẹn tự động');
    await expect(panels.nth(1)).toContainText('Đăng ký khám / đặt lịch hẹn');
    // Link sang #6: lịch sử khám ngoại trú.
    await expect(result.getByRole('link', { name: 'Lịch sử khám ngoại trú' }).first()).toHaveAttribute('href', '/lich-su-kham');
  });

  test('kh=10000 (?code= prefill) -> đúng flow 2 pha: 4 hồ sơ, 1 đăng ký chờ khám, 0 sắp tới', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/lich-kham-sap-toi?code=10000');
    await expect(page.getByRole('heading', { name: /Lịch khám sắp tới/ })).toBeVisible();
    await expect(page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)')).toHaveValue('10000');
    await page.getByRole('button', { name: 'Xem lịch khám sắp tới' }).click();
    const result = page.getByTestId('upcoming-appointments-result');
    await expect(result).toContainText('0 lịch khám sắp tới');
    // 2 pha: 4 hồ sơ đăng ký (kh=10000) -> chỉ 1 còn trong danh sách chờ khám.
    await expect(result).toContainText('tìm thấy 1 đăng ký chờ khám, 4 hồ sơ đăng ký');
    await expect(result).toContainText('3 lần khám trong hồ sơ đăng ký không còn trong danh sách chờ khám');
    await expect(result).toContainText('12/10/2024');
    await expect(result.getByTestId('upcoming-appointment-item')).toHaveCount(0);
  });
});

test.describe.serial('Sett — dashboard vận hành /dashboard-van-hanh (tính năng #11, dot-14)', () => {
  /**
   * Dữ liệu thật đã probe live 2026-12-12 qua BFF sau login 1 lần đúng
   * (Sett.API 7002, không cần JWT) + verify lại bằng curl BFF trong vòng
   * dot-14:
   * - /api/sett/registration?rows=50 -> 200, 1 dòng (mzh 2410120860003,
   *   Khoa Noi KS01, ghsj 2024-10-12 17:08:11, mjzbzValue "普通门诊" thô,
   *   ysxm null, queno 3).
   * - /api/sett/in-hos-patients (không lọc) -> 200, 1 dòng (zyh 01000,
   *   bqmc "Khu 1 Khoa Noi", ryrq 2024-10-16, cyrq 2024-10-24, zyts 8,
   *   zybz "3" = đã xuất viện).
   * Hệ quả: dashboard trên demo hiển thị đúng 1 ca chờ + 1 BN nội trú
   * (0 đang nằm, 1 đã xuất viện, zyts >7 ngày: 1) — test assert đúng các
   * số thật này, không bịa thêm chỉ số. Không nút ghi, không nút giả:
   * chỉ có "Cập nhật ngay" (đọc lại thật) + bật/tắt chế độ treo tường.
   *
   * CHỈ 1 LẦN LOGIN cho cả 2 test: beforeAll login 1 lần rồi lưu storageState
   * (test-results/dot14-auth.json — đã gitignore, không commit), 2 test dùng
   * chung phiên đó (mẫu dot-12/dot-13). Không test sai mật khẩu (lệnh cấm
   * tích lũy). Không chờ đủ 60s để kiểm chứng auto-refresh — chỉ assert
   * có ghi "Tự động cập nhật mỗi 60 giây" + nút "Cập nhật ngay" đọc lại được.
   */
  const AUTH_STATE = 'test-results/dot14-auth.json';

  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('test-results', { recursive: true });
    const password = process.env.SETT_E2E_PASSWORD;
    if (!password) {
      fs.writeFileSync(AUTH_STATE, JSON.stringify({ cookies: [], origins: [] }));
      return;
    }
    // test.use({ storageState }) ở cấp describe cũng áp lên beforeAll: phải
    // ghi đè storageState: undefined ở đây, nếu không newContext() đọc file
    // auth chưa tồn tại và fail trước cả khi login (bài học dot-12).
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('hiển thị đúng số thật: 1 ca chờ khám + 1 BN nội trú (0 đang nằm, 1 đã xuất viện)', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/dashboard-van-hanh');
    await expect(page.getByRole('heading', { name: 'Dashboard vận hành' })).toBeVisible();
    const root = page.getByTestId('ops-dashboard');
    await expect(root).toContainText('Tự động cập nhật mỗi 60 giây');
    // Ngoại trú: 1 ca chờ, Khoa Noi, giờ đăng ký 12/10/2024 17:08.
    await expect(root).toContainText('1 ca đang chờ khám');
    await expect(root).toContainText('Khoa Noi');
    await expect(root).toContainText('12/10/2024');
    // Nội trú: tổng 1, 0 đang nằm, 1 đã xuất viện, zyts 8 ngày -> >7 ngày: 1.
    await expect(root).toContainText('1 BN nội trú trong dữ liệu — 0 đang nằm, 1 đã xuất viện');
    await expect(root).toContainText('Khu 1 Khoa Noi');
    await expect(root).toContainText('8 ngày nằm');
    await expect(root).toContainText('Đã xuất viện (mã 3)');
    // Giới hạn thật luôn hiển thị: không % lấp đầy, không doanh thu, không dự báo.
    const limits = page.getByTestId('ops-dashboard-limits');
    await expect(limits).toContainText('Không có tỉ lệ lấp đầy hay số giường trống');
    await expect(limits).toContainText('Không có doanh thu');
    await expect(limits).toContainText('Không có dự báo');
    // Không nút ghi / thanh toán nào trên trang.
    await expect(page.getByRole('button', { name: 'Thanh toán', exact: true })).toHaveCount(0);
  });

  test('chế độ treo tường bật/tắt được + nút Cập nhật ngay đọc lại dữ liệu thật', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/dashboard-van-hanh');
    const root = page.getByTestId('ops-dashboard');
    await expect(root).toContainText('1 ca đang chờ khám');
    const toggle = page.getByTestId('ops-dashboard-wall-toggle');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(root).toContainText('Chế độ treo tường đang bật');
    // Số thật vẫn hiển thị ở chế độ treo tường; giới hạn thật vẫn hiển thị.
    await expect(root).toContainText('1 ca đang chờ khám');
    await expect(page.getByTestId('ops-dashboard-limits')).toContainText('Không có dự báo');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    // Cập nhật ngay: đọc lại thật, số không đổi (dữ liệu demo ổn định).
    await page.getByRole('button', { name: 'Cập nhật ngay' }).click();
    await expect(root).toContainText('1 ca đang chờ khám');
    await expect(root).toContainText('1 BN nội trú trong dữ liệu — 0 đang nằm, 1 đã xuất viện');
  });
});

test.describe.serial('Sett — hướng dẫn bệnh nhân /huong-dan (tính năng #16, dot-15)', () => {
  /**
   * Trang tĩnh, không BFF/endpoint mới. Nội dung chung đã đối chiếu nguồn live
   * 2026-12-12: quy trình BHYT 7 bước (Bệnh viện Bạc Hà) + giấy tờ xuất trình
   * theo NĐ 188/2025/NĐ-CP (BHXH Việt Nam). Nội dung riêng của bệnh viện
   * (giờ làm việc, giờ thăm theo khoa, số khách, giờ yên tĩnh, SĐT từng khoa,
   * địa chỉ) KHÔNG bịa — hiển thị "Chưa có thông tin — chờ bệnh viện cung cấp".
   *
   * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần rồi lưu storageState
   * (test-results/dot15-auth.json — đã gitignore, không commit), các test dùng
   * chung phiên đó (mẫu dot-12/dot-14). Không test sai mật khẩu (lệnh cấm
   * tích lũy).
   */
  const AUTH_STATE = 'test-results/dot15-auth.json';

  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('test-results', { recursive: true });
    const password = process.env.SETT_E2E_PASSWORD;
    if (!password) {
      fs.writeFileSync(AUTH_STATE, JSON.stringify({ cookies: [], origins: [] }));
      return;
    }
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('hiển thị đủ 4 mục + quy trình 7 bước + mục chờ điền, không nút giả', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/huong-dan');
    await expect(page.getByRole('heading', { name: 'Hướng dẫn bệnh nhân' })).toBeVisible();
    const root = page.getByTestId('patient-guide');
    // 4 mục hub.
    await expect(root).toContainText('Trước khi khám');
    await expect(root).toContainText('Nằm viện và thăm bệnh');
    await expect(root).toContainText('Bảo hiểm y tế — theo Nghị định 188/2025');
    await expect(root).toContainText('Câu hỏi thường gặp và liên hệ');
    // Giấy tờ mang theo + quy trình 7 bước (nguồn Bạc Hà).
    await expect(root).toContainText('Căn cước / căn cước công dân');
    await expect(root).toContainText('Bước 1: Lấy số thứ tự tại quầy lễ tân.');
    await expect(root).toContainText('Bước 7: Lĩnh thuốc BHYT.');
    // BHYT NĐ 188/2025: VNeID mức 2, thẻ điện tử/bản giấy, trẻ <6 tuổi, cấp cứu.
    await expect(root).toContainText('VNeID');
    await expect(root).toContainText('Thẻ BHYT bản điện tử hoặc bản giấy');
    await expect(root).toContainText('Trẻ em dưới 6 tuổi');
    await expect(root).toContainText('Cấp cứu');
    // 9 mục chờ bệnh viện điền — hiển thị rõ, không số giả.
    await expect(root).toContainText('Chưa có thông tin — chờ bệnh viện cung cấp');
    await expect(page.getByTestId('pending-gio-tham-benh')).toBeVisible();
    await expect(page.getByTestId('pending-sdt-tung-khoa')).toBeVisible();
    await expect(page.getByTestId('pending-dia-chi')).toBeVisible();
    await expect(root).toContainText('Tổng số mục đang chờ bệnh viện cung cấp trên trang này: 9');
    // Ngày cập nhật + nguồn + giới hạn thật.
    await expect(root).toContainText('Cập nhật ngày 12/12/2026');
    await expect(root).toContainText('Nghị định 188/2025');
    await expect(root).toContainText('không tra cứu được mức hưởng');
    await expect(root).toContainText('không thay thế tư vấn y khoa');
    // Không số điện thoại giả (không link tel:) và không nút ghi/thanh toán.
    await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Thanh toán', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Đặt lịch', exact: true })).toHaveCount(0);
  });

  test('mục lục anchor điều hướng đúng section + nav Shell có mục mới', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/huong-dan');
    await page.getByRole('link', { name: '3. Bảo hiểm y tế (NĐ 188/2025)' }).click();
    await expect(page).toHaveURL(/#bhyt$/);
    await expect(page.locator('#bhyt')).toBeVisible();
    // Nav Shell: mục "Hướng dẫn bệnh nhân" dẫn đúng route.
    await expect(page.getByRole('link', { name: /Hướng dẫn bệnh nhân/ }).first()).toHaveAttribute(
      'href',
      '/huong-dan',
    );
  });
});

test.describe.serial('Sett — in/tải hồ sơ (tính năng #18, dot-16)', () => {
  /**
   * Nút "In / Lưu PDF" dùng chung (components/PrintButton.tsx) trên 5 trang
   * tra cứu: chỉ BẬT khi có dữ liệu thật; rỗng thì disabled kèm ghi chú;
   * bấm nút gọi window.print (stub trong test, KHÔNG in thật ra giấy);
   * disclaimer bản sao hiện trên trang + ở đầu/cuối bản in; print stylesheet
   * ẩn form tra cứu/nav/nút bấm, khối rỗng ẩn khỏi bản in.
   *
   * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần rồi lưu
   * storageState (test-results/dot16-auth.json — đã gitignore, không commit),
   * các test dùng chung phiên đó (mẫu dot-12/dot-14/dot-15). Không test sai
   * mật khẩu (lệnh cấm tích lũy).
   */
  const AUTH_STATE = 'test-results/dot16-auth.json';
  const DISCLAIMER = 'KHÔNG phải bản sao hồ sơ chính thức có đóng dấu';

  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('test-results', { recursive: true });
    const password = process.env.SETT_E2E_PASSWORD;
    if (!password) {
      fs.writeFileSync(AUTH_STATE, JSON.stringify({ cookies: [], origins: [] }));
      return;
    }
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  /** Stub window.print trước khi bấm nút in, rồi đọc cờ đã gọi hay chưa. */
  async function stubPrint(page: import('@playwright/test').Page) {
    await page.evaluate(() => {
      (window as unknown as { __dot16PrintCalled: boolean }).__dot16PrintCalled = false;
      window.print = () => {
        (window as unknown as { __dot16PrintCalled: boolean }).__dot16PrintCalled = true;
      };
    });
  }

  async function printCalled(page: import('@playwright/test').Page) {
    return page.evaluate(
      () => (window as unknown as { __dot16PrintCalled?: boolean }).__dot16PrintCalled === true,
    );
  }

  test('tra-cuu-benh-nhan có dữ liệu: nút in bật, bấm gọi window.print, khối rỗng ẩn khỏi bản in', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tra-cuu-benh-nhan?code=2410120860003');
    await page.getByRole('button', { name: 'Tra cứu bệnh nhân' }).click();
    const root = page.getByTestId('patient-lookup-result');
    await expect(root).toContainText('2410120860003');
    await expect(root).toContainText('Khoa Noi');
    // Nút in dùng chung: bật khi có dữ liệu thật (registration 1 + reg-record 4 dòng).
    const printBtn = page.getByTestId('print-button');
    await expect(printBtn).toBeEnabled();
    await expect(page.getByTestId('print-button-disclaimer')).toContainText(DISCLAIMER);
    await expect(page.getByTestId('print-button-empty-note')).toHaveCount(0);
    // Khối rỗng (đơn hàng, demo 0 dòng) mang class ẩn khỏi bản in.
    await expect(page.getByTestId('section-orders')).toHaveClass(/print-empty-section/);
    await expect(page.getByTestId('section-registration')).not.toHaveClass(/print-empty-section/);
    // Bấm nút in -> window.print được gọi (stub, không in thật).
    await stubPrint(page);
    await printBtn.click();
    expect(await printCalled(page)).toBe(true);
  });

  test('tra-cuu-xet-nghiem rỗng thật: nút in disabled kèm ghi chú, không in khối rỗng', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tra-cuu-xet-nghiem?mzh=2410120860003');
    await page.getByRole('button', { name: 'Tra cứu báo cáo xét nghiệm' }).click();
    const root = page.getByTestId('lis-report-result');
    await expect(root).toContainText('Không tìm thấy báo cáo xét nghiệm');
    const printBtn = page.getByTestId('print-button');
    await expect(printBtn).toBeDisabled();
    await expect(page.getByTestId('print-button-empty-note')).toContainText('Chưa có dữ liệu để in');
    await expect(page.getByTestId('print-button-disclaimer')).toContainText(DISCLAIMER);
  });

  test('lich-su-kham có dữ liệu: nút in bật, bấm gọi window.print, ghi rõ giới hạn lâm sàng', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/lich-su-kham');
    await page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)').fill('10000');
    await page.getByRole('button', { name: 'Xem lịch sử khám' }).click();
    const root = page.getByTestId('visit-timeline-result');
    await expect(root).toContainText('4 lần khám');
    await expect(root).toContainText('Không có chẩn đoán');
    const printBtn = page.getByTestId('print-button');
    await expect(printBtn).toBeEnabled();
    await expect(page.getByTestId('print-button-disclaimer')).toContainText(DISCLAIMER);
    await stubPrint(page);
    await printBtn.click();
    expect(await printCalled(page)).toBe(true);
  });

  test('tom-tat-nam-vien có dữ liệu: nút in bật, 2 khối rỗng ẩn khỏi bản in', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tom-tat-nam-vien');
    await page.getByLabel('Số nội trú (zyh) hoặc số thẻ (kh)').fill('01000');
    await page.getByRole('button', { name: 'Xem tóm tắt đợt nằm viện' }).click();
    const root = page.getByTestId('in-hos-summary-result');
    await expect(page.getByTestId('in-hos-summary-admin')).toBeVisible();
    await expect(root).toContainText('8');
    await expect(page.getByTestId('print-button')).toBeEnabled();
    await expect(page.getByTestId('print-button-disclaimer')).toContainText(DISCLAIMER);
    // Hóa đơn + xét nghiệm demo 0 dòng: 2 khối rỗng mang class ẩn khỏi bản in.
    await expect(page.getByTestId('in-hos-summary-bills')).toHaveClass(/print-empty-section/);
    await expect(page.getByTestId('in-hos-summary-lis')).toHaveClass(/print-empty-section/);
  });

  test('sao-ke-vien-phi rỗng thật: CHỈ 1 nút in trên trang, disabled, không còn nút "In sao kê" cũ', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/sao-ke-vien-phi?code=2410120860003');
    await page.getByRole('button', { name: 'Tra cứu sao kê' }).click();
    const root = page.getByTestId('itemized-statement-result');
    await expect(root).toContainText('không có đơn hàng nào');
    // Một nút in duy nhất (pattern chung dot-16), không còn nút riêng dot-13.
    await expect(page.getByRole('button', { name: 'In / Lưu PDF' })).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'In sao kê' })).toHaveCount(0);
    await expect(page.getByTestId('print-button')).toBeDisabled();
    await expect(page.getByTestId('print-button-empty-note')).toContainText('Chưa có dữ liệu để in');
    await expect(page.getByTestId('print-button-disclaimer')).toContainText(DISCLAIMER);
    // Ngay cả khi rỗng: bản in (Ctrl+P) vẫn có đầu/cuối — header/footer nằm
    // NGOÀI khối rỗng nên không bị print-empty-section ẩn theo.
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByTestId('print-header')).toBeVisible();
    await expect(page.getByTestId('print-header')).toContainText('Bản in sao dữ liệu tra cứu');
    await expect(page.getByTestId('print-footer')).toBeVisible();
    await expect(page.getByTestId('print-footer')).toContainText(DISCLAIMER);
    await expect(page.getByTestId('print-footer')).toContainText('Không in được nội dung lâm sàng');
    await page.emulateMedia({ media: 'screen' });
  });

  test('bản in (print media): form tra cứu + nút bấm ẩn, đầu/cuối bản in hiện', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tra-cuu-benh-nhan?code=2410120860003');
    await page.getByRole('button', { name: 'Tra cứu bệnh nhân' }).click();
    await expect(page.getByTestId('patient-lookup-result')).toContainText('2410120860003');
    // Trên màn hình: đầu/cuối bản in ẩn (chỉ hiện khi in).
    await expect(page.getByTestId('print-header')).toBeHidden();
    await expect(page.getByTestId('print-footer')).toBeHidden();
    // Chuyển sang print media: form + nút in ẩn, đầu/cuối bản in hiện.
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('form[role="search"]')).toBeHidden();
    await expect(page.getByTestId('print-button')).toBeHidden();
    await expect(page.getByTestId('print-header')).toBeVisible();
    await expect(page.getByTestId('print-header')).toContainText('Bản in sao dữ liệu tra cứu');
    await expect(page.getByTestId('print-footer')).toBeVisible();
    await expect(page.getByTestId('print-footer')).toContainText(DISCLAIMER);
    await expect(page.getByTestId('print-footer')).toContainText('Không in được nội dung lâm sàng');
    await page.emulateMedia({ media: 'screen' });
  });
});
