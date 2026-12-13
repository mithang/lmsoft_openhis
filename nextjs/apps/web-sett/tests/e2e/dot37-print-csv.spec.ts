import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * E2E #42 (Sett dot-37) — mở rộng in/PDF (#18) + CSV (#28) sang 4 bề mặt
 * dot-33/dot-34: (a) kết quả kiosk suy ra, (b) chi tiết đơn Y029,
 * (c) lịch trực Y009, (d) sổ đặt lịch Y021. Thuần client-side trên dữ liệu
 * đang hiển thị; nút chỉ bật khi có dòng thật, rỗng thì disabled kèm ghi
 * chú — không in/xuất khối rỗng.
 *
 * Dữ liệu thật đã biết (probe live 2026-12-12):
 * - Y029 PresId=100000 -> 1 dòng thật (yp 00001899, dj 6.50, sl 1, je 6.50,
 *   dw 盒, cfh R20241016N000002).
 * - Y009: SQL cứng OutDate >= hôm nay -> demo rỗng thật (lịch 2024 đã qua).
 * - Y021: mz_gh_book 0 dòng toàn bộ -> demo rỗng thật.
 * - Kiosk kh=10000 -> 4 lần khám, chỉ 2410120860003 có ca chờ (số 3).
 *
 * CHỈ 1 LẦN LOGIN cho cả file: beforeAll login 1 lần qua form UI rồi lưu
 * storageState (tests/e2e/.auth/dot37-auth.json — KHÔNG dùng test-results/
 * vì Playwright xóa thư mục đó mỗi lần chạy test, bài học dot-30). Các test
 * dùng chung phiên đó. Script chụp ảnh tái dùng đúng file auth này — KHÔNG
 * login thêm. Không test sai mật khẩu (lệnh cấm tích lũy).
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot37-auth.json';
const OUT_DIR = path.join(__dirname, '..', '..', 'test-results', 'csv-dot37');
const DISCLAIMER = 'KHÔNG phải bản sao hồ sơ chính thức có đóng dấu';

