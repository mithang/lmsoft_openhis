import { expect, request, test } from '@playwright/test';

/**
 * E2E dot-56 #61 — trang quản trị user chỉ-đọc (Base Web).
 * - Login ĐÚNG 1 lần duy nhất trong globalSetup, lưu storageState vào
 *   /tmp/dot56-auth.json, mọi test tái dùng phiên đó (không login lại từng test).
 * - Mật khẩu demo 000000 lấy lúc chạy qua env DOT56_E2E_PASSWORD (đọc bằng
 *   rs2-sql.sh, KHÔNG ghi vào file/test). Không có test sai mật khẩu.
 * - Số user thật (probe dot-56, BaseAPI 7001; BFF khóa org theo session nên
 *   tổng 6 user — probe biến thể (b) có OrganizeId demo, không phải 7 của
 *   biến thể (a) không org). Tìm kiếm keyword account thật → 1 dòng; keyword không tồn
 *   tại → rỗng trung thực. Phân trang server-side (mặc định 5 dòng/trang → 2 trang).
 * - Chi tiết: đúng account + mục role/session ghi rõ chưa có dữ liệu.
 * - 401 khi chưa login (1 test).
 */

const AUTH_FILE = '/tmp/dot56-auth.json';
const BASE = 'http://127.0.0.1:3522';

test.beforeAll(async () => {
  test.skip(!process.env.DOT56_E2E_PASSWORD, 'Thiếu env DOT56_E2E_PASSWORD — bỏ qua suite cần login đúng');
});

test.use({ storageState: AUTH_FILE });

