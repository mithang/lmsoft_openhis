import { expect, test } from '@playwright/test';

/**
 * E2E #36 — Chờ khám + phí khám theo đối tượng thanh toán, góc nhìn thu ngân
 * (Sett dot-21, khối mới trong /dashboard-van-hanh, dưới các khối gom #11).
 *
 * Dữ liệu thật demo (đã probe nhiều vòng): 1 ca chờ khám duy nhất
 * (mzh 2410120860003, "A Binh", brxzmc "Tu chi tra") + reg-record của ca đó
 * ghf 0 / zlf 15 -> 1 nhóm "Tu chi tra", 1 ca, tổng 15 ₫, trung bình 15 ₫/ca.
 * Tổng 50 ₫ là tổng 4 LẦN KHÁM trong timeline #6 — KHÔNG phải tổng phí của
 * ca đang chờ, test assert rõ tổng là 15 ₫ (không nhầm 50 ₫).
 *
 * LOGIN — ĐÚNG 1 LẦN CHO CẢ FILE (quy tắc cứng sau 3 lần khóa tài khoản):
 * file-level beforeAll login 1 lần qua form UI, lưu storageState vào
 * test-results/dot21-auth.json (gitignore); các describe đã login dùng
 * test.use({ storageState }) — KHÔNG gọi login() trong từng test.
 * Mật khẩu từ env SETT_E2E_PASSWORD (đọc lúc chạy, không ghi vào file/test).
 * Nguồn mật khẩu DUY NHẤT là read-only Sys_UserLogOn.UserPwdPlaintext —
 * KHÔNG lấy từ README (chỉ là placeholder, đã khóa tài khoản 3 lần).
 * KHÔNG test sai mật khẩu. Gặp 1 lần login thất bại thì dừng, không retry.
 * File này KHÔNG có test đăng xuất nên session dùng chung không bị hủy.
 */

const DEMO_USER = '000000';
const AUTH_FILE = 'test-results/dot21-auth.json';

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

test.describe('Sett — #36 chờ khám + phí khám theo đối tượng thanh toán (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  test('khối #36 hiện 1 nhóm "Tu chi tra", 1 ca, tổng 15 ₫, trung bình 15 ₫/ca + ghi chú giới hạn demo', async ({
    page,
  }) => {
    await page.goto('/dashboard-van-hanh');
    const block = page.getByTestId('payment-object-groups');
    await expect(block).toBeVisible();
    await expect(block).toContainText('Chờ khám + phí khám theo đối tượng thanh toán (góc nhìn thu ngân)');
    await expect(block).toContainText('Tu chi tra');
    // 1 ca, tổng 15 ₫, trung bình 15 ₫/ca — KHÔNG phải 50 ₫ (tổng 4 lần khám #6):
    // kiểm tra đúng ô tổng phí / trung bình trong dòng "Tu chi tra".
    const row = block.getByRole('row', { name: /Tu chi tra/ });
    await expect(row).toBeVisible();
    const cells = row.getByRole('cell');
    await expect(cells.nth(1)).toHaveText('1');
    await expect(cells.nth(2)).toContainText('15 ₫');
    await expect(cells.nth(3)).toContainText('15 ₫');
    await expect(cells.nth(2)).not.toContainText('50 ₫');
    await expect(cells.nth(3)).not.toContainText('50 ₫');
    // Ghi chú giới hạn demo: chỉ 1 nhóm, giá trị chỉ chứng minh được ở bệnh viện thật.
    await expect(block).toContainText(/chỉ có 1 nhóm/);
    await expect(block).toContainText(/chỉ chứng minh được ở bệnh viện thật/);
    await expect(block).toContainText(/Tổng 50 ₫ của 4 lần khám/);
  });

  test('CSV dashboard gộp luôn các dòng nhóm #36 (đối tượng + tổng phí + trung bình)', async ({ page }) => {
    await page.goto('/dashboard-van-hanh');
    const block = page.getByTestId('payment-object-groups');
    await expect(block).toBeVisible();
    await expect(block).toContainText('Tu chi tra');
    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('csv-export-button').click();
    const download = await downloadPromise;
    const path = await download.path();
    const fs = await import('node:fs');
    const content = fs.readFileSync(path!, 'utf-8');
    expect(content).toContain('Chờ khám + phí khám theo đối tượng thanh toán (góc nhìn thu ngân)');
    expect(content).toContain('Tu chi tra');
    expect(content).toContain('15');
  });

  test('chế độ treo tường: khối #36 vẫn hiện', async ({ page }) => {
    await page.goto('/dashboard-van-hanh');
    await page.getByTestId('ops-dashboard-wall-toggle').click();
    const block = page.getByTestId('payment-object-groups');
    await expect(block).toBeVisible();
    await expect(block).toContainText('Tu chi tra');
    await expect(block).toContainText('15 ₫');
  });

  test('không tràn ngang ở /dashboard-van-hanh (cỡ chữ mặc định, desktop)', async ({ page }) => {
    await page.goto('/dashboard-van-hanh');
    await expect(page.getByTestId('payment-object-groups')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});
