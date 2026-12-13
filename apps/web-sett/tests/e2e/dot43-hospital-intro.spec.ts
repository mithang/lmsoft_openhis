import { expect, test, type Page } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-43 — Trang giới thiệu bệnh viện #48 (web-sett, trang tĩnh).
 *
 * Trang NỘI BỘ (requireOperator, theo mẫu #16 /huong-dan và #32
 * /thong-bao): khung + nội dung chung làm được ngay; 5 field chờ bệnh
 * viện điền (tên các khoa, giờ làm việc, địa chỉ, SĐT, sơ đồ đến viện)
 * hiển thị rõ "Chưa có thông tin — chờ bệnh viện cung cấp". KHÔNG bịa
 * giờ/địa chỉ/SĐT/tên khoa; KHÔNG copy nội dung #16/#32 sang làm như
 * nội dung mới (chỉ link sang 2 trang đó).
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (tests/e2e/.auth/dot43-auth.json — KHÔNG dùng
 * test-results/ vì Playwright xóa thư mục đó mỗi lần chạy test, bài học
 * dot-30). Chạy lại spec thì tái dùng phiên đã lưu (guard theo kích thước
 * file) — 0 login thêm. Script chụp ảnh tái dùng đúng file auth này —
 * KHÔNG login thêm. Không test sai mật khẩu.
 *
 * Bài học dot-42 (fill-before-hydrate, cùng lớp lỗi dot-30): chờ heading
 * login hiện → fill → verify input_value() cả 2 ô → fill lại tối đa 3 lần
 * → mới click.
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot43-auth.json';

async function fillVerified(page: Page, label: RegExp, value: string) {
  const input = page.getByLabel(label);
  for (let attempt = 0; attempt < 3; attempt++) {
    await input.fill(value);
    if ((await input.inputValue()) === value) return;
  }
  throw new Error(`Không fill được ô ${label} sau 3 lần (hydrate reset)`);
}

test.describe.serial('Sett dot-43 — Trang giới thiệu bệnh viện #48', () => {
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
    await page.goto('/login', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await fillVerified(page, /Tên đăng nhập/i, DEMO_USER);
    await fillVerified(page, /Mật khẩu/i, password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('chưa đăng nhập vào /gioi-thieu thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/gioi-thieu');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await ctx.close();
  });

  test('trang giới thiệu: đủ 5 pending box "Chưa có thông tin", không bịa giờ/SĐT/địa chỉ', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/gioi-thieu');
    await expect(page.getByRole('heading', { name: 'Giới thiệu bệnh viện' })).toBeVisible();
    await expect(page.getByText('NỘI DUNG MẪU — chờ bệnh viện duyệt')).toBeVisible();
    // Đúng 5 field chờ bệnh viện điền.
    for (const id of ['danh-sach-khoa', 'gio-lam-viec', 'dia-chi', 'sdt-lien-he', 'so-do-den-vien']) {
      const box = page.getByTestId(`pending-${id}`);
      await expect(box).toBeVisible();
      await expect(box).toContainText('Chưa có thông tin — chờ bệnh viện cung cấp.');
    }
    await expect(page.getByTestId('pending-danh-sach-khoa')).toContainText('Danh sách các khoa');
    await expect(page.getByTestId('pending-gio-lam-viec')).toContainText('Giờ làm việc');
    await expect(page.getByTestId('pending-dia-chi')).toContainText('Địa chỉ bệnh viện');
    await expect(page.getByTestId('pending-sdt-lien-he')).toContainText('Số điện thoại liên hệ');
    await expect(page.getByTestId('pending-so-do-den-vien')).toContainText('Sơ đồ đến viện');
    // Không có số điện thoại / giờ thật nào bịa ra.
    const bodyText = (await page.locator('body').innerText()) ?? '';
    expect(bodyText).not.toContain('tel:');
    expect(bodyText).not.toMatch(/1900|1800/);
    expect(bodyText).not.toMatch(/0\d{9,10}/);
    // Khung giới hạn + phiên bản.
    await expect(page.getByRole('heading', { name: 'Giới hạn và nguồn' })).toBeVisible();
    await expect(page.getByText(/Phiên bản 1\.0 — cập nhật 12\/12\/2026/)).toBeVisible();
  });

  test('trang giới thiệu: link sang /huong-dan và /thong-bao dẫn đúng', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/gioi-thieu');
    // exact: sidebar + box "Xem thêm" đều có link /huong-dan — chỉ bấm link
    // trong box "Xem thêm" (tên khớp chính xác).
    await page.getByRole('link', { name: 'Hướng dẫn bệnh nhân', exact: true }).click();
    await expect(page).toHaveURL(/\/huong-dan$/);
    await page.goto('/gioi-thieu');
    await page.getByRole('link', { name: 'Bảng tin bệnh viện', exact: true }).click();
    await expect(page).toHaveURL(/\/thong-bao$/);
  });

  test('hồi quy #16/#32: /huong-dan và /thong-bao vẫn render', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/huong-dan');
    await expect(page.getByRole('heading', { name: /Hướng dẫn bệnh nhân/i }).first()).toBeVisible();
    await page.goto('/thong-bao');
    await expect(page.getByRole('heading', { name: /Bảng tin|Thông báo/i }).first()).toBeVisible();
  });
});
