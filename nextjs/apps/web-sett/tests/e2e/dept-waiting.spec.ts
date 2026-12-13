import { expect, test } from '@playwright/test';

/**
 * E2E "Khoa đang khám hôm nay" #34 (Sett dot-28):
 * - /khoa-dang-kham: đúng 1 dòng Khoa Noi, 1 ca chờ, giờ đăng ký sớm nhất
 *   khớp hàng đợi #3 (dữ liệu thật Sett.API, demo 1 ca mzh 2410120860003).
 * - Bấm khoa -> /hang-doi-kham?khoa=<tên khoa>: banner lọc + bảng chỉ còn
 *   dòng của khoa đó; khoa không khớp -> trạng thái rỗng rõ ràng + Xóa lọc.
 * - Tràn ngang = 0 ở desktop 1440x900 và mobile 390x844 (viewport thường,
 *   không is_mobile) cho cả 2 trang.
 *
 * LOGIN — ĐÚNG 1 LẦN CHO CẢ FILE (quy tắc cứng sau 3 lần khóa tài khoản):
 * - File-level beforeAll login 1 lần qua form UI, lưu storageState vào
 *   test-results/dot28-auth.json (gitignore); các test dùng
 *   test.use({ storageState }) — KHÔNG gọi login() trong từng test.
 * - Mật khẩu từ env SETT_E2E_PASSWORD (đọc lúc chạy, không ghi vào file/test).
 *   Nguồn mật khẩu DUY NHẤT là read-only Sys_UserLogOn.UserPwdPlaintext.
 * - KHÔNG test sai mật khẩu. Gặp 1 lần login thất bại thì dừng, không retry.
 */

const DEMO_USER = '000000';
const AUTH_FILE = 'test-results/dot28-auth.json';

test.beforeAll(async ({ browser }) => {
  const password = process.env.SETT_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
  // test.use({ storageState }) ở cấp describe cũng áp lên beforeAll (bài học
  // dot-12): tạo context riêng với storageState: undefined.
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

test.describe('Sett — Khoa đang khám hôm nay #34', () => {
  test.use({ storageState: AUTH_FILE });

  test('khoa-dang-kham: 1 dòng Khoa Noi, 1 ca chờ, giờ sớm nhất khớp hàng đợi #3', async ({ page }) => {
    // Lấy giờ đăng ký đã format từ hàng đợi #3 trước (dữ liệu thật).
    await page.goto('/hang-doi-kham');
    const queueRow = page.getByTestId('queue-row').first();
    await expect(queueRow).toContainText('A Binh');
    const queueText = (await queueRow.textContent()) ?? '';
    const timeMatch = queueText.match(/\d{2}:\d{2}:\d{2} \d{2}\/\d{2}\/\d{4}/);
    expect(timeMatch, 'hàng đợi #3 phải hiện giờ đăng ký đã format').not.toBeNull();

    await page.goto('/khoa-dang-kham');
    const rows = page.getByTestId('dept-waiting-row');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Khoa Noi');
    await expect(rows.first()).toContainText('1 ca chờ');
    await expect(rows.first()).toContainText(timeMatch![0]);
  });

  test('bấm khoa -> hang-doi-kham?khoa=... đã lọc: banner + chỉ dòng của khoa đó', async ({ page }) => {
    await page.goto('/khoa-dang-kham');
    await page.getByRole('link', { name: 'Khoa Noi', exact: true }).first().click();
    await expect(page).toHaveURL(/\/hang-doi-kham\?khoa=Khoa%20Noi/);
    const banner = page.getByTestId('queue-dept-filter-banner');
    await expect(banner).toContainText('Đang lọc theo khoa: Khoa Noi — 1 ca');
    await expect(banner.getByRole('link', { name: 'Xóa lọc' })).toBeVisible();
    await expect(banner.getByRole('link', { name: /Về danh sách khoa/ })).toBeVisible();
    const rows = page.getByTestId('queue-row');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('A Binh');
    // Chỉ còn nhóm của khoa đã lọc.
    const groups = page.getByTestId('queue-group');
    await expect(groups).toHaveCount(1);
    await expect(groups.first()).toHaveAttribute('data-dept', 'Khoa Noi');
  });

  test('khoa không khớp dòng nào -> trạng thái rỗng rõ ràng + Xóa lọc về không lọc', async ({ page }) => {
    await page.goto('/hang-doi-kham?khoa=Khoa%20Khong%20Co');
    await expect(page.getByTestId('queue-dept-filter-banner')).toContainText(
      'Đang lọc theo khoa: Khoa Khong Co — 0 ca',
    );
    await expect(page.getByTestId('queue-empty')).toContainText('Không có ca chờ ở khoa Khoa Khong Co lúc này');
    await page.getByTestId('queue-empty').getByRole('link', { name: 'Xóa lọc' }).click();
    await expect(page).toHaveURL(/\/hang-doi-kham$/);
    await expect(page.getByTestId('queue-dept-filter-banner')).toHaveCount(0);
    await expect(page.getByTestId('queue-row').first()).toContainText('A Binh');
  });

  test('tràn ngang = 0 ở desktop 1440x900 và mobile 390x844 cho cả 2 trang', async ({ page }) => {
    const checkOverflow = async () =>
      page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto('/khoa-dang-kham');
      await expect(page.getByTestId('dept-waiting-row').first()).toBeVisible();
      expect(await checkOverflow(), `tràn ngang /khoa-dang-kham ${width}x${height}`).toBe(0);
      await page.goto('/hang-doi-kham?khoa=Khoa%20Noi');
      await expect(page.getByTestId('queue-row').first()).toBeVisible();
      expect(await checkOverflow(), `tràn ngang /hang-doi-kham?khoa= ${width}x${height}`).toBe(0);
    }
  });
});
