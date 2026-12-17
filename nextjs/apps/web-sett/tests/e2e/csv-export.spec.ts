import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * E2E xuất CSV — tính năng #28 (Sett dot-19).
 * Nút "Xuất CSV" thuần client-side (Blob download, không endpoint mới):
 * tải file CSV đúng các dòng ĐANG HIỂN THỊ, kèm tiêu đề nguồn trang +
 * ngày giờ xuất, chống công thức ẩn, mở bằng Excel (BOM UTF-8).
 * Assert trên NỘI DUNG FILE tải về (dữ liệu thật): queno 3 / "A Binh" /
 * 4 lần khám tổng phí 50 ₫ (từng lần 5/15/15/15) / zyh 01000.
 *
 * Login đúng 1 lần/test qua BFF (env SETT_E2E_PASSWORD — mật khẩu demo
 * 000000 đọc read-only từ DB lúc chạy, KHÔNG ghi vào file/test).
 * KHÔNG test sai mật khẩu (đã đủ 2 lần tích lũy ở P1 — lần thứ 3 khóa
 * tài khoản demo).
 */

const DEMO_USER = '000000';
const OUT_DIR = path.join(__dirname, '..', '..', 'test-results', 'csv-dot19');

async function login(page: import('@playwright/test').Page) {
  const password = process.env.SETT_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
}

async function downloadCsv(page: import('@playwright/test').Page, fileStem: string): Promise<string> {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Xuất CSV', exact: true }).click();
  const download = await downloadPromise;
  const filePath = path.join(OUT_DIR, `${fileStem}.csv`);
  await download.saveAs(filePath);
  return fs.readFileSync(filePath, 'utf8');
}

/** Bỏ BOM + tách dòng, bỏ dòng trống và dòng tiêu đề `# ...`. */
function dataLines(csv: string): string[] {
  return csv
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '' && !l.startsWith('#'));
}

test.describe('Sett — xuất CSV #28 (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('hàng đợi /hang-doi-kham: file đúng 1 ca chờ — queno 3, A Binh, mzh 2410120860003', async ({ page }) => {
    await page.goto('/hang-doi-kham');
    await expect(page.getByTestId('queue-row').first()).toBeVisible();
    await expect(page.getByTestId('csv-export-button')).toBeEnabled();
    await expect(page.getByTestId('csv-export-button-warning')).toContainText('không gửi qua kênh không an toàn');
    const csv = await downloadCsv(page, 'hang-doi-kham');
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('# Xuất từ: Bảng hàng đợi khám ngoại trú (/hang-doi-kham)');
    expect(csv).toMatch(/# Ngày giờ xuất: .* \(giờ Việt Nam\)/);
    expect(csv).toContain('Số thứ tự,Họ tên,Số khám bệnh');
    expect(csv).toContain('3,A Binh,2410120860003');
    expect(csv).toContain('Khoa Noi');
    // Chỉ 1 dòng dữ liệu đang hiển thị (demo: 1 ca chờ khám).
    const lines = dataLines(csv);
    expect(lines).toHaveLength(2); // 1 dòng tiêu đề cột + 1 dòng dữ liệu
    await expect(page.getByTestId('csv-export-button-downloaded')).toContainText('Đã tải file');
  });

  test('dashboard /dashboard-van-hanh: file có cả 1 ca chờ khám + 1 BN nội trú zyh 01000', async ({ page }) => {
    await page.goto('/dashboard-van-hanh');
    await expect(page.getByTestId('ops-dashboard')).toBeVisible();
    await expect(page.getByTestId('csv-export-button')).toBeEnabled();
    const csv = await downloadCsv(page, 'dashboard-van-hanh');
    expect(csv).toContain('# Xuất từ: Bảng điều khiển vận hành (/dashboard-van-hanh)');
    expect(csv).toMatch(/# Ngày giờ xuất: .* \(giờ Việt Nam\)/);
    expect(csv).toContain('# Ngoại trú — đang chờ khám');
    expect(csv).toContain('A Binh,2410120860003,Khoa Noi,,3,');
    expect(csv).toContain('# Nội trú');
    // Tên nội trú Sett.API trả thô là 阿炳 (chưa dịch), giường 01, ngày có giờ.
    expect(csv).toContain('阿炳,01000,Khu 1 Khoa Noi,01,2024-10-16 16:28:56,2024-10-24 00:00:00,8,Đã xuất viện (mã 3)');
  });

  test('timeline /lich-su-kham: file đúng 4 lần khám, tổng phí từng lần 5/15/15/15 (cộng lại 50)', async ({ page }) => {
    await page.goto('/lich-su-kham');
    await page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)').fill('10000');
    await page.getByRole('button', { name: 'Xem lịch sử khám' }).click();
    await expect(page.getByTestId('visit-timeline-item').first()).toBeVisible();
    await expect(page.getByTestId('visit-timeline-item')).toHaveCount(4);
    await expect(page.getByTestId('csv-export-button')).toBeEnabled();
    const csv = await downloadCsv(page, 'lich-su-kham');
    expect(csv).toContain('# Xuất từ: Lịch sử khám ngoại trú (/lich-su-kham) — mã 10000');
    expect(csv).toContain('Ngày đăng ký,Họ tên,Số khám bệnh');
    expect(csv).toContain('Tổng phí VND');
    expect(csv).toContain('A Binh');
    const lines = dataLines(csv);
    // 1 dòng tiêu đề cột + 4 dòng lần khám.
    expect(lines).toHaveLength(5);
    const totals = lines.slice(1).map((l) => Number(l.split(',')[9]));
    expect(totals).toHaveLength(4);
    expect(totals.sort((a, b) => a - b)).toEqual([5, 15, 15, 15]);
    expect(totals.reduce((a, b) => a + b, 0)).toBe(50);
  });

  test('tra cứu /tra-cuu-benh-nhan: file có khối đăng ký chờ khám + hồ sơ đăng ký của mã đã tra', async ({ page }) => {
    await page.goto('/tra-cuu-benh-nhan?code=2410120860003');
    await page.getByRole('button', { name: 'Tra cứu bệnh nhân' }).click();
    await expect(page.getByTestId('patient-lookup-result')).toContainText('A Binh');
    await expect(page.getByTestId('csv-export-button')).toBeEnabled();
    const csv = await downloadCsv(page, 'tra-cuu-benh-nhan');
    expect(csv).toContain('# Xuất từ: Tra cứu bệnh nhân (/tra-cuu-benh-nhan) — mã 2410120860003');
    expect(csv).toContain('# Đăng ký chờ khám — số thứ tự, khoa, bác sĩ, giờ đăng ký');
    expect(csv).toContain('2410120860003');
    expect(csv).toContain('A Binh');
    expect(csv).toContain('# Hồ sơ đăng ký — phí khám đã trả (ghf / zlf)');
    // Khối 0 dòng (đơn hàng, xét nghiệm trên demo) không có trong file.
    expect(csv).not.toContain('# Đơn hàng');
    expect(csv).not.toContain('# Kết quả xét nghiệm');
  });
});
