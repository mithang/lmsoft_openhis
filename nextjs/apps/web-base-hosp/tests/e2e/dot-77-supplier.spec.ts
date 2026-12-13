import { expect, test } from '@playwright/test';

/**
 * E2E dot-77 #70 — Trang nhà cung cấp thuốc chỉ-đọc (Base HOSP).
 * Chạy trên staging 3526 (config override /tmp/dot77-playwright.config.ts,
 * globalSetup login đúng 1 lần, storageState /tmp/dot77-storage.json).
 * Dữ liệu thật: HOSP.API 5333 `MedicineSupplier/Query`, demo 3 NCC
 * (00000030 / 00000032 / 00000033). KHÔNG test sai mật khẩu.
 * Lưu ý Playwright 1.55: page.request/context.request KHÔNG tự gắn cookie
 * browser context — API đã login phải gọi bằng fetch trong page.evaluate.
 */

const LIST_URL = '/du-lieu-co-ban/nha-cung-cap-thuoc';

async function bffGet(page: import('@playwright/test').Page, path: string) {
  return page.evaluate(async (p) => {
    const res = await fetch(p);
    return { status: res.status, json: (await res.json()) as Record<string, unknown> };
  }, path);
}

test('BFF /api/hosp/suppliers không session → 401', async ({ browser }) => {
  // Context mới KHÔNG kế thừa storageState của config (Playwright 1.55:
  // browser.newContext() trong test vẫn mang baseURL/storageState mặc định
  // nên phải ghi đè tường minh bằng storageState rỗng).
  const ctx = await browser.newContext({
    baseURL: 'http://127.0.0.1:3526',
    storageState: { cookies: [], origins: [] },
  });
  const res = await ctx.request.get('/api/hosp/suppliers');
  expect(res.status()).toBe(401);
  await ctx.close();
});

test('BFF có session → 200, đúng 3 NCC thật, khớp probe', async ({ page }) => {
  await page.goto(LIST_URL);
  const { status, json } = await bffGet(page, '/api/hosp/suppliers');
  expect(status).toBe(200);
  expect(json.ok).toBe(true);
  expect(json.total).toBe(3);
  const codes = ((json.data as { gysCode: string }[]) ?? []).map((r) => r.gysCode);
  expect(codes).toEqual(['00000030', '00000032', '00000033']);
});

test('BFF phân trang: page=2&pageSize=2 → 1 dòng cuối, totalPages=2', async ({ page }) => {
  await page.goto(LIST_URL);
  const { status, json } = await bffGet(page, '/api/hosp/suppliers?page=2&pageSize=2');
  expect(status).toBe(200);
  expect(json.total).toBe(3);
  expect(json.totalPages).toBe(2);
  expect(json.page).toBe(2);
  expect(((json.data as { gysCode: string }[]) ?? []).map((r) => r.gysCode)).toEqual(['00000033']);
});

test('BFF thiếu tham số phân trang sai → 400', async ({ page }) => {
  await page.goto(LIST_URL);
  const { status } = await bffGet(page, '/api/hosp/suppliers?page=0');
  expect(status).toBe(400);
});

test('Trang bảng: load đủ 3 NCC, tìm skyy → 1 dòng, tìm không có → empty', async ({ page }) => {
  await page.goto(LIST_URL);
  await expect(page.getByRole('heading', { name: 'Nhà cung cấp thuốc' })).toBeVisible();
  await expect(page.getByTestId('supplier-search-count')).toContainText('Tổng 3 nhà cung cấp');
  await expect(page.getByTestId('supplier-search-row')).toHaveCount(3);
  // Chờ load xong hẳn trước khi tương tác (VM yếu: nút Tìm kiếm disable khi loading).
  await expect(page.getByTestId('supplier-search-loading')).toHaveCount(0);

  await page.getByTestId('supplier-search-keyword').fill('skyy');
  await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
  await expect(page.getByTestId('supplier-search-count')).toContainText('Tổng 1 nhà cung cấp');
  await expect(page.getByTestId('supplier-search-row')).toHaveCount(1);
  await expect(page.getByTestId('supplier-search-row').first()).toContainText('00000032');

  await page.getByTestId('supplier-search-keyword').fill('ZZZNOPE');
  await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
  await expect(page.getByTestId('supplier-search-empty')).toBeVisible();
});

test('Trang chi tiết 00000032: đúng NCC + panel chưa có dữ liệu thuốc', async ({ page }) => {
  await page.goto(`${LIST_URL}/00000032`);
  await expect(page.getByRole('heading', { name: 'Chi tiết nhà cung cấp' })).toBeVisible();
  await expect(page.getByTestId('supplier-detail-gyscode')).toHaveText('00000032');
  await expect(page.getByTestId('supplier-detail-gysmc')).toHaveText('新致开源医药有限责任公司');
  await expect(page.getByTestId('supplier-detail-no-drugs')).toContainText('Chưa có dữ liệu thuốc theo nhà cung cấp');
});

test('Trang chi tiết mã không có → empty', async ({ page }) => {
  await page.goto(`${LIST_URL}/99999999`);
  await expect(page.getByTestId('supplier-detail-empty')).toBeVisible();
});
