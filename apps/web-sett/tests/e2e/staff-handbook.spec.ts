import { expect, test } from '@playwright/test';

/**
 * E2E #29 — Sổ tay nhân viên (trang tĩnh), Sett dot-22.
 *
 * LOGIN — ĐÚNG 1 LẦN CHO CẢ FILE (quy tắc cứng sau 3 lần khóa tài khoản):
 * file-level beforeAll login 1 lần qua form UI, lưu storageState vào
 * test-results/dot22-auth.json (gitignore); các describe đã login dùng
 * test.use({ storageState }) — KHÔNG gọi login() trong từng test.
 * Mật khẩu từ env SETT_E2E_PASSWORD (đọc lúc chạy, không ghi vào file/test).
 * Nguồn mật khẩu DUY NHẤT là read-only Sys_UserLogOn.UserPwdPlaintext —
 * KHÔNG lấy từ README (chỉ là placeholder, đã khóa tài khoản 3 lần).
 * KHÔNG test sai mật khẩu. Gặp 1 lần login thất bại thì dừng, không retry.
 * File này KHÔNG có test đăng xuất nên session dùng chung không bị hủy.
 */

const DEMO_USER = '000000';
const AUTH_FILE = 'test-results/dot22-auth.json';

test.beforeAll(async ({ browser }) => {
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

test.describe('Sett — #29 sổ tay nhân viên: yêu cầu đăng nhập', () => {
  test('chưa login vào /so-tay-nhan-vien thì thấy form đăng nhập (middleware rewrite, giữ nguyên URL)', async ({ browser }) => {
    // Middleware N-01: page không cookie bị REWRITE sang /login (không
    // redirect 307) — browser giữ nguyên address bar, nội dung là form login.
    const context = await browser.newContext({ storageState: undefined });
    const page = await context.newPage();
    await page.goto('/so-tay-nhan-vien');
    await expect(page).toHaveURL(/\/so-tay-nhan-vien/);
    await expect(page.getByLabel('Tên đăng nhập')).toBeVisible();
    await expect(page.getByTestId('staff-handbook')).toHaveCount(0);
    await context.close();
  });
});

test.describe('Sett — #29 sổ tay nhân viên (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  test('hiện đủ 5 mục + bảng mã trạng thái đúng giá trị thật + pending box leo thang', async ({ page }) => {
    await page.goto('/so-tay-nhan-vien');
    const book = page.getByTestId('staff-handbook');
    await expect(book).toBeVisible();
    await expect(book).toContainText('Sổ tay nhân viên');
    await expect(book).toContainText('12/12/2026');
    await expect(book).toContainText('1.0');
    // 5 mục anchor.
    for (const id of ['#dang-ky-kham', '#ma-trang-thai', '#hai-dinh-danh', '#cach-dung-trang', '#leo-thang']) {
      await expect(page.locator(id)).toBeVisible();
    }
    await expect(book).toContainText('Quy trình đăng ký khám — 7 bước');
    await expect(book).toContainText('Bảng mã trạng thái hay gặp');
    await expect(book).toContainText('Hai định danh trước khi mở hồ sơ');
    await expect(book).toContainText('Cách dùng các trang portal');
    await expect(book).toContainText('Đường dây leo thang');
    // Bảng mã: giá trị thật đã thấy.
    await expect(book).toContainText('普通门诊');
    await expect(book).toContainText('待就诊');
    await expect(book).toContainText('Tu chi tra');
    await expect(book).toContainText('Đã xuất viện (mã 3)');
    await expect(book).toContainText('正常挂号');
    await expect(book).toContainText('chưa dịch');
    // Mã chưa gặp ghi "chưa có ví dụ".
    await expect(book).toContainText('chưa có ví dụ');
    // Ví dụ thật demo + checklist + 2 định danh.
    await expect(book).toContainText('2410120860003');
    await expect(book).toContainText('A Binh');
    await expect(book).toContainText('Checklist trước khi bệnh nhân rời quầy');
    await expect(book).toContainText('Khóa màn hình');
    // Pending box leo thang: chờ bệnh viện điền số, không bịa số.
    const pending = page.getByTestId('pending-so-leo-thang');
    await expect(pending).toBeVisible();
    await expect(pending).toContainText('Chưa có thông tin — chờ bệnh viện cung cấp.');
    // Giới hạn: sổ tay vận hành, không thay thế quy chế chuyên môn.
    await expect(book).toContainText('KHÔNG thay thế quy chế chuyên môn');
  });

  test('link nội bộ trong sổ tay tới đúng trang đã có', async ({ page }) => {
    await page.goto('/so-tay-nhan-vien');
    const book = page.getByTestId('staff-handbook');
    // Scope vào container sổ tay: nav Shell cũng có link trùng tên.
    await book.getByRole('link', { name: 'Bảng hàng đợi khám' }).click();
    await expect(page).toHaveURL(/\/hang-doi-kham/);
    await page.goto('/so-tay-nhan-vien');
    await book.getByRole('link', { name: 'Tra cứu cách dùng thuốc' }).click();
    await expect(page).toHaveURL(/\/tra-cuu-cach-dung-thuoc/);
    await page.goto('/so-tay-nhan-vien');
    await book.getByRole('link', { name: /Sao kê viện phí/ }).click();
    await expect(page).toHaveURL(/\/sao-ke-vien-phi/);
  });

  test('link tới sổ tay từ /huong-dan hoạt động', async ({ page }) => {
    await page.goto('/huong-dan');
    await page.getByTestId('link-staff-handbook').click();
    await expect(page).toHaveURL(/\/so-tay-nhan-vien/);
    await expect(page.getByTestId('staff-handbook')).toBeVisible();
  });

  test('copy "Giới hạn thật" ở dashboard đã sửa theo #36 (dot-21 follow-up)', async ({ page }) => {
    await page.goto('/dashboard-van-hanh');
    const limits = page.getByTestId('ops-dashboard-limits');
    await expect(limits).toBeVisible();
    await expect(limits).toContainText(
      'Không có doanh thu tổng — chỉ phí khám đã trả của ca đang chờ, không đọc đơn hàng.',
    );
  });

  test('không tràn ngang ở /so-tay-nhan-vien (cỡ chữ mặc định, desktop)', async ({ page }) => {
    await page.goto('/so-tay-nhan-vien');
    await expect(page.getByTestId('staff-handbook')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});
