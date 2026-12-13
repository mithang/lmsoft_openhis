import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/**
 * E2E #22 + dot-33 — Kiosk tự suy số khám (mzh) từ số thẻ (kh).
 *
 * LOGIN — tái dùng storageState của probe dot-33
 * (tests/e2e/.auth/dot33-auth.json, NGOÀI test-results/ — Playwright xóa
 * test-results/ khi bắt đầu mỗi lần chạy nên file auth trong đó sẽ mất).
 * beforeAll chỉ login khi file auth chưa có (1 lần login đúng cho cả vòng);
 * mật khẩu từ env SETT_E2E_PASSWORD, nguồn duy nhất là read-only
 * Sys_UserLogOn.UserPwdPlaintext. KHÔNG test sai mật khẩu.
 *
 * Dữ liệu thật (probe live dot-33, BFF 3522): reg-record?kh=10000 → 4 lần
 * khám (mới nhất 2410221740001 22/10/2024 17:33; chỉ 2410120860003 có ca
 * chờ queno 3 Khoa Noi); registration?q=10000 → 0 dòng;
 * reg-record?kh=99999 → 0 dòng.
 */

const DEMO_USER = '000000';
const AUTH_FILE = 'tests/e2e/.auth/dot33-auth.json';

test.beforeAll(async ({ browser }) => {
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

test.describe('Sett — dot-33 kiosk tự suy mzh từ kh (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  async function lookupKh(page: import('@playwright/test').Page) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/kiosk/tra-cuu');
    await page.getByTestId('kiosk-code-input').fill('10000');
    await page.getByTestId('kiosk-lookup-submit').click();
    await expect(page.getByTestId('kiosk-visit-picker')).toBeVisible();
  }

  test('picker: 4 lần khám mới nhất lên đầu, chỉ lần 2410120860003 có khoa + số chờ', async ({
    page,
  }) => {
    await lookupKh(page);
    const choices = page.getByTestId('kiosk-visit-choice');
    await expect(choices).toHaveCount(4);
    // Mới nhất lên đầu: 2410221740001 (22/10/2024 17:33) — chưa phân khoa, chưa có số chờ.
    await expect(choices.first()).toContainText('2410221740001');
    await expect(choices.first()).toContainText('22/10/2024');
    await expect(choices.first()).toContainText('Chưa phân khoa');
    // Cũ nhất + có ca chờ: 2410120860003 — Khoa Noi, Số chờ 3.
    const waiting = choices.filter({ hasText: '2410120860003' });
    await expect(waiting).toContainText('Khoa Noi');
    await expect(waiting).toContainText('Số chờ 3');
    await expect(waiting).toContainText('12/10/2024');
    // 3 lần còn lại chưa phân khoa (reg-record không trả khoa).
    await expect(choices.filter({ hasText: 'Chưa phân khoa' })).toHaveCount(3);
  });

  test('chọn lần khám không có ca chờ → trống trung thực + quay lại danh sách được', async ({
    page,
  }) => {
    await lookupKh(page);
    await page.getByTestId('kiosk-visit-choice').filter({ hasText: '2410221740001' }).click();
    const result = page.getByTestId('kiosk-lookup-result');
    await expect(result).toBeVisible();
    await expect(page.getByTestId('kiosk-lookup-empty')).toBeVisible();
    await expect(page.getByTestId('kiosk-lookup-empty')).toContainText(
      'Lần khám này hiện không có ca chờ khám',
    );
    await expect(page.getByTestId('kiosk-lookup-empty')).toContainText('2410221740001');
    await expect(page.getByTestId('kiosk-registration-row')).toHaveCount(0);
    // Quay lại danh sách, chọn lần khác vẫn được.
    await page.getByTestId('kiosk-back-to-visits').click();
    await expect(page.getByTestId('kiosk-visit-picker')).toBeVisible();
    await expect(page.getByTestId('kiosk-lookup-result')).toHaveCount(0);
    await page.getByTestId('kiosk-visit-choice').filter({ hasText: '2410120860003' }).click();
    await expect(page.getByTestId('kiosk-registration-row').first()).toBeVisible();
  });

  test('mã lạ 99999 → trống trung thực, không có danh sách lần khám', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/kiosk/tra-cuu');
    await page.getByTestId('kiosk-code-input').fill('99999');
    await page.getByTestId('kiosk-lookup-submit').click();
    await expect(page.getByTestId('kiosk-lookup-result')).toBeVisible();
    await expect(page.getByTestId('kiosk-lookup-empty')).toBeVisible();
    await expect(page.getByTestId('kiosk-lookup-empty')).toContainText('Không có ca chờ khám khớp mã này');
    await expect(page.getByTestId('kiosk-lookup-empty')).toContainText(
      'Không tìm thấy lần khám nào khớp mã này',
    );
    await expect(page.getByTestId('kiosk-visit-picker')).toHaveCount(0);
    await expect(page.getByTestId('kiosk-registration-row')).toHaveCount(0);
  });

  test('nhập mzh trực tiếp vẫn khớp ngay, không qua bước suy ra', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/kiosk/tra-cuu');
    await page.getByTestId('kiosk-code-input').fill('2410120860003');
    await page.getByTestId('kiosk-lookup-submit').click();
    await expect(page.getByTestId('kiosk-visit-picker')).toHaveCount(0);
    const row = page.getByTestId('kiosk-registration-row').first();
    await expect(row).toBeVisible();
    await expect(row).toContainText('3');
    await expect(row).toContainText('Khoa Noi');
  });
});
