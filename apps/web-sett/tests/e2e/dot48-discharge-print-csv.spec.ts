import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * E2E dot-48 — in/PDF (#18) + CSV (#28) sang danh sách ra viện #45 (#55).
 *
 * Dữ liệu thật đã biết (probe live 2026-12-12 ~17:26 ICT, dot-41):
 * InHosPatientQuery paradata rỗng -> code 10000, đúng 1 dòng: zyh 01000,
 * zybz "3" (đã xuất viện), cyrq 2024-10-24, ryrq 2024-10-16 16:28:56,
 * zyts 8, bqmc "Khu 1 Khoa Noi", cw 01, xm 阿炳 (còn tiếng Trung, hiện
 * thô), kh 10000, brxzmc "Tu chi tra". Thuần client-side trên dữ liệu đang
 * hiển thị; nút chỉ bật khi có dòng thật — không in/xuất khối rỗng.
 *
 * CHỈ 1 LẦN LOGIN cho cả file: beforeAll login 1 lần qua form UI rồi lưu
 * storageState (tests/e2e/.auth/dot48-auth.json — KHÔNG dùng test-results/
 * vì Playwright xóa thư mục đó mỗi lần chạy test, bài học dot-30). Chạy lại
 * spec thì tái dùng phiên đã lưu (guard theo kích thước file) — 0 login
 * thêm. Script chụp ảnh tái dùng đúng file auth này — KHÔNG login thêm.
 * Không test sai mật khẩu (lệnh cấm tích lũy).
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot48-auth.json';
const OUT_DIR = path.join(__dirname, '..', '..', 'test-results', 'csv-dot48');
const DISCLAIMER = 'KHÔNG phải bản sao hồ sơ chính thức có đóng dấu';

test.describe.serial('Sett dot-48 — in/PDF + CSV danh sách ra viện #55 (đã login)', () => {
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

  /** Stub window.print rồi đọc cờ đã gọi hay chưa (không in thật ra giấy). */
  async function stubPrint(page: import('@playwright/test').Page) {
    await page.evaluate(() => {
      (window as unknown as { __dot48PrintCalled: boolean }).__dot48PrintCalled = false;
      window.print = () => {
        (window as unknown as { __dot48PrintCalled: boolean }).__dot48PrintCalled = true;
      };
    });
  }

  async function printCalled(page: import('@playwright/test').Page) {
    return page.evaluate(
      () => (window as unknown as { __dot48PrintCalled?: boolean }).__dot48PrintCalled === true,
    );
  }

  /** Bấm nút "Xuất CSV", lưu file tải về rồi trả nội dung. */
  async function downloadCsv(page: import('@playwright/test').Page, fileStem: string): Promise<string> {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('discharge-csv-button').click();
    const download = await downloadPromise;
    const filePath = path.join(OUT_DIR, `${fileStem}.csv`);
    await download.saveAs(filePath);
    return fs.readFileSync(filePath, 'utf8');
  }

  test('chưa đăng nhập vào /danh-sach-ra-vien thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/danh-sach-ra-vien');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await ctx.close();
  });

  test('danh sách ra viện: 1 dòng thật + 2 nút in/CSV bật kèm disclaimer/cảnh báo', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/danh-sach-ra-vien');
    const list = page.getByTestId('discharge-list');
    await expect(list).toBeVisible();
    // Hồi quy dot-41: đúng 1 dòng thật đã xuất viện (zyh 01000).
    await expect(list.getByText(/Tổng 1 BN nội trú trong dữ liệu, 1 BN đã xuất viện/)).toBeVisible();
    const row = list.locator('tbody tr').first();
    await expect(row.getByRole('link', { name: '阿炳' })).toBeVisible();
    await expect(row.getByText('01000')).toBeVisible();
    await expect(row.getByText('24/10/2024')).toBeVisible();
    await expect(row.getByText('8 ngày')).toBeVisible();
    // Nút in + CSV bật, kèm disclaimer/cảnh báo (không có ghi chú rỗng).
    await expect(page.getByTestId('discharge-print-button')).toBeEnabled();
    await expect(page.getByTestId('discharge-print-button-disclaimer')).toContainText(DISCLAIMER);
    await expect(page.getByTestId('discharge-print-button-empty-note')).toHaveCount(0);
    await expect(page.getByTestId('discharge-csv-button')).toBeEnabled();
    await expect(page.getByTestId('discharge-csv-button-warning')).toContainText('không gửi qua kênh không an toàn');
    await expect(page.getByTestId('discharge-csv-button-empty-note')).toHaveCount(0);
  });

  test('bấm "In / Lưu PDF" gọi window.print; bản in hiện header/footer, nút bấm ẩn', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/danh-sach-ra-vien');
    await expect(page.getByTestId('discharge-list')).toBeVisible();
    await expect(page.getByTestId('discharge-print-button')).toBeEnabled();
    await stubPrint(page);
    await page.getByTestId('discharge-print-button').click();
    expect(await printCalled(page)).toBe(true);
    // Bản in (print media): header + footer hiện, nút bấm ẩn.
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByTestId('print-header')).toBeVisible();
    await expect(page.getByTestId('print-footer')).toBeVisible();
    await expect(page.getByTestId('discharge-print-button-wrap')).toBeHidden();
    await expect(page.getByTestId('discharge-csv-button-wrap')).toBeHidden();
    await page.emulateMedia({ media: 'screen' });
  });

  test('bấm "Xuất CSV" tải file đúng 1 dòng thật đang hiển thị', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/danh-sach-ra-vien');
    await expect(page.getByTestId('discharge-csv-button')).toBeEnabled();
    const csv = await downloadCsv(page, 'danh-sach-ra-vien');
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('# Xuất từ: Danh sách ra viện (/danh-sach-ra-vien) — Viet HIS Sett');
    expect(csv).toContain('# Ngày giờ xuất:');
    expect(csv).toContain('(giờ Việt Nam)');
    expect(csv).toContain('# Chỉ gồm các dòng đang hiển thị trên trang lúc xuất');
    expect(csv).toContain('# Danh sách ra viện');
    expect(csv).toContain('Họ tên,Số nội trú (zyh),Ngày nhập viện,Ngày ra viện,Số ngày nằm,Khu,Giường,Đối tượng');
    expect(csv).toContain('阿炳,01000,16:28:56 16/10/2024,00:00:00 24/10/2024,8,Khu 1 Khoa Noi,01,Tu chi tra');
    await expect(page.getByTestId('discharge-csv-button-downloaded')).toContainText('Đã tải file');
  });

  test('bấm tên 1 dòng thì sang tóm tắt đợt nằm viện #7 (hồi quy dot-41)', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/danh-sach-ra-vien');
    const list = page.getByTestId('discharge-list');
    await list.locator('tbody tr').first().getByRole('link', { name: '阿炳' }).click();
    await expect(page).toHaveURL(/\/tom-tat-nam-vien\?zyh=01000/);
    await expect(page.getByLabel(/Số nội trú \(zyh\) hoặc số thẻ \(kh\)/)).toHaveValue('01000');
  });

  test('hồi quy dot-37: chi tiết đơn Y029 vẫn có nút in + CSV bật', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tra-cuu-thu-phi');
    await page.getByPlaceholder('Ví dụ: 100000').fill('100000');
    await page.getByRole('button', { name: 'Xem chi tiết đơn' }).click();
    const root = page.getByTestId('bill-items-result');
    await expect(root).toContainText('Tìm thấy 1 hạng mục');
    await expect(root).toContainText('00001899');
    await expect(page.getByTestId('bill-items-print-button')).toBeEnabled();
    await expect(page.getByTestId('bill-items-csv-button')).toBeEnabled();
  });
});
