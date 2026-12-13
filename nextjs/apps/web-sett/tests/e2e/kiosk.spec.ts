import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/**
 * E2E #22 — Chế độ kiosk tự phục vụ (dot-31).
 *
 * LOGIN — ĐÚNG 1 LẦN CHO CẢ FILE (quy tắc cứng sau 3 lần khóa tài khoản):
 * file-level beforeAll login 1 lần qua form UI, lưu storageState vào
 * tests/e2e/.auth/dot33-auth.json (NGOÀI test-results/ — Playwright xóa
 * test-results/ khi bắt đầu mỗi lần chạy `playwright test` nên file auth
 * trong đó sẽ mất; xem bài học dot-31); các describe đã login dùng
 * test.use({ storageState }) — KHÔNG gọi login() trong từng test.
 * Mật khẩu từ env SETT_E2E_PASSWORD (đọc lúc chạy, không ghi vào file/test).
 * Nguồn mật khẩu DUY NHẤT là read-only Sys_UserLogOn.UserPwdPlaintext —
 * KHÔNG lấy từ README (chỉ là placeholder, đã khóa tài khoản 3 lần).
 * KHÔNG test sai mật khẩu. Gặp 1 lần login thất bại thì dừng, không retry.
 * File này KHÔNG có test đăng xuất nên session dùng chung không bị hủy.
 *
 * Dữ liệu thật: ca chờ duy nhất mzh 2410120860003, queno 3, "A Binh",
 * Khoa Noi, ghsj 2024-10-12 17:08:11, kh 10000 (reg-record?mzh=... trả
 * kh 10000) qua BFF /api/sett/registration đã wire cho #2/#3. LƯU Ý DỮ
 * LIỆU (probe live dot-31 + dot-33): q=10000 (số thẻ) trả 0 dòng ở
 * registration — proc chỉ LIKE theo tên/mzh/py/blh, không khớp theo kh —
 * nhưng reg-record?kh=10000 trả 4 lần khám (mới nhất 2410221740001
 * 22/10/2024 17:33, chỉ 2410120860003 có ca chờ) nên từ dot-33 kiosk TỰ
 * SUY mzh từ reg-record rồi cho bệnh nhân chọn lần khám (quyết user
 * 2026-12-12 ~16:53 ICT). Lưu ý: "A Binh" che tên vẫn là "A Binh" (từ "A" chỉ có 1 chữ cái, từ cuối "Binh" giữ nguyên theo quy
 * tắc che) — test assert quy tắc che qua dòng ghi chú trên trang thay vì
 * tên đã đổi.
 */

const DEMO_USER = '000000';
const AUTH_FILE = 'tests/e2e/.auth/dot33-auth.json';

test.beforeAll(async ({ browser }) => {
  // Auth đã lưu từ lần chạy trước thì tái dùng — KHÔNG login lại (giữ mức
  // 1 lần login cho cả vòng build; session còn hạn 30 phút trượt).
  if (existsSync(AUTH_FILE)) return;
  const password = process.env.SETT_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
  const context = await browser.newContext({ storageState: undefined });
  const page = await context.newPage();
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
  await context.storageState({ path: AUTH_FILE });
  await context.close();
});

