import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-44 — Danh sách bệnh nhân nội trú #49 (web-sett).
 *
 * Dữ liệu thật đã biết (probe live đợt 6 + verify dot-11/dot-41):
 * - InHosPatientQuery paradata rỗng -> code 10000, đúng 1 dòng: zyh 01000,
 *   zybz "3" (đã xuất viện), cyrq 2024-10-24, ryrq 2024-10-16 16:28:56,
 *   zyts 8, bqmc "Khu 1 Khoa Noi", cw 01, xm 阿炳 (còn tiếng Trung, hiện
 *   thô), kh 10000, brxzmc "Tu chi tra", nl "25岁".
 * - Lọc trạng thái client-side: "Đã xuất viện" -> 1 dòng; "Đang nằm" ->
 *   rỗng THẬT trên demo (BN duy nhất đã xuất viện) — ghi rõ, không phải
 *   lỗi; "Tất cả" -> 1 dòng.
 * - Bấm tên 1 dòng -> /tom-tat-nam-vien?zyh=01000, trang #7 tự điền + tự
 *   tra cứu (deep-link dot-41).
 * - Ô "BN đã xuất viện" trên dashboard #11 link sang /danh-sach-ra-vien
 *   (#45) — khép luồng.
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (tests/e2e/.auth/dot44-auth.json — KHÔNG dùng
 * test-results/ vì Playwright xóa thư mục đó mỗi lần chạy test, bài học
 * dot-30). Chạy lại spec / script chụp ảnh thì tái dùng phiên đã lưu
 * (guard theo kích thước file) — 0 login thêm. Không test sai mật khẩu.
 *
 * BÀI HỌC dot-41/dot-42 (login PHẢI chạy đúng baseURL staging vòng):
 * session BFF là in-memory theo process nên auth chỉ dùng được trên đúng
 * cổng staging của vòng — chạy spec với
 * SETT_E2E_BASE_URL=http://127.0.0.1:3522, KHÔNG login nhầm trên 3521.
 * BÀI HỌC dot-30/dot-42 (fill-before-hydrate): chờ heading login hiện,
 * fill, verify input_value() cả 2 ô, fill lại tối đa 3 lần, mới click.
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot44-auth.json';

async function fillLogin(page: import('@playwright/test').Page, password: string) {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password);
    const user = await page.getByLabel('Tên đăng nhập').inputValue();
    const pass = await page.getByLabel('Mật khẩu').inputValue();
    if (user === DEMO_USER && pass === password) return;
  }
  throw new Error('Không fill được form login sau 3 lần (input_value không khớp)');
}

test.describe.serial('Sett dot-44 — Danh sách bệnh nhân nội trú #49', () => {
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
    await fillLogin(page, password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('chưa đăng nhập vào /danh-sach-noi-tru thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/danh-sach-noi-tru');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await ctx.close();
  });

  test('danh sách nội trú: hiện đúng 1 dòng thật (zyh 01000, đã xuất viện)', async ({ page }) => {
    await page.goto('/danh-sach-noi-tru');
    const list = page.getByTestId('in-hos-list');
    await expect(list).toBeVisible();
    // Tổng 1 BN nội trú trong dữ liệu, 0 đang nằm, 1 đã xuất viện (mã zybz=3).
    await expect(list.getByText(/Tổng 1 BN nội trú trong dữ liệu, 0 đang nằm, 1 đã xuất viện/)).toBeVisible();
    const row = list.locator('tbody tr').first();
    await expect(row.getByRole('link', { name: '阿炳' })).toBeVisible();
    await expect(row.getByText('01000')).toBeVisible();
    await expect(row.getByText('24/10/2024')).toBeVisible();
    await expect(row.getByText(/16\/10\/2024/)).toBeVisible();
    await expect(row.getByText('8 ngày')).toBeVisible();
    await expect(row.getByText('Khu 1 Khoa Noi')).toBeVisible();
    await expect(row.getByText(/Giường 01/)).toBeVisible();
    await expect(row.getByText('Tu chi tra')).toBeVisible();
    await expect(row.getByText('Đã xuất viện (mã 3)')).toBeVisible();
    // Ghi rõ giới hạn thật: snapshot + tên chưa dịch + công nợ chờ dòng tiền.
    await expect(page.getByText(/chưa phải danh sách “đang nằm hôm nay”/)).toBeVisible();
    await expect(page.getByText(/chưa\s*dịch/)).toBeVisible();
    await expect(page.getByText(/công nợ ra viện vẫn chờ dòng tiền thật/)).toBeVisible();
  });

  test('lọc "Đã xuất viện" -> 1 dòng; lọc "Đang nằm" -> rỗng thật có ghi rõ', async ({ page }) => {
    await page.goto('/danh-sach-noi-tru');
    const list = page.getByTestId('in-hos-list');
    await expect(list).toBeVisible();
    await list.getByRole('button', { name: /Đã xuất viện \(1\)/ }).click();
    await expect(list.locator('tbody tr')).toHaveCount(1);
    await expect(list.locator('tbody tr').first().getByRole('link', { name: '阿炳' })).toBeVisible();
    await list.getByRole('button', { name: /Đang nằm \(0\)/ }).click();
    await expect(list.locator('tbody tr')).toHaveCount(0);
    await expect(list.getByText(/Không có bệnh nhân nào đang nằm trong dữ liệu/)).toBeVisible();
    await expect(list.getByText(/trạng thái rỗng thật, không phải lỗi kết nối/)).toBeVisible();
    await list.getByRole('button', { name: /Tất cả \(1\)/ }).click();
    await expect(list.locator('tbody tr')).toHaveCount(1);
  });

  test('bấm tên 1 dòng thì sang tóm tắt đợt nằm viện #7 và tự tra cứu', async ({ page }) => {
    await page.goto('/danh-sach-noi-tru');
    const list = page.getByTestId('in-hos-list');
    await list.locator('tbody tr').first().getByRole('link', { name: '阿炳' }).click();
    await expect(page).toHaveURL(/\/tom-tat-nam-vien\?zyh=01000/);
    // Deep-link tự điền mã + tự tra cứu: ô nhập = 01000, thẻ tóm tắt hiện.
    await expect(page.getByLabel(/Số nội trú \(zyh\) hoặc số thẻ \(kh\)/)).toHaveValue('01000');
    await expect(page.getByText(/Đã xuất viện \(mã 3\)/).first()).toBeVisible();
    await expect(page.getByText('01000').first()).toBeVisible();
  });

  test('ô "BN đã xuất viện" trên dashboard #11 link sang danh sách ra viện #45', async ({ page }) => {
    await page.goto('/dashboard-van-hanh');
    const tile = page.getByRole('link', { name: /BN đã xuất viện \(trong dữ liệu\).*Xem danh sách ra viện/s });
    await expect(tile).toBeVisible();
    await tile.click();
    await expect(page).toHaveURL(/\/danh-sach-ra-vien/);
    // Hồi quy #45: trang ra viện vẫn hiện đúng 1 dòng thật đã xuất viện.
    await expect(page.getByTestId('discharge-list')).toBeVisible();
    await expect(page.getByTestId('discharge-list').locator('tbody tr')).toHaveCount(1);
    await expect(
      page.getByTestId('discharge-list').locator('tbody tr').first().getByRole('link', { name: '阿炳' }),
    ).toBeVisible();
  });
});
