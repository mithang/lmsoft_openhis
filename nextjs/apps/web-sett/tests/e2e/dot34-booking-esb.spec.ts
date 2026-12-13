import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-34 — BookingESB chỉ-đọc Y028/Y029/Y009/Y021 (web-sett).
 *
 * Dữ liệu thật đã biết (booking-esb-probe-report.md, probe live 2026-12-12):
 * - Y028 mzh=2410120860003 -> 40004 "Không tìm thấy hóa đơn chưa thanh toán
 *   liên quan" (demo 4 đơn thuốc đều đã thu phí cfzt='1') => rỗng thật.
 * - Y029 PresId=100000 -> code 10000, 1 dòng thật (yp 00001899, dj 6.50,
 *   sl 1.00, je 6.50, dw 盒, cfh R20241016N000002).
 * - Y009 (lịch trực) -> 40004 (206 dòng toàn 2024-10-12 → 2024-11-21, đã
 *   qua) => rỗng thật.
 * - Y021 kh=10000 -> 40004 "Không tìm thấy bản ghi đặt hẹn" (mz_gh_book
 *   0 dòng) => rỗng thật; mục đăng ký chờ khám trên cùng trang GIỮ NGUYÊN.
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (tests/e2e/.auth/dot34-auth.json — KHÔNG dùng
 * test-results/ vì Playwright xóa thư mục đó mỗi lần chạy test, bài học
 * dot-30). Các test dùng chung phiên đó. Script chụp ảnh tái dùng đúng file
 * auth này — KHÔNG login thêm. Không test sai mật khẩu (lệnh cấm tích lũy).
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot34-auth.json';

