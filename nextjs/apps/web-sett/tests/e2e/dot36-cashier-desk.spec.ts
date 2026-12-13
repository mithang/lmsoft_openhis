import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-36 — Bàn thu ngân ngoại trú #41 (web-sett).
 *
 * Dữ liệu thật đã biết (probe live 2026-12-12):
 * - Hàng đợi: 1 ca duy nhất mzh 2410120860003 "A Binh", Khoa Noi, queno 3,
 *   ysxm null ("Chưa phân bác sĩ"), ghsj 2024-10-12 17:08:11.
 * - reg-record mzh 2410120860003: ghf 0, zlf 15 (tiền thật).
 * - Y028 mzh 2410120860003 -> 40004 (demo 4 đơn thuốc đều đã thu phí) =>
 *   cờ "Không nợ" là đúng dữ liệu, không phải lỗi. Không có ca nào có đơn
 *   chưa trả trên demo nên đường link cờ "Còn đơn" chỉ kiểm chứng bằng unit
 *   test (mock 2 đơn) + kiểm chứng đích drill-down ?mzh= ở test dưới.
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (tests/e2e/.auth/dot36-auth.json — KHÔNG dùng
 * test-results/ vì Playwright xóa thư mục đó mỗi lần chạy test, bài học
 * dot-30). Chạy lại spec thì tái dùng phiên đã lưu (guard theo kích thước
 * file) — 0 login thêm. Các test dùng chung phiên đó. Script chụp ảnh tái
 * dùng đúng file auth này — KHÔNG login thêm. Không test sai mật khẩu.
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot36-auth.json';
const MZH = '2410120860003';

test.describe.serial('Sett dot-36 — Bàn thu ngân ngoại trú #41', () => {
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
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('chưa đăng nhập vào /ban-thu-ngan thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/ban-thu-ngan');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await ctx.close();
  });

  test('bàn thu ngân: 1 ca chờ thật + phí thật + cờ "Không nợ"', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/ban-thu-ngan');
    await expect(page.getByRole('heading', { name: /Bàn thu ngân ngoại trú/ })).toBeVisible();
    const desk = page.getByTestId('cashier-desk');
    await expect(desk).toBeVisible();
    const row = page.getByTestId('cashier-row');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('A Binh');
    // Khoa ở tiêu đề nhóm (như QueueBoard), không lặp lại trong từng dòng.
    await expect(page.getByTestId('cashier-group')).toHaveCount(1);
    await expect(page.getByTestId('cashier-group')).toContainText('Khoa Noi');
    await expect(row).toContainText('Chưa phân bác sĩ');
    await expect(row).toContainText(MZH);
    await expect(row).toContainText('Phí khám 0,00 ₫ · Phí điều trị 15,00 ₫');
    await expect(page.getByTestId('cashier-clear-flag')).toHaveCount(1);
    await expect(page.getByTestId('cashier-clear-flag')).toContainText('Không nợ');
    await expect(page.getByTestId('cashier-unpaid-flag')).toHaveCount(0);

    const summary = page.getByTestId('cashier-summary');
    await expect(summary).toContainText('Ca chờ khám hôm nay');
    await expect(summary).toContainText('Ca còn đơn chưa trả');
    await expect(summary).toContainText('Ca không nợ');

    // Đối chiếu BFF: 1 dòng thật, ghf 0 / zlf 15, feesKnown, cờ clear.
    const bff = await page.evaluate(async () => {
      const res = await fetch('/api/sett/cashier-desk');
      return (await res.json()) as {
        ok: boolean;
        data?: {
          rows: {
            mzh: string;
            brxm: string;
            queno: number;
            ghf: number;
            zlf: number;
            feesKnown: boolean;
            unpaidStatus: string;
            unpaidCount: number;
          }[];
          total: number;
          unpaidCases: number;
        };
      };
    });
    expect(bff.ok).toBe(true);
    expect(bff.data?.total).toBe(1);
    expect(bff.data?.unpaidCases).toBe(0);
    expect(bff.data?.rows).toHaveLength(1);
    const r = bff.data?.rows[0];
    expect(r?.mzh).toBe(MZH);
    expect(r?.brxm).toBe('A Binh');
    expect(r?.queno).toBe(3);
    expect(r?.ghf).toBe(0);
    expect(r?.zlf).toBe(15);
    expect(r?.feesKnown).toBe(true);
    expect(r?.unpaidStatus).toBe('clear');
    expect(r?.unpaidCount).toBe(0);
  });

  test('tìm nhanh: từ khóa không khớp -> rỗng; "A Binh" -> lại 1 ca', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/ban-thu-ngan');
    await expect(page.getByTestId('cashier-row')).toHaveCount(1);
    await page.getByLabel('Tìm nhanh theo tên, số khám bệnh hoặc số bệnh án').fill('zzz-khong-co');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(page.getByTestId('cashier-empty')).toBeVisible();
    await expect(page.getByTestId('cashier-empty')).toContainText('Không có ca nào khớp từ khóa');
    await expect(page.getByTestId('cashier-row')).toHaveCount(0);
    await page.getByLabel('Tìm nhanh theo tên, số khám bệnh hoặc số bệnh án').fill('A Binh');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(page.getByTestId('cashier-row')).toHaveCount(1);
  });

  test('drill-down: /tra-cuu-thu-phi?mzh= tự điền sẵn + tự tra cứu, Y028 rỗng thật', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto(`/tra-cuu-thu-phi?mzh=${MZH}`);
    await expect(page.getByRole('heading', { name: /Tra cứu thu phí ngoại trú/ })).toBeVisible();
    await expect(page.getByLabel('Số khám bệnh (mzh)')).toHaveValue(MZH);
    const result = page.getByTestId('bill-unpaid-result');
    await expect(result).toBeVisible();
    await expect(result).toContainText('không có đơn nào');
    await expect(result).toContainText('Không có đơn thuốc chưa thanh toán');
  });

  test('hồi quy: /tra-cuu-thu-phi không ?mzh= thì nhập tay vẫn tra cứu được (dot-34)', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tra-cuu-thu-phi');
    await expect(page.getByLabel('Số khám bệnh (mzh)')).toHaveValue('');
    await page.getByLabel('Số khám bệnh (mzh)').fill(MZH);
    await page.getByRole('button', { name: 'Tra cứu đơn chưa thanh toán', exact: true }).click();
    const result = page.getByTestId('bill-unpaid-result');
    await expect(result).toBeVisible();
    await expect(result).toContainText('không có đơn nào');
  });
});
