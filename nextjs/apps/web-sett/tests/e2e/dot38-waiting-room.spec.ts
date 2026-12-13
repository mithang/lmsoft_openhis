import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-38 — Màn hình phòng chờ kết hợp #43 (web-sett).
 *
 * Dữ liệu thật đã biết (probe live 2026-12-12):
 * - Hàng đợi: 1 ca duy nhất mzh 2410120860003 "A Binh", Khoa Noi, queno 3,
 *   ysxm null ("Chưa phân bác sĩ"), ghsj 2024-10-12 17:08:11.
 * - Thông báo #32: đúng 2 tin mẫu (lich-nghi-le, cong-tra-cuu-moi), xoay
 *   vòng mỗi 12 giây.
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (tests/e2e/.auth/dot38-auth.json — KHÔNG dùng
 * test-results/ vì Playwright xóa thư mục đó mỗi lần chạy test, bài học
 * dot-30). Chạy lại spec thì tái dùng phiên đã lưu (guard theo kích thước
 * file) — 0 login thêm. Script chụp ảnh tái dùng đúng file auth này —
 * KHÔNG login thêm. Không test sai mật khẩu. TTS chỉ assert trạng thái UI
 * (Firefox headless không có giọng vi-VN, onend có thể không bắn — bài học
 * dot-32), không assert âm thanh thật.
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot38-auth.json';

test.describe.serial('Sett dot-38 — Màn hình phòng chờ #43', () => {
  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('tests/e2e/.auth', { recursive: true });
    // Tái dùng phiên đã lưu (chạy lại spec / script chụp ảnh) — 0 login thêm.
    if (fs.existsSync(AUTH_STATE) && fs.statSync(AUTH_STATE).size > 100) return;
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

  test('chưa đăng nhập vào /man-hinh-phong-cho thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/man-hinh-phong-cho');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await ctx.close();
  });

  test('màn hình TV: 1 ca chờ thật số lớn + khung gọi số + thông báo xoay vòng, không menu staff', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/man-hinh-phong-cho');
    await expect(page.getByRole('heading', { name: /Màn hình phòng chờ/ })).toBeVisible();

    const tv = page.getByTestId('waiting-room-tv');
    await expect(tv).toBeVisible();

    // (a) Bảng hàng đợi chế độ TV: data-mode tv, 1 ca thật, số lớn.
    const board = page.getByTestId('queue-board');
    await expect(board).toHaveAttribute('data-mode', 'tv');
    const row = page.getByTestId('queue-row');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('A Binh');
    // Khoa chỉ ở tiêu đề nhóm (như QueueBoard), không lặp trong từng dòng
    // (bài học dot-36: assert sai vị trí "Khoa Noi").
    await expect(page.getByTestId('queue-group')).toContainText('Khoa Noi');
    await expect(page.getByTestId('queue-tv-status')).toContainText('Tự làm mới mỗi 60 giây');
    // Không có ô tìm nhanh / nút Xuất CSV trên màn hình công khai.
    await expect(page.getByLabel(/Tìm nhanh theo tên/)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Xuất CSV/ })).toHaveCount(0);

    // Không có menu nhân viên (Shell): không link "Tổng quan", không nút Đăng xuất.
    await expect(page.getByRole('link', { name: 'Tổng quan', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Đăng xuất/ })).toHaveCount(0);

    // (b) Khung gọi số: panel + nút "Bật âm thanh" hiện, chưa gọi ca nào.
    await expect(page.getByTestId('call-number-panel')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bật âm thanh' })).toBeVisible();
    await expect(page.getByTestId('now-calling-empty')).toBeVisible();

    // (c) Khối thông báo: tin đầu tiên + badge mẫu + chỉ số 1/2.
    const notices = page.getByTestId('waiting-room-notices');
    await expect(notices).toBeVisible();
    await expect(notices).toContainText('NỘI DUNG MẪU — chờ bệnh viện duyệt');
    await expect(page.getByTestId('waiting-room-notice')).toHaveAttribute(
      'data-notice-id',
      'lich-nghi-le',
    );
    await expect(notices).toContainText('Tin 1/2');
  });

  test('gọi số trên màn hình TV: bật âm thanh rồi gọi ca đang chờ -> bảng lớn hiện số 3', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/man-hinh-phong-cho');
    await page.getByTestId('queue-board').waitFor();

    // 1 lần chạm mở khóa âm thanh (trình duyệt chặn autoplay).
    await page.getByRole('button', { name: 'Bật âm thanh' }).click();
    await expect(page.getByText('Đã bật âm thanh', { exact: true })).toBeVisible();

    // Gọi số ca đang chờ duy nhất.
    await page
      .getByRole('button', { name: /Gọi số 3 bệnh nhân A Binh/ })
      .click();
    const display = page.getByTestId('call-display');
    await expect(display).toContainText('Mời số');
    await expect(display).toContainText('A Binh');
    await expect(display).toContainText('Khoa Noi');
    // "Vừa gọi" giữ 1 lượt.
    await expect(page.getByTestId('recent-call')).toHaveCount(1);
    await expect(page.getByTestId('recent-call')).toContainText('A Binh');
  });

  test('thông báo xoay vòng: bấm "Tin tiếp theo" -> sang tin thứ hai', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/man-hinh-phong-cho');
    const notices = page.getByTestId('waiting-room-notices');
    await expect(notices).toBeVisible();
    await page.getByTestId('waiting-room-next-notice').click();
    await expect(page.getByTestId('waiting-room-notice')).toHaveAttribute(
      'data-notice-id',
      'cong-tra-cuu-moi',
    );
    await expect(notices).toContainText('Tin 2/2');
  });
});
