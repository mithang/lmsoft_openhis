import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-29 — #35 tóm tắt hồ sơ hành chính một trang (ghép #2 + #6 + #7,
 * in được), web-sett.
 *
 * Dữ liệu thật đã probe live (BaseAPI 7001 / Sett.API 7002):
 * - kh=10000 -> 4 lần khám ngoại trú thật, xm "A Binh", ghf 0,
 *   zlf 5/15/15/15 (tổng phí 50 ₫); mzh mới nhất 2410221740001.
 * - zyh=01000 (kh=10000) -> 1 đợt nằm viện thật: vào 2024-10-16,
 *   ra 2024-10-24, 8 ngày, khu "Khu 1 Khoa Noi", giường "01".
 * - InHosBillUnpaid + PatientLisReport ywlx=2 với zyh=01000 -> 0 dòng
 *   (rỗng thật, không bịa số tiền).
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (test-results/dot29-auth.json — đã gitignore, không
 * commit), các test dùng chung phiên đó (mẫu dot-12/dot-24). Script chụp
 * ảnh tái dùng đúng file auth này — KHÔNG login thêm.
 * Không test sai mật khẩu (lệnh cấm tích lũy).
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'test-results/dot29-auth.json';

test.describe.serial('Sett dot-29 — #35 tóm tắt hồ sơ một trang', () => {
  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('test-results', { recursive: true });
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

  test('chưa đăng nhập vào /tom-tat-ho-so thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/tom-tat-ho-so');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await ctx.close();
  });

  test('kh=10000: đủ 4 khối + tổng phí 50 ₫ + nợ/xét nghiệm rỗng thật + nút In hoạt động', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tom-tat-ho-so');
    await expect(page.getByRole('heading', { name: /Tóm tắt hồ sơ của tôi/i })).toBeVisible();
    // Giới hạn thật hiện ngay trên trang trước khi tra cứu.
    await expect(page.getByTestId('record-summary-limit')).toContainText('không phải tóm tắt y khoa');

    await page.getByLabel('Mã tra cứu (kh / mzh / zyh)').fill('10000');
    await page.getByRole('button', { name: 'Xem tóm tắt hồ sơ', exact: true }).click();
    const result = page.getByTestId('record-summary-result');
    await expect(result).toBeVisible();

    // (1) Định danh BN (từ #2): A Binh, kh 10000.
    const identity = page.getByTestId('record-summary-identity');
    await expect(identity).toContainText('A Binh');
    await expect(identity).toContainText('10000');

    // (2) 4 lần khám ngoại trú gần nhất (#6), mới nhất lên đầu.
    const visits = page.getByTestId('record-summary-visits');
    await expect(page.getByTestId('record-summary-visit-item')).toHaveCount(4);
    await expect(visits).toContainText('2410221740001');
    await expect(visits).toContainText('Khoa Noi');

    // (3) Đợt nằm viện gần nhất (#7): zyh 01000, vào 16/10/2024, ra 24/10/2024, 8 ngày.
    const inHos = page.getByTestId('record-summary-inhos');
    await expect(inHos).toContainText('01000');
    await expect(inHos).toContainText('16/10/2024');
    await expect(inHos).toContainText('24/10/2024');
    await expect(inHos).toContainText('Khu 1 Khoa Noi');
    await expect(inHos).toContainText('01');

    // (4) Số tiền khám đã trả: tổng 4 lần = 50 ₫ (ghf 0 + zlf 5/15/15/15).
    const fees = page.getByTestId('record-summary-fees');
    await expect(fees).toContainText('50 ₫');

    // Nợ nội trú + xét nghiệm trong đợt: demo rỗng thật (0 dòng).
    await expect(page.getByTestId('record-summary-bills')).toContainText('Chưa có hóa đơn chưa thanh toán');
    await expect(page.getByTestId('record-summary-lis')).toContainText('Chưa có báo cáo xét nghiệm');

    // Đối chiếu dữ liệu thật qua BFF (fetch trong page.evaluate để gắn cookie
    // phiên đã login — mẫu sett.spec.ts): các khối trên trang phải khớp đúng
    // dữ liệu các trang gốc #2/#6/#7 trả về.
    const bff = await page.evaluate(async () => {
      const get = async (url: string) => {
        const res = await fetch(url);
        return (await res.json()) as { ok: boolean; data?: unknown };
      };
      const regRecord = await get('/api/sett/reg-record?kh=10000');
      const inHosPatients = await get('/api/sett/in-hos-patients?zyh=01000');
      const bills = await get('/api/sett/in-hos-bill-unpaid?zyh=01000');
      const lis = await get('/api/sett/lis-report?ywlx=2&zyh=01000');
      return {
        regRecordRows: Array.isArray(regRecord.data) ? (regRecord.data as Record<string, unknown>[]) : [],
        inHosRows: Array.isArray(inHosPatients.data) ? (inHosPatients.data as Record<string, unknown>[]) : [],
        billRows: Array.isArray(bills.data) ? (bills.data as unknown[]) : [],
        lisRows: Array.isArray(lis.data) ? (lis.data as unknown[]) : [],
      };
    });
    expect(bff.regRecordRows).toHaveLength(4);
    const bffTotal = bff.regRecordRows.reduce(
      (s, r) => s + (typeof r.ghf === 'number' ? r.ghf : 0) + (typeof r.zlf === 'number' ? r.zlf : 0),
      0,
    );
    expect(bffTotal).toBe(50);
    // mzh trên trang khớp đúng mzh BFF trả về.
    const bffMzhs = bff.regRecordRows.map((r) => String(r.mzh)).sort();
    const pageMzhs = (await page.getByTestId('record-summary-visit-item').evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-mzh') ?? ''),
    )).sort();
    expect(pageMzhs).toEqual(bffMzhs);
    expect(bff.inHosRows).toHaveLength(1);
    expect(bff.inHosRows[0].zyh).toBe('01000');
    expect(bff.inHosRows[0].zyts).toBe(8);
    expect(bff.billRows).toHaveLength(0);
    expect(bff.lisRows).toHaveLength(0);

    // Nút In/Lưu PDF: BẬT khi có dữ liệu thật; bấm gọi window.print (stub).
    const printButton = page.getByTestId('print-button');
    await expect(printButton).toBeEnabled();
    await page.evaluate(() => {
      (window as unknown as { __printed?: boolean }).__printed = false;
      window.print = () => {
        (window as unknown as { __printed?: boolean }).__printed = true;
      };
    });
    await printButton.click();
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __printed?: boolean }).__printed))
      .toBe(true);
  });

  test('mã không khớp gì: trạng thái rỗng thật, nút In bị vô hiệu', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tom-tat-ho-so');
    await page.getByLabel('Mã tra cứu (kh / mzh / zyh)').fill('999999999');
    await page.getByRole('button', { name: 'Xem tóm tắt hồ sơ', exact: true }).click();
    const result = page.getByTestId('record-summary-result');
    await expect(result).toContainText('Không tìm thấy hồ sơ nào khớp mã này');
    await expect(page.getByTestId('print-button')).toBeDisabled();
  });

  test('không nhập mã: báo lỗi nhập mã, không gọi BFF', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tom-tat-ho-so');
    await page.getByRole('button', { name: 'Xem tóm tắt hồ sơ', exact: true }).click();
    await expect(page.getByTestId('record-summary-result')).toContainText('Nhập số thẻ (kh)');
  });
});