test.describe.serial('Sett dot-37 — in/PDF + CSV 4 bề mặt #42 (đã login)', () => {
  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('tests/e2e/.auth', { recursive: true });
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
      (window as unknown as { __dot37PrintCalled: boolean }).__dot37PrintCalled = false;
      window.print = () => {
        (window as unknown as { __dot37PrintCalled: boolean }).__dot37PrintCalled = true;
      };
    });
  }

  async function printCalled(page: import('@playwright/test').Page) {
    return page.evaluate(
      () => (window as unknown as { __dot37PrintCalled?: boolean }).__dot37PrintCalled === true,
    );
  }

  /** Bấm nút "Xuất CSV" có testId cho trước, lưu file tải về rồi trả nội dung. */
  async function downloadCsv(page: import('@playwright/test').Page, testId: string, fileStem: string): Promise<string> {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId(testId).click();
    const download = await downloadPromise;
    const filePath = path.join(OUT_DIR, `${fileStem}.csv`);
    await download.saveAs(filePath);
    return fs.readFileSync(filePath, 'utf8');
  }

  test('(b) Y029 PresId=100000: nút in + CSV bật, bấm in gọi window.print, CSV đúng 1 dòng thật', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tra-cuu-thu-phi');
    await page.getByPlaceholder('Ví dụ: 100000').fill('100000');
    await page.getByRole('button', { name: 'Xem chi tiết đơn' }).click();
    const root = page.getByTestId('bill-items-result');
    await expect(root).toContainText('Tìm thấy 1 hạng mục');
    await expect(root).toContainText('00001899');
    const printBtn = page.getByTestId('bill-items-print-button');
    await expect(printBtn).toBeEnabled();
    await expect(page.getByTestId('bill-items-print-button-disclaimer')).toContainText(DISCLAIMER);
    await expect(page.getByTestId('bill-items-print-button-empty-note')).toHaveCount(0);
    const csvBtn = page.getByTestId('bill-items-csv-button');
    await expect(csvBtn).toBeEnabled();
    await expect(page.getByTestId('bill-items-csv-button-warning')).toContainText('không gửi qua kênh không an toàn');
    // Bấm nút in -> window.print được gọi (stub, không in thật).
    await stubPrint(page);
    await printBtn.click();
    expect(await printCalled(page)).toBe(true);
    // CSV tải về: đúng 1 dòng thật + tiêu đề nguồn.
    const csv = await downloadCsv(page, 'bill-items-csv-button', 'bill-items-100000');
    expect(csv).toContain('# Xuất từ: Chi tiết đơn thuốc ngoại trú (/tra-cuu-thu-phi) — đơn 100000');
    expect(csv).toContain('Mã thuốc (yp),Đơn giá,Số lượng,Thành tiền,Đơn vị');
    expect(csv).toContain('00001899,6.5,1,6.5,盒');
    expect(csv).toContain('R20241016N000002');
    // Bản in (print media): header hiện, form tra cứu ẩn.
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByTestId('print-header')).toBeVisible();
    await expect(page.getByTestId('print-footer')).toBeVisible();
    await expect(page.locator('form[role="search"]').first()).toBeHidden();
    await page.emulateMedia({ media: 'screen' });
  });

  test('(c) Y009 lịch trực rỗng thật: nút in + CSV disabled kèm ghi chú, không in/xuất khối rỗng', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/dat-lich-kham');
    await page.getByRole('button', { name: 'Xem lịch trực' }).click();
    const root = page.getByTestId('doctor-schedule-result');
    await expect(root).toContainText('không có lịch trực nào');
    await expect(page.getByTestId('schedule-print-button')).toBeDisabled();
    await expect(page.getByTestId('schedule-print-button-empty-note')).toContainText('Chưa có dữ liệu để in');
    await expect(page.getByTestId('schedule-print-button-disclaimer')).toContainText(DISCLAIMER);
    await expect(page.getByTestId('schedule-csv-button')).toBeDisabled();
    await expect(page.getByTestId('schedule-csv-button-empty-note')).toContainText('Chưa có dữ liệu để xuất');
  });

  test('(d) Y021 sổ đặt lịch rỗng thật: nút in + CSV disabled kèm ghi chú', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/lich-kham-sap-toi');
    await page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)').fill('10000');
    await page.getByRole('button', { name: 'Xem lịch khám sắp tới' }).click();
    const book = page.getByTestId('book-record-result');
    await expect(book).toContainText('không có lịch hẹn đã đặt nào');
    await expect(page.getByTestId('book-record-print-button')).toBeDisabled();
    await expect(page.getByTestId('book-record-print-button-empty-note')).toContainText('Chưa có dữ liệu để in');
    await expect(page.getByTestId('book-record-print-button-disclaimer')).toContainText(DISCLAIMER);
    await expect(page.getByTestId('book-record-csv-button')).toBeDisabled();
    await expect(page.getByTestId('book-record-csv-button-empty-note')).toContainText('Chưa có dữ liệu để xuất');
  });

  test('(a) kiosk suy ra từ kh=10000: chọn lần 2410120860003 -> nút in bật, bấm gọi window.print', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/kiosk/tra-cuu');
    await page.getByTestId('kiosk-code-input').fill('10000');
    await page.getByTestId('kiosk-lookup-submit').click();
    await expect(page.getByTestId('kiosk-visit-picker')).toBeVisible();
    // Danh sách chọn lần khám chỉ là bước chọn trên màn hình — ẩn khỏi bản in.
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByTestId('kiosk-visit-picker')).toBeHidden();
    await page.emulateMedia({ media: 'screen' });
    await page.locator('[data-testid="kiosk-visit-choice"][data-mzh="2410120860003"]').click();
    const root = page.getByTestId('kiosk-lookup-result');
    await expect(root).toContainText('Số thứ tự chờ khám');
    await expect(root).toContainText('2410120860003');
    // Nút in phiếu dot-31 vẫn có trên từng dòng (không vỡ) + nút In/Lưu PDF #42 mới.
    await expect(page.getByTestId('queue-ticket-button')).toBeVisible();
    const printBtn = page.getByTestId('kiosk-print-button');
    await expect(printBtn).toBeEnabled();
    await expect(page.getByTestId('kiosk-print-button-disclaimer')).toContainText(DISCLAIMER);
    await expect(page.getByTestId('kiosk-print-button-empty-note')).toHaveCount(0);
    await stubPrint(page);
    await printBtn.click();
    expect(await printCalled(page)).toBe(true);
    // Bản in: header hiện.
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByTestId('print-header')).toBeVisible();
    await page.emulateMedia({ media: 'screen' });
  });
});