test.describe('dot-56 — bảng user chỉ-đọc', () => {
  test('bảng load đúng 6 user thật + tổng', async ({ page }) => {
    await page.goto('/quan-tri/nguoi-dung');
    await expect(page.getByRole('heading', { name: /^Quản trị người dùng$/ })).toBeVisible();
    await expect(page.getByTestId('readonly-note')).toContainText('Chỉ đọc');
    await expect(page.getByTestId('readonly-note')).toContainText('chờ quyết #1');
    await expect(page.getByTestId('nguoi-dung-count')).toContainText('Tổng số: 5 / 6 user');
    await expect(page.getByTestId('nguoi-dung-table').getByRole('table')).toBeVisible();
    await expect(page.getByTestId('nguoi-dung-pagination')).toContainText('Trang 1 / 2 — tổng 6 user');
    await expect(page.getByText('Cây chọn user theo org/khoa chưa có dữ liệu')).toBeVisible();
  });

  test('tìm kiếm keyword account thật → 1 dòng', async ({ page }) => {
    await page.goto('/quan-tri/nguoi-dung');
    await expect(page.getByTestId('nguoi-dung-count')).toContainText('Tổng số: 5 / 6 user');
    await page.getByTestId('nguoi-dung-search').fill('000000');
    await page.getByTestId('nguoi-dung-search-btn').click();
    await expect(page.getByTestId('nguoi-dung-count')).toContainText('Tổng số: 1 / 1 user');
    await expect(page.getByTestId('nguoi-dung-row-000000')).toBeVisible();
  });

  test('keyword không tồn tại → rỗng trung thực', async ({ page }) => {
    await page.goto('/quan-tri/nguoi-dung');
    await page.getByTestId('nguoi-dung-search').fill('ZZZ_KHONG_TON_TAI_123');
    await page.getByTestId('nguoi-dung-search-btn').click();
    await expect(page.getByTestId('nguoi-dung-count')).toContainText('Tổng số: 0 / 0 user');
    await expect(page.getByText('Không tìm thấy người dùng nào')).toBeVisible();
  });

  test('phân trang: 5 dòng/trang, sang trang 2 còn 1 dòng', async ({ page }) => {
    await page.goto('/quan-tri/nguoi-dung');
    await expect(page.getByTestId('nguoi-dung-pagination')).toContainText('Trang 1 / 2 — tổng 6 user');
    await page.getByTestId('nguoi-dung-next').click();
    await expect(page.getByTestId('nguoi-dung-pagination')).toContainText('Trang 2 / 2 — tổng 6 user');
    await expect(page.getByTestId('nguoi-dung-count')).toContainText('Tổng số: 1 / 6 user');
    await page.getByTestId('nguoi-dung-prev').click();
    await expect(page.getByTestId('nguoi-dung-pagination')).toContainText('Trang 1 / 2 — tổng 6 user');
  });

  test('sort Account đổi thứ tự (asc → desc)', async ({ page }) => {
    await page.goto('/quan-tri/nguoi-dung');
    await expect(page.getByTestId('nguoi-dung-count')).toContainText('Tổng số: 5 / 6 user');
    const firstAsc = await page.getByTestId('nguoi-dung-table').getByRole('table').locator('tbody tr').first().locator('td').first().innerText();
    await page.getByTestId('nguoi-dung-sort').click();
    await expect(page.getByTestId('nguoi-dung-sort')).toContainText('Z → A');
    const firstDesc = await page.getByTestId('nguoi-dung-table').getByRole('table').locator('tbody tr').first().locator('td').first().innerText();
    expect(firstDesc).not.toBe(firstAsc);
  });

  test('lọc theo khoa: dropdown lấy từ dữ liệu thật, lọc đúng', async ({ page }) => {
    await page.goto('/quan-tri/nguoi-dung');
    await expect(page.getByTestId('nguoi-dung-count')).toContainText('Tổng số: 5 / 6 user');
    const options = await page.getByTestId('nguoi-dung-dept').locator('option').allInnerTexts();
    expect(options.length).toBeGreaterThan(1); // "Tất cả khoa" + ít nhất 1 khoa thật
    const firstDept = await page.getByTestId('nguoi-dung-dept').locator('option').nth(1).getAttribute('value');
    expect(firstDept).toBeTruthy();
    await page.getByTestId('nguoi-dung-dept').selectOption(firstDept as string);
    await expect(page.getByTestId('nguoi-dung-count')).toContainText('khoa');
    const countText = await page.getByTestId('nguoi-dung-count').innerText();
    expect(countText).toMatch(/Tổng số: \d+ \/ \d+ user/);
  });

  test('bấm 1 dòng → chi tiết đúng account + role/session ghi rõ chưa có dữ liệu', async ({ page }) => {
    await page.goto('/quan-tri/nguoi-dung');
    await expect(page.getByTestId('nguoi-dung-count')).toContainText('Tổng số: 5 / 6 user');
    await page.getByTestId('nguoi-dung-row-000000').click();
    await expect(page).toHaveURL(/\/quan-tri\/nguoi-dung\/000000$/);
    await expect(page.getByRole('heading', { name: /Người dùng:/ })).toBeVisible();
    await expect(page.getByTestId('nguoi-dung-detail')).toBeVisible();
    await expect(page.getByTestId('nguoi-dung-roles')).toBeVisible();
    await expect(page.getByTestId('nguoi-dung-roles')).not.toContainText('chưa làm');
    await expect(page.getByTestId('nguoi-dung-sessions')).toContainText('Không có endpoint nào trả session');
    await expect(page.getByText('Mã nhân viên (gh)')).toBeVisible();
  });
});

test.describe('dot-56 — 401 khi chưa login', () => {
  test('BFF /api/nguoi-dung trả 401 khi chưa đăng nhập', async () => {
    const ctx = await request.newContext({ baseURL: BASE });
    const r = await ctx.get('/api/nguoi-dung?offset=0&limit=5');
    expect(r.status()).toBe(401);
    const body = (await r.json()) as { ok?: boolean };
    expect(body.ok).toBe(false);
    await ctx.dispose();
  });

  test('BFF /api/nguoi-dung/000000 trả 401 khi chưa đăng nhập', async () => {
    const ctx = await request.newContext({ baseURL: BASE });
    const r = await ctx.get('/api/nguoi-dung/000000');
    expect(r.status()).toBe(401);
    const body = (await r.json()) as { ok?: boolean };
    expect(body.ok).toBe(false);
    await ctx.dispose();
  });
});
