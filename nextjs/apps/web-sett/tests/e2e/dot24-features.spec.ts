import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-24 — #31 tra cứu ngược (tab 2 trong #8) + #33 so sánh 2 lần khám
 * (chế độ xem thêm trong #6), web-sett.
 *
 * Dữ liệu thật đã probe live (BaseAPI 7001 / Sett.API 7002, 2026-12-12):
 * - #31: GetMediUsageList 43 dòng + GetDrugFormulationUsageList 36 dòng;
 *   jxCode "1" -> 27 cách dùng (trong đó có "Uong"), jxCode "33" -> 13 cách
 *   dùng đông y (trong đó có "Sac truoc"); lọc đông y chỉ còn 1 dạng (33).
 * - #33: kh=10000 -> 4 lần khám thật; 2 lần mới nhất 2410221740001
 *   (zlf 5, 22/10 17:33) và 2410221410001 (zlf 15, 22/10 11:25): ghf 0 = 0
 *   giống nhau, zlf/ngày khác nhau -> ô khác tô đậm, ô giống không đậm.
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (test-results/dot24-auth.json — đã gitignore, không
 * commit), các test dùng chung phiên đó (mẫu dot-12/dot-13/dot-23).
 * Không test sai mật khẩu (lệnh cấm tích lũy).
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'test-results/dot24-auth.json';

test.describe.serial('Sett dot-24 — #31 + #33', () => {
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

  test('#31 tab 2: chọn jxCode 1 -> 27 cách dùng, jxCode 33 -> 13 cách dùng đông y, lọc đông y chỉ còn 33', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tra-cuu-cach-dung-thuoc');
    await expect(page.getByRole('heading', { name: /Tra cứu cách dùng thuốc/ })).toBeVisible();
    // Tab mặc định vẫn là tab 1 (#8): 43 cách dùng + 36 dạng bào chế.
    await expect(page.getByTestId('drug-tab-forward')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Tổng 43 cách dùng')).toBeVisible();
    await expect(page.getByText('Tổng 36 dạng bào chế')).toBeVisible();

    // Sang tab 2: ghi rõ đây là chiều ngược của #8 trên cùng 79 dòng thật,
    // jxCode chỉ hiện mã thô (chưa có tên dạng bào chế từ nguồn công khai).
    await page.getByTestId('drug-tab-reverse').click();
    await expect(page.getByTestId('drug-tab-reverse')).toHaveAttribute('aria-selected', 'true');
    const reverse = page.getByTestId('drug-reverse-board');
    await expect(reverse).toContainText('chiều ngược của #8');
    await expect(reverse).toContainText('79 dòng thật');
    await expect(reverse).toContainText('chưa có tên dạng bào chế từ nguồn công khai');

    // jxCode "1" (mặc định chọn dạng đầu tiên): 27 cách dùng, có "Uong".
    // Danh sách chọn có 35 dạng riêng biệt (36 dòng quan hệ, jxCode 34 lặp 2 lần y hệt nhau).
    const select = page.getByTestId('reverse-jxcode-select');
    await expect(select.locator('option')).toHaveCount(35);
    await expect(select).toHaveValue('1');
    await expect(page.getByTestId('reverse-summary')).toContainText('27 cách dùng');
    await expect(reverse.getByTestId('reverse-usage-row')).toHaveCount(27);
    await expect(reverse).toContainText('Uong');

    // jxCode "33": 13 cách dùng đông y, có "Sac truoc".
    await select.selectOption('33');
    await expect(page.getByTestId('reverse-summary')).toContainText('13 cách dùng');
    await expect(reverse.getByTestId('reverse-usage-row')).toHaveCount(13);
    await expect(reverse).toContainText('Sac truoc');

    // Lọc thuốc đông y: chỉ còn 1 dạng bào chế (jxCode 33).
    await reverse.getByRole('button', { name: /Thuốc đông y/ }).click();
    await expect(page.getByTestId('reverse-summary')).toContainText('13 cách dùng');
    await expect(reverse.getByTestId('reverse-usage-row')).toHaveCount(13);
    await expect(select.locator('option')).toHaveCount(1);
    await expect(select).toHaveValue('33');

    // Lọc thuốc tây: 34 dạng riêng biệt (35 dòng chủ đạo tây, trừ 1 dòng 34 trùng);
    // chọn lại jxCode 1 -> còn 26 cách dùng
    // (27 mã gốc gồm 26 tây + 1 đông "May sac thuoc" bị lọc khỏi danh sách).
    await reverse.getByRole('button', { name: /Thuốc tây/ }).click();
    await expect(select.locator('option')).toHaveCount(34);
    await select.selectOption('1');
    await expect(page.getByTestId('reverse-summary')).toContainText('26 cách dùng');
    await expect(reverse.getByTestId('reverse-usage-row')).toHaveCount(26);
    await expect(reverse).not.toContainText('May sac thuoc');
  });

  test('#33: chưa chọn đủ 2 thì hiện hướng dẫn; chọn 2 lần khám ra bảng so sánh, ô khác nhau tô đậm', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/lich-su-kham');
    await expect(page.getByRole('heading', { name: /Lịch sử khám ngoại trú/ })).toBeVisible();
    await page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)').fill('10000');
    await page.getByRole('button', { name: 'Xem lịch sử khám' }).click();
    const result = page.getByTestId('visit-timeline-result');
    await expect(result).toContainText('4 lần khám');
    await expect(result.getByTestId('visit-timeline-item')).toHaveCount(4);

    // Chưa chọn đủ 2: hiện hướng dẫn chọn, chưa có bảng so sánh.
    const compare = page.getByTestId('visit-compare-section');
    await expect(compare).toContainText('So sánh 2 lần khám');
    await expect(compare).toContainText('không so sánh chẩn đoán');
    await expect(page.getByTestId('visit-compare-hint')).toContainText('Đã chọn 0/2 lần khám');
    await expect(page.getByTestId('visit-compare-table')).toHaveCount(0);

    // Chọn 1 lần: hướng dẫn cập nhật 1/2, vẫn chưa có bảng.
    const boxes = result.getByTestId('visit-compare-checkbox');
    await boxes.nth(0).check();
    await expect(page.getByTestId('visit-compare-hint')).toContainText('Đã chọn 1/2 lần khám');
    await expect(page.getByTestId('visit-compare-table')).toHaveCount(0);

    // Chọn lần thứ 2: bảng so sánh hiện; đủ 2 thì các ô chọn còn lại bị khóa.
    await boxes.nth(1).check();
    await expect(page.getByTestId('visit-compare-hint')).toHaveCount(0);
    const table = page.getByTestId('visit-compare-table');
    await expect(table).toBeVisible();
    await expect(table).toContainText('2410221740001');
    await expect(table).toContainText('2410221410001');
    // Đủ 9 dòng tiêu chí hành chính + phí, không dòng lâm sàng.
    await expect(table.getByTestId('visit-compare-row')).toHaveCount(9);
    await expect(table).not.toContainText('Chẩn đoán');
    // 2 lần mới nhất: ngày khác nhau, ghf 0 = 0 giống nhau, zlf 5 vs 15 khác nhau.
    const dateRow = table.getByTestId('visit-compare-row').filter({ hasText: 'Ngày/giờ đăng ký' });
    await expect(dateRow).toHaveAttribute('data-different', 'true');
    const ghfRow = table.getByTestId('visit-compare-row').filter({ hasText: 'Phí khám (ghf)' });
    await expect(ghfRow).toHaveAttribute('data-different', 'false');
    const zlfRow = table.getByTestId('visit-compare-row').filter({ hasText: 'Phí chẩn đoán (zlf)' });
    await expect(zlfRow).toHaveAttribute('data-different', 'true');
    // Ô khác nhau tô đậm (font-bold): có ô đậm; ô giống nhau không đậm.
    await expect(table.getByTestId('visit-compare-cell-diff').first()).toBeVisible();
    await expect(ghfRow.getByTestId('visit-compare-cell-diff')).toHaveCount(0);
    await expect(ghfRow.getByTestId('visit-compare-cell')).toHaveCount(2);
    // Đủ 2 rồi: 2 ô chọn còn lại bị khóa.
    await expect(boxes.nth(2)).toBeDisabled();
    await expect(boxes.nth(3)).toBeDisabled();

    // Bỏ chọn 1 lần: bảng biến mất, hướng dẫn quay lại.
    await boxes.nth(1).uncheck();
    await expect(page.getByTestId('visit-compare-table')).toHaveCount(0);
    await expect(page.getByTestId('visit-compare-hint')).toContainText('Đã chọn 1/2 lần khám');
  });
});
