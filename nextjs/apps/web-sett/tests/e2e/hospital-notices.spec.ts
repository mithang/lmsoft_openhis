import { expect, test } from '@playwright/test';

/**
 * E2E #32 — Bảng tin / thông báo bệnh viện (trang tĩnh NỘI BỘ), Sett dot-23.
 *
 * /thong-bao là trang NỘI BỘ (requireOperator, theo mẫu #16 /huong-dan và
 * #29 /so-tay-nhan-vien): không cookie thì middleware rewrite sang /login,
 * đã login mới xem được. Bản công khai ở dot-23 trước đã bị hủy giữa chừng
 * vì sai hướng — file này viết lại theo hành vi nội bộ.
 *
 * LOGIN — ĐÚNG 1 LẦN CHO CẢ FILE (quy tắc cứng sau 3 lần khóa tài khoản):
 * file-level beforeAll login 1 lần qua form UI, lưu storageState vào
 * test-results/dot23-auth.json (gitignore); các describe đã login dùng
 * test.use({ storageState }) — KHÔNG gọi login() trong từng test.
 * Mật khẩu từ env SETT_E2E_PASSWORD (đọc lúc chạy, không ghi vào file/test).
 * Nguồn mật khẩu DUY NHẤT là read-only Sys_UserLogOn.UserPwdPlaintext —
 * KHÔNG lấy từ README (chỉ là placeholder, đã khóa tài khoản 3 lần).
 * KHÔNG test sai mật khẩu. Gặp 1 lần login thất bại thì dừng, không retry.
 * File này KHÔNG có test đăng xuất nên session dùng chung không bị hủy.
 */

const DEMO_USER = '000000';
const AUTH_FILE = 'test-results/dot23-auth.json';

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

test.describe('Sett — #32 bảng tin: yêu cầu đăng nhập', () => {
  test('chưa login vào /thong-bao thì thấy form đăng nhập (middleware rewrite, giữ nguyên URL)', async ({ browser }) => {
    // Middleware N-01: page không cookie bị REWRITE sang /login (không
    // redirect 307) — browser giữ nguyên address bar, nội dung là form login.
    const context = await browser.newContext({ storageState: undefined });
    const page = await context.newPage();
    await page.goto('/thong-bao');
    await expect(page).toHaveURL(/\/thong-bao/);
    await expect(page.getByLabel('Tên đăng nhập')).toBeVisible();
    await expect(page.getByTestId('hospital-notices')).toHaveCount(0);
    await context.close();
  });
});

