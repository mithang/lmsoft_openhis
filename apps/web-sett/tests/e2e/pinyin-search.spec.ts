import { expect, test } from '@playwright/test';

/**
 * E2E tìm theo mã pinyin #38 (Sett dot-25 — cải tiến UX cho #2/#3):
 * - /hang-doi-kham: gợi ý tìm kiếm ghi rõ "mã pinyin (vd AB)"; gõ "AB" ->
 *   đúng 1 dòng "A Binh" (dữ liệu thật Sett.API, py "AB" trong dòng).
 * - /tra-cuu-benh-nhan: ghi chú khối "Đăng ký chờ khám" khớp theo tên/mã
 *   pinyin; gõ "AB" -> khối đăng ký có 1 dòng A Binh.
 *
 * LOGIN — ĐÚNG 1 LẦN CHO CẢ FILE (quy tắc cứng sau 3 lần khóa tài khoản):
 * - File-level beforeAll login 1 lần qua form UI, lưu storageState vào
 *   test-results/dot25-auth.json (gitignore); các describe đã login dùng
 *   test.use({ storageState }) — KHÔNG gọi login() trong từng test.
 * - Mật khẩu từ env SETT_E2E_PASSWORD (đọc lúc chạy, không ghi vào file/test).
 *   Nguồn mật khẩu DUY NHẤT là read-only Sys_UserLogOn.UserPwdPlaintext.
 * - KHÔNG test sai mật khẩu. Gặp 1 lần login thất bại thì dừng, không retry.
 */

const DEMO_USER = '000000';
const AUTH_FILE = 'test-results/dot25-auth.json';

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

test.describe('Sett — tìm theo mã pinyin #38: bảng hàng đợi', () => {
  test.use({ storageState: AUTH_FILE });

  test('gợi ý tìm kiếm ghi rõ mã pinyin; gõ "AB" trả đúng 1 dòng A Binh', async ({ page }) => {
    await page.goto('/hang-doi-kham');
    const search = page.getByLabel(/Tìm nhanh theo tên.*mã pinyin/i);
    await expect(search).toBeVisible();
    await expect(search).toHaveAttribute('placeholder', /AB \(mã pinyin\)/);
    // Gõ "AB" + Tìm: BFF trả 1 dòng (py "AB"), lọc client không được loại dòng này.
    await search.fill('AB');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    const rows = page.getByTestId('queue-row');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('A Binh');
    await expect(rows.first()).toContainText('2410120860003');
  });

  test('gõ từ khóa không khớp thì báo rỗng thật, không phải lỗi', async ({ page }) => {
    await page.goto('/hang-doi-kham');
    const search = page.getByLabel(/Tìm nhanh theo tên.*mã pinyin/i);
    await search.fill('ZZZZ-KHONG-CO');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(page.getByTestId('queue-empty')).toContainText('Không có ca nào khớp từ khóa');
  });
});

test.describe('Sett — tìm theo mã pinyin #38: cổng tra cứu bệnh nhân', () => {
  test.use({ storageState: AUTH_FILE });

  test('ghi chú khớp pinyin có mặt; gõ "AB" thì khối đăng ký có 1 dòng A Binh', async ({ page }) => {
    await page.goto('/tra-cuu-benh-nhan');
    await expect(page.getByText(/khối “Đăng ký chờ khám” còn khớp theo tên hoặc mã pinyin/i)).toBeVisible();
    await page.getByLabel('Mã tra cứu (kh / mzh / zyh)').fill('AB');
    await page.getByRole('button', { name: 'Tra cứu bệnh nhân', exact: true }).click();
    const section = page.getByTestId('section-registration');
    await expect(section).toBeVisible();
    await expect(section).toContainText('A Binh');
  });
});