test.describe('Sett — #22 kiosk tự phục vụ (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  test('màn hình chào: 2 nút lớn + banner giới hạn + đếm ngược, không lộ menu nhân viên', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/kiosk');
    await expect(page.getByTestId('kiosk-home')).toBeVisible();
    await expect(page.getByTestId('kiosk-go-lookup')).toBeVisible();
    await expect(page.getByTestId('kiosk-go-queue')).toBeVisible();
    await expect(page.getByTestId('kiosk-go-lookup')).toContainText('Tra cứu bằng mã thẻ');
    await expect(page.getByTestId('kiosk-go-queue')).toContainText('Xem bảng hàng đợi');
    // Banner giới hạn thật trên mọi trang kiosk.
    const banner = page.getByTestId('kiosk-limits-banner');
    await expect(banner).toContainText('CHỈ tra cứu + in phiếu số chờ');
    await expect(banner).toContainText('KHÔNG tự đăng ký khám mới');
    await expect(banner).toContainText('KHÔNG đổi trạng thái check-in');
    await expect(banner).toContainText('kh 10000');
    // Đếm ngược tự reset: chỉ assert định dạng (số giây đếm xuống mỗi giây
    // nên giá trị tuyệt đối 60 sẽ trượt ngay sau 1 giây — không assert "60").
    await expect(page.getByTestId('kiosk-countdown')).toContainText(/Tự trở về màn hình chào sau \d+ giây/);
    await expect(page.getByTestId('kiosk-end-session')).toBeVisible();
    // Không lộ menu nhân viên / link ra trang nội bộ (vd cổng tra cứu nội bộ).
    await expect(page.getByRole('link', { name: /Tra cứu bệnh nhân/ })).toHaveCount(0);
    await expect(page.locator('a[href="/tra-cuu-benh-nhan"]')).toHaveCount(0);
    await expect(page.locator('a[href="/hang-doi-kham"]')).toHaveCount(0);
  });

  test('tra cứu kiosk: gõ mã 2410120860003 → đúng ca chờ thật + tên đã che + nút in phiếu, không hiện chi tiết hồ sơ', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/kiosk/tra-cuu');
    await expect(page.getByTestId('kiosk-lookup')).toBeVisible();
    // Trạng thái camera: Firefox không có BarcodeDetector → hiện rõ "không hỗ trợ".
    await expect(page.getByTestId('kiosk-camera-status')).toContainText('không hỗ trợ quét mã bằng camera');
    await expect(page.getByTestId('kiosk-camera-start')).toBeDisabled();
    // Ghi rõ quy tắc che tên trên trang.
    await expect(page.getByTestId('kiosk-lookup')).toContainText('N*** V*** An');

    await page.getByTestId('kiosk-code-input').fill('2410120860003');
    await page.getByTestId('kiosk-lookup-submit').click();
    const result = page.getByTestId('kiosk-lookup-result');
    await expect(result).toBeVisible();
    const row = page.getByTestId('kiosk-registration-row').first();
    await expect(row).toBeVisible();
    await expect(row).toContainText('3');
    await expect(row).toContainText('Khoa Noi');
    await expect(row).toContainText('A Binh');
    await expect(row).toContainText('12/10/2024');
    // Chỉ hiện khối đăng ký chờ khám: không có chi tiết hồ sơ/đơn/nội trú/xét nghiệm.
    await expect(result).toContainText('Chi tiết hồ sơ xem tại quầy lễ tân');
    await expect(page.getByTestId('section-reg-record')).toHaveCount(0);
    await expect(page.getByTestId('section-orders')).toHaveCount(0);
    // Nút in phiếu số chờ trên dòng đăng ký.
    await expect(row.getByTestId('queue-ticket-button')).toBeVisible();
  });

  test('tra cứu kiosk: gõ số thẻ 10000 → tự suy ra 4 lần khám, chọn mzh 2410120860003 → đúng ca chờ thật', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/kiosk/tra-cuu');
    await page.getByTestId('kiosk-code-input').fill('10000');
    await page.getByTestId('kiosk-lookup-submit').click();
    // Đăng ký trả rỗng với số thẻ (proc q không khớp theo kh) → kiosk tự suy
    // mzh từ reg-record, hiện danh sách 4 lần khám để bệnh nhân chọn.
    const picker = page.getByTestId('kiosk-visit-picker');
    await expect(picker).toBeVisible();
    await expect(picker).toContainText('4 lần khám');
    await expect(page.getByTestId('kiosk-visit-choice')).toHaveCount(4);
    await expect(page.getByTestId('kiosk-lookup-result')).toHaveCount(0);
    // Chọn lần khám đang chờ (mzh 2410120860003) → đúng ca chờ thật như nhập mzh trực tiếp.
    await page.getByTestId('kiosk-visit-choice').filter({ hasText: '2410120860003' }).click();
    const row = page.getByTestId('kiosk-registration-row').first();
    await expect(row).toBeVisible();
    await expect(row).toContainText('3');
    await expect(row).toContainText('Khoa Noi');
    await expect(row).toContainText('A Binh');
    await expect(row).toContainText('12/10/2024');
    await expect(row.getByTestId('queue-ticket-button')).toBeVisible();
  });

  test('in phiếu số chờ: stub window.print, assert nội dung phiếu (tra cứu)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      (window as unknown as { __printCalls?: number }).__printCalls = 0;
      window.print = () => {
        (window as unknown as { __printCalls: number }).__printCalls += 1;
      };
    });
    await page.goto('/kiosk/tra-cuu');
    await page.getByTestId('kiosk-code-input').fill('2410120860003');
    await page.getByTestId('kiosk-lookup-submit').click();
    const row = page.getByTestId('kiosk-registration-row').first();
    await expect(row).toBeVisible();
    await row.getByTestId('queue-ticket-button').click();
    const ticket = page.getByTestId('queue-ticket-print');
    await expect(ticket).toBeAttached();
    await expect(ticket).toContainText('Số thứ tự: 3');
    await expect(ticket).toContainText('Khoa: Khoa Noi');
    await expect(ticket).toContainText('Giờ đăng ký:');
    await expect(ticket).toContainText('Mã tra cứu: 24**********3');
    await expect(ticket).toContainText('Phiếu tra cứu tại kiosk — không phải giấy hẹn khám');
    await expect(ticket).toContainText('KHÔNG phải bản sao hồ sơ chính thức có đóng dấu');
    // window.print() gọi qua setTimeout(0) sau khi phiếu render — chờ stub
    // được gọi thay vì đọc ngay (tránh race với effect).
    await page.waitForFunction(
      () => (window as unknown as { __printCalls?: number }).__printCalls === 1,
      undefined,
      { timeout: 10_000 },
    );
    const printCalls = await page.evaluate(
      () => (window as unknown as { __printCalls?: number }).__printCalls,
    );
    await expect(printCalls).toBe(1);
  });

  test('tự reset sau không chạm: ?idle=10 → ~11s về màn hình chào + dữ liệu đã xóa', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/kiosk/tra-cuu?idle=10');
    await expect(page.getByTestId('kiosk-countdown')).toContainText('10 giây');
    await page.getByTestId('kiosk-code-input').fill('2410120860003');
    await page.getByTestId('kiosk-lookup-submit').click();
    await expect(page.getByTestId('kiosk-registration-row').first()).toBeVisible();
    // Không chạm gì thêm: hết 10 giây → về màn hình chào.
    await expect(page.getByTestId('kiosk-home')).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/kiosk$/);
    // Dữ liệu đã xóa: quay lại trang tra cứu thì ô mã trống, không còn kết quả.
    await page.goto('/kiosk/tra-cuu');
    await expect(page.getByTestId('kiosk-code-input')).toHaveValue('');
    await expect(page.getByTestId('kiosk-lookup-result')).toHaveCount(0);
  });

  test('nút Kết thúc phiên reset ngay về màn hình chào', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/kiosk/tra-cuu');
    await page.getByTestId('kiosk-code-input').fill('2410120860003');
    await page.getByTestId('kiosk-lookup-submit').click();
    await expect(page.getByTestId('kiosk-registration-row').first()).toBeVisible();
    await page.getByTestId('kiosk-end-session').click();
    await expect(page.getByTestId('kiosk-home')).toBeVisible();
    await expect(page).toHaveURL(/\/kiosk$/);
  });

  test('bảng hàng đợi kiosk: có dòng chờ + nút in phiếu, KHÔNG panel gọi số / Xuất CSV / ô tìm tên', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/kiosk/hang-doi');
    await expect(page.getByTestId('queue-board')).toBeVisible();
    // Tên khoa ở tiêu đề nhóm (dòng chờ không lặp lại tên khoa).
    await expect(page.getByTestId('queue-group').first()).toContainText('Khoa Noi');
    const row = page.getByTestId('queue-row').first();
    await expect(row).toBeVisible();
    await expect(row).toContainText('3');
    await expect(row).toContainText('A Binh');
    await expect(row.getByTestId('queue-ticket-button')).toBeVisible();
    // Thao tác nhân viên đã ẩn: panel gọi số, nút Xuất CSV, ô tìm nhanh theo tên.
    await expect(page.getByTestId('call-number-panel')).toHaveCount(0);
    await expect(page.getByTestId('csv-export-button-wrap')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Gọi số 3 bệnh nhân A Binh', exact: true })).toHaveCount(0);
    await expect(
      page.getByLabel('Tìm nhanh theo tên, số khám bệnh, số bệnh án hoặc mã pinyin'),
    ).toHaveCount(0);
    // Banner giới hạn + đếm ngược vẫn có trên trang hàng đợi kiosk.
    await expect(page.getByTestId('kiosk-limits-banner')).toContainText('CHỈ tra cứu + in phiếu số chờ');
    await expect(page.getByTestId('kiosk-countdown')).toBeVisible();
  });
});