test.describe('Sett — #32 bảng tin (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  test('đủ 2 tin mẫu + phân loại + nguồn + phạm vi + 4 pending box + giới hạn', async ({ page }) => {
    await page.goto('/thong-bao');
    const board = page.getByTestId('hospital-notices');
    await expect(board).toBeVisible();
    await expect(board).toContainText('Thông báo');
    await expect(board).toContainText('Chỉ nhân viên đăng nhập mới xem được trang này');
    // TOC 3 mục anchor.
    for (const id of ['#danh-sach-thong-bao', '#thong-tin-lien-he', '#gioi-han']) {
      await expect(page.locator(id)).toBeVisible();
    }
    await expect(board).toContainText('1. Danh sách thông báo');
    await expect(board).toContainText('2. Thông tin liên hệ — chờ bệnh viện cung cấp');
    await expect(board).toContainText('3. Giới hạn và nguồn');
    // 2 tin mẫu, nhóm theo phân loại với tiêu đề nhóm.
    await expect(page.getByTestId('notice-lich-nghi-le')).toBeVisible();
    await expect(page.getByTestId('notice-cong-tra-cuu-moi')).toBeVisible();
    await expect(board).toContainText('Lịch nghỉ lễ — thông báo mẫu');
    await expect(board).toContainText('Ra mắt cổng tra cứu mới — thông báo mẫu');
    await expect(board).toContainText('Giờ làm việc');
    await expect(board).toContainText('Quy định');
    // Mọi tin ghi rõ là mẫu + ngày đăng là ngày ví dụ + nguồn + phạm vi.
    await expect(board).toContainText('NỘI DUNG MẪU — chờ bệnh viện duyệt');
    await expect(board).toContainText('Ngày đăng (ví dụ): 12/12/2026');
    await expect(board).toContainText('Ngày đăng (ví dụ): 05/12/2026');
    await expect(board).toContainText('Nguồn: Nội dung mẫu — chờ bệnh viện duyệt');
    await expect(board).toContainText('Phạm vi áp dụng (mẫu): toàn bệnh viện');
    // 4 pending box: giờ làm việc, SĐT, địa chỉ, người liên hệ — chờ bệnh viện.
    for (const id of ['pending-gio-lam-viec', 'pending-sdt-lien-he', 'pending-dia-chi', 'pending-nguoi-lien-he']) {
      const box = page.getByTestId(id);
      await expect(box).toBeVisible();
      await expect(box).toContainText('Chưa có thông tin — chờ bệnh viện cung cấp.');
    }
    await expect(board).toContainText('Giờ làm việc (giờ khám / giờ thăm bệnh)');
    await expect(board).toContainText('Số điện thoại liên hệ');
    await expect(board).toContainText('Địa chỉ bệnh viện');
    await expect(board).toContainText('Người liên hệ (leo thang)');
    // Khung "Giới hạn và nguồn": do bệnh viện cung cấp, sửa file + deploy, không CMS.
    await expect(board).toContainText('Giới hạn và nguồn');
    await expect(board).toContainText('Nội dung do bệnh viện cung cấp');
    await expect(board).toContainText('không có CMS');
    await expect(board).toContainText('12/12/2026');
    await expect(board).toContainText('1.0');
  });

  test('link 2 chiều từ /thong-bao: href tới /huong-dan và /so-tay-nhan-vien đúng', async ({ page }) => {
    await page.goto('/thong-bao');
    await expect(page.getByTestId('link-guide-lich-nghi-le')).toHaveAttribute('href', '/huong-dan');
    await expect(page.getByTestId('link-guide-cong-tra-cuu-moi')).toHaveAttribute('href', '/huong-dan');
    await expect(page.getByTestId('link-patient-guide')).toHaveAttribute('href', '/huong-dan');
    await expect(page.getByTestId('link-staff-handbook')).toHaveAttribute('href', '/so-tay-nhan-vien');
    // Bấm link hướng dẫn đi tới /huong-dan thật.
    await page.getByTestId('link-guide-lich-nghi-le').click();
    await expect(page).toHaveURL(/\/huong-dan/);
    await expect(page.getByTestId('patient-guide')).toBeVisible();
  });

  test('khối "Thông báo quan trọng" trên dashboard: tối đa 2 tin mẫu + link xem tất cả', async ({ page }) => {
    await page.goto('/');
    const block = page.getByTestId('dashboard-hospital-notices');
    await expect(block).toBeVisible();
    await expect(block).toContainText('Thông báo quan trọng');
    await expect(block).toContainText('Lịch nghỉ lễ — thông báo mẫu');
    await expect(block).toContainText('Ra mắt cổng tra cứu mới — thông báo mẫu');
    await expect(block).toContainText('NỘI DUNG MẪU — chờ bệnh viện duyệt');
    await page.getByTestId('link-all-hospital-notices').click();
    await expect(page).toHaveURL(/\/thong-bao/);
    await expect(page.getByTestId('hospital-notices')).toBeVisible();
  });

  test('link tới bảng tin từ /huong-dan hoạt động (2 chiều)', async ({ page }) => {
    await page.goto('/huong-dan');
    await expect(page.getByTestId('link-hospital-notices')).toHaveAttribute('href', '/thong-bao');
    await expect(page.getByTestId('link-hospital-notices')).toContainText('Bảng tin — Thông báo bệnh viện');
    await page.getByTestId('link-hospital-notices').click();
    await expect(page).toHaveURL(/\/thong-bao/);
    await expect(page.getByTestId('hospital-notices')).toBeVisible();
    // Chiều ngược: từ /thong-bao về /huong-dan.
    await page.getByTestId('link-patient-guide').click();
    await expect(page).toHaveURL(/\/huong-dan/);
    await expect(page.getByTestId('patient-guide')).toBeVisible();
  });

  test('nav Shell có mục "Thông báo" dẫn tới /thong-bao', async ({ page }) => {
    await page.goto('/');
    // Khớp theo href trong nav Shell: getByRole name "Thông báo" khớp cả
    // link "Xem tất cả thông báo" ở khối dashboard (strict mode).
    await page.locator('#sett-main-nav a[href="/thong-bao"]').click();
    await expect(page).toHaveURL(/\/thong-bao/);
    await expect(page.getByTestId('hospital-notices')).toBeVisible();
  });

  test('không tràn ngang ở /thong-bao, / và /huong-dan (cỡ chữ mặc định, desktop)', async ({ page }) => {
    await page.goto('/thong-bao');
    await expect(page.getByTestId('hospital-notices')).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBe(0);
    await page.goto('/');
    await expect(page.getByTestId('dashboard-hospital-notices')).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBe(0);
    await page.goto('/huong-dan');
    await expect(page.getByTestId('link-hospital-notices')).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBe(0);
  });
});
