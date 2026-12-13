import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-51 — Sắp xếp bảng hàng đợi theo thời gian chờ #56 (web-sett).
 *
 * Dữ liệu thật đã biết (probe live các vòng trước):
 * - Hàng đợi #3: đúng 1 ca chờ (mzh 2410120860003, A Binh, Khoa Noi, queno 3,
 *   ghsj 2024-10-12 17:08:11, ysxm null) — demo chỉ 1 dòng nên 2 chế độ sắp
 *   xếp ("Mặc định (theo số thứ tự)" và "Chờ lâu nhất trước") cho cùng thứ tự
 *   là KẾT QUẢ ĐÚNG, không phải lỗi; giá trị sắp xếp chỉ hiện ở bệnh viện
 *   thật có nhiều ca chờ. Thứ tự nhiều dòng đã chứng minh bằng unit test
 *   (sortQueueRows, tests/unit/queue-board.test.ts).
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (tests/e2e/.auth/dot51-auth.json — KHÔNG dùng
 * test-results/ vì Playwright xóa thư mục đó mỗi lần chạy test, bài học
 * dot-30). Chạy lại spec thì tái dùng phiên đã lưu (guard theo kích thước
 * file) — 0 login thêm. Script chụp ảnh tái dùng đúng file auth này —
 * KHÔNG login thêm. BaseURL staging vòng: SETT_E2E_BASE_URL=
 * http://127.0.0.1:3522 (bài học dot-41: session BFF là in-memory theo
 * process — auth CHỈ dùng được trên đúng cổng staging của vòng, không login
 * nhầm trên 3521). Không test sai mật khẩu.
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot51-auth.json';

test.describe.serial('Sett dot-51 — Sắp xếp bảng hàng đợi theo thời gian chờ #56', () => {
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
    // Chờ hydrate xong rồi mới fill (bài học dot-30: fill trước hydrate bị
    // reset — lần chạy đầu spec này fail đúng chỗ này: heading sau login
    // không hiện vì mật khẩu bị reset về rỗng). Verify input_value sau khi
    // fill, fill lại tối đa 3 lần.
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
      await page.getByLabel('Mật khẩu').fill(password);
      const userOk = (await page.getByLabel('Tên đăng nhập').inputValue()) === DEMO_USER;
      const pwdOk = (await page.getByLabel('Mật khẩu').inputValue()).length === password.length;
      if (userOk && pwdOk) break;
      if (attempt === 2) throw new Error('Không fill được form login sau 3 lần thử — dừng, không gửi mật khẩu sai');
      await page.waitForTimeout(1000);
    }
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('chưa đăng nhập vào /hang-doi-kham thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/hang-doi-kham');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await ctx.close();
  });

  test('dropdown sắp xếp: đủ 2 lựa chọn, mặc định "Mặc định (theo số thứ tự)", bảng hiện đúng 1 ca A Binh số 3', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/hang-doi-kham');
    await expect(page.getByRole('heading', { name: /Bảng hàng đợi khám ngoại trú/ })).toBeVisible();
    const sort = page.getByTestId('queue-sort-select');
    await expect(sort).toBeVisible();
    await expect(sort).toHaveValue('queno');
    await expect(sort.locator('option')).toHaveCount(2);
    await expect(sort.locator('option').nth(0)).toHaveText('Mặc định (theo số thứ tự)');
    await expect(sort.locator('option').nth(1)).toHaveText('Chờ lâu nhất trước');
    const rows = page.getByTestId('queue-row');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('A Binh');
    // Ghi rõ giới hạn thật ngay dưới dropdown.
    await expect(page.getByText('demo chỉ có 1 ca chờ nên')).toBeVisible();
  });

  test('chọn "Chờ lâu nhất trước": vẫn đúng 1 ca đó — demo 1 dòng nên 2 chế độ trùng nhau là ĐÚNG', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/hang-doi-kham');
    const sort = page.getByTestId('queue-sort-select');
    await sort.waitFor();
    await sort.selectOption({ value: 'ghsj' });
    await expect(sort).toHaveValue('ghsj');
    const rows = page.getByTestId('queue-row');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('A Binh');
    // Đổi lại mặc định -> vẫn 1 ca (trang không reload, state sắp xếp đổi được 2 chiều).
    await sort.selectOption({ value: 'queno' });
    await expect(sort).toHaveValue('queno');
    await expect(page.getByTestId('queue-row')).toHaveCount(1);
  });

  test('hồi quy: lọc bác sĩ vẫn hoạt động + ?khoa=Khoa Noi vẫn hiện đúng 1 ca', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/hang-doi-kham');
    await page.getByTestId('queue-doctor-filter').waitFor();
    await page.getByTestId('queue-doctor-filter').selectOption({ value: 'Chưa phân bác sĩ' });
    await expect(page.getByTestId('queue-row')).toHaveCount(1);
    await expect(page.getByTestId('queue-row').first()).toContainText('A Binh');
    await page.goto('/hang-doi-kham?khoa=Khoa%20Noi');
    await expect(page.getByTestId('queue-dept-filter-banner')).toBeVisible();
    await expect(page.getByTestId('queue-row')).toHaveCount(1);
    await expect(page.getByTestId('queue-row').first()).toContainText('A Binh');
  });

  test('kiosk: dropdown sắp xếp hiện + 1 ca; TV: ẩn dropdown (màn hình treo tường không lọc/sắp)', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/kiosk/hang-doi');
    await expect(page.getByTestId('queue-sort-select')).toBeVisible();
    await expect(page.getByTestId('queue-sort-select')).toHaveValue('queno');
    await expect(page.getByTestId('queue-row')).toHaveCount(1);
    await page.goto('/man-hinh-phong-cho');
    await expect(page.getByTestId('queue-board')).toHaveAttribute('data-mode', 'tv');
    await expect(page.getByTestId('queue-sort-select')).toHaveCount(0);
    await expect(page.getByTestId('queue-row')).toHaveCount(1);
  });
});