test.describe.serial('Sett dot-34 — BookingESB chỉ-đọc Y028/Y029/Y009/Y021', () => {
  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('tests/e2e/.auth', { recursive: true });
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

  test('chưa đăng nhập vào /tra-cuu-thu-phi thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/tra-cuu-thu-phi');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await ctx.close();
  });

  test('Y028 mzh=2410120860003: rỗng thật — không có đơn chưa thanh toán', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tra-cuu-thu-phi');
    await expect(page.getByRole('heading', { name: /Tra cứu thu phí ngoại trú/ })).toBeVisible();
    await page.getByLabel('Số khám bệnh (mzh)').fill('2410120860003');
    await page.getByRole('button', { name: 'Tra cứu đơn chưa thanh toán', exact: true }).click();
    const result = page.getByTestId('bill-unpaid-result');
    await expect(result).toBeVisible();
    await expect(result).toContainText('không có đơn nào');
    await expect(result).toContainText('Không có đơn thuốc chưa thanh toán');

    // Đối chiếu BFF: Y028 trả ok + data [] (40004 chuyển thành rỗng).
    const bff = await page.evaluate(async () => {
      const res = await fetch('/api/sett/bill-unpaid?mzh=2410120860003');
      return (await res.json()) as { ok: boolean; data?: unknown[]; note?: string };
    });
    expect(bff.ok).toBe(true);
    expect(bff.data).toEqual([]);
    expect(bff.note ?? '').toContain('Không tìm thấy hóa đơn chưa thanh toán');
  });

  test('Y029 PresId=100000: chi tiết đơn thật — 1 hạng mục, dj 6,50 / je 6,50', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tra-cuu-thu-phi');
    await page.getByLabel('Mã đơn thuốc (cfnm / PresId)').fill('100000');
    await page.getByRole('button', { name: 'Xem chi tiết đơn', exact: true }).click();
    const result = page.getByTestId('bill-items-result');
    await expect(result).toBeVisible();
    await expect(result).toContainText('đơn 100000');
    await expect(result).toContainText('1 hạng mục');
    await expect(result).toContainText('00001899');
    await expect(result).toContainText('6,50 ₫');

    // Đối chiếu BFF: Y029 trả ok + đúng 1 dòng thật.
    const bff = await page.evaluate(async () => {
      const res = await fetch('/api/sett/bill-items?presId=100000');
      return (await res.json()) as { ok: boolean; data?: Record<string, unknown>[] };
    });
    expect(bff.ok).toBe(true);
    expect(bff.data).toHaveLength(1);
    expect(bff.data?.[0].yp).toBe('00001899');
    expect(bff.data?.[0].je).toBe(6.5);
    expect(bff.data?.[0].dj).toBe(6.5);
  });

  test('Y009 lịch trực: rỗng thật — không có lịch trực tương lai', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/dat-lich-kham');
    await expect(page.getByRole('heading', { name: /Đặt lịch khám/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Lịch trực bác sĩ/ })).toBeVisible();
    await page.getByRole('button', { name: 'Xem lịch trực', exact: true }).click();
    const result = page.getByTestId('doctor-schedule-result');
    await expect(result).toBeVisible();
    await expect(result).toContainText('không có lịch trực nào');
    await expect(result).toContainText('Không có lịch trực nào');

    // Đối chiếu BFF: Y009 trả ok + data [] + pagination records 0.
    const bff = await page.evaluate(async () => {
      const res = await fetch('/api/sett/booking-schedule?page=1&rows=20');
      return (await res.json()) as {
        ok: boolean;
        data?: unknown[];
        pagination?: { records: number | null };
      };
    });
    expect(bff.ok).toBe(true);
    expect(bff.data).toEqual([]);
    expect(bff.pagination?.records).toBe(0);

    // Hồi quy: form đặt lịch (ghi Y022) vẫn chặn — không có nút gửi thật.
    await expect(page.getByText('Đặt lịch hẹn — trạng thái chặn thật')).toBeVisible();
  });

  test('sao kê bổ sung Y028: visitNo=2410120860003 — mục đơn chưa thanh toán rỗng thật', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/sao-ke-vien-phi');
    await expect(page.getByRole('heading', { name: /Sao kê chi tiết viện phí/ })).toBeVisible();
    await page.getByLabel('Số khám bệnh (VisitNo)').fill('2410120860003');
    await page.getByRole('button', { name: 'Tra cứu sao kê', exact: true }).click();
    const result = page.getByTestId('itemized-statement-result');
    await expect(result).toBeVisible();
    await expect(result).toContainText('không có đơn hàng nào');
    const unpaid = page.getByTestId('itemized-statement-unpaid-result');
    await expect(unpaid).toBeVisible();
    await expect(unpaid).toContainText('Đơn thuốc chưa thanh toán');
    await expect(unpaid).toContainText('Không có đơn thuốc chưa thanh toán');
  });

  test('Y021 kh=10000: sổ đặt lịch rỗng thật, mục đăng ký chờ khám giữ nguyên', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/lich-kham-sap-toi');
    await expect(page.getByRole('heading', { name: /Lịch khám sắp tới/ })).toBeVisible();
    await page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)').fill('10000');
    await page.getByRole('button', { name: 'Xem lịch khám sắp tới', exact: true }).click();
    const result = page.getByTestId('upcoming-appointments-result');
    await expect(result).toBeVisible();
    // Đăng ký chờ khám cũ: 1 lần đã qua (2024-10-12) nên sắp tới rỗng — giữ nguyên.
    await expect(result).toContainText('Không có lịch khám sắp tới');
    // Mục Y021 mới: sổ đặt lịch rỗng thật (mz_gh_book 0 dòng).
    const book = page.getByTestId('book-record-result');
    await expect(book).toBeVisible();
    await expect(book).toContainText('Lịch hẹn đã đặt — sổ đặt lịch');
    await expect(book).toContainText('không có lịch hẹn đã đặt nào');
    await expect(book).toContainText('Không có lịch hẹn đã đặt nào');

    // Đối chiếu BFF: Y021 trả ok + data [].
    const bff = await page.evaluate(async () => {
      const res = await fetch('/api/sett/book-record?kh=10000');
      return (await res.json()) as { ok: boolean; data?: unknown[]; note?: string };
    });
    expect(bff.ok).toBe(true);
    expect(bff.data).toEqual([]);
    expect(bff.note ?? '').toContain('Không tìm thấy bản ghi đặt hẹn');
  });
});
