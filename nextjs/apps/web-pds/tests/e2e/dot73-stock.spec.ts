import { expect, test, type BrowserContext } from '@playwright/test';

/**
 * E2E dot-73 #82 — tra cứu tồn kho thuốc + bộ phận nhà thuốc theo thuốc (PDS).
 * Dữ liệu thật qua BFF /api/pds/stock + /api/pds/pharmacy-departments
 * (PDS.API 5337 Stock/query + EmpowermentPharmacyDepartmentQuery, đã probe
 * /tmp/dot73-probe/ + re-probe 2026-12-13).
 *
 * LOGIN: 1 lần đúng duy nhất trong beforeAll của file này (mật khẩu demo qua
 * env PDS_E2E_PASSWORD, không ghi vào file/test). Các test tái dùng cùng
 * browser context đã login — KHÔNG login lại từng test.
 * KHÔNG test sai mật khẩu (đã đủ lần tích lũy ở các vòng trước).
 */

const DEMO_USER = '000000';
const BASE_URL = process.env.PDS_E2E_BASE_URL ?? 'http://127.0.0.1:3523';

let ctx: BrowserContext;

test.beforeAll(async ({ browser }) => {
  // VM yếu (2 server Next + 5337/8015/8016 + SQL Server): login + hydration CSR
  // có thể chậm — nới timeout hook lên 240s (tiền lệ dot-3 PDS).
  test.setTimeout(240_000);
  const password = process.env.PDS_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env PDS_E2E_PASSWORD — bỏ qua nhóm test đã login');
  ctx = await browser.newContext({ baseURL: BASE_URL });
  const page = await ctx.newPage();
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await expect(page.getByLabel('Tên đăng nhập')).toBeVisible({ timeout: 120_000 });
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Hệ thống dược/i })).toBeVisible({ timeout: 120_000 });
  await page.close();
});

test.afterAll(async () => {
  await ctx?.close();
});

test.describe('dot-73 — tra cứu tồn kho thuốc', () => {
  test.setTimeout(180_000);
  test('trang tra cứu hiện tồn kho thật kho 18 (Hong hoa kysl 990)', async () => {
    const page = await ctx.newPage();
    await page.goto('/tra-cuu-ton-kho');
    await expect(page.getByRole('heading', { name: 'Tra cứu tồn kho' })).toBeVisible();
    await expect(page.getByTestId('stock-summary')).toContainText('Nha thuoc Y hoc co truyen', { timeout: 120_000 });
    await expect(page.getByTestId('stock-summary')).toContainText('216 thuốc có bản ghi tồn');
    await expect(page.getByRole('table', { name: 'Danh sách tồn kho thuốc' })).toBeVisible();
    await expect(page.getByTestId('stock-pageinfo')).toContainText('Trang 1 /');
    await page.close();
  });

  test('tìm "Hong hoa" trả đúng 1 dòng; bấm Xem hiện chi tiết + bộ phận nhà thuốc', async () => {
    const page = await ctx.newPage();
    await page.goto('/tra-cuu-ton-kho');
    await expect(page.getByTestId('stock-summary')).toBeVisible({ timeout: 120_000 });
    await page.getByLabel('Từ khóa (tên / mã / chữ đầu phiên âm)').fill('Hong hoa');
    await page.getByRole('button', { name: 'Tra cứu tồn kho' }).click();
    await expect(page.getByTestId('stock-pageinfo')).toContainText('tổng 1 dòng khớp lọc');
    await expect(page.getByRole('cell', { name: 'Hong hoa', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Xem', exact: true }).first().click();
    await expect(page.getByTestId('stock-detail')).toBeVisible();
    await expect(page.getByTestId('stock-detail')).toContainText('01002022');
    await expect(page.getByTestId('stock-depts')).toContainText('Nha thuoc Y hoc co truyen');
    await page.close();
  });

  test('lọc sắp hết ở kho 21 (kysl 0) hiện toàn thuốc hết hàng', async () => {
    const page = await ctx.newPage();
    await page.goto('/tra-cuu-ton-kho');
    await expect(page.getByTestId('stock-summary')).toBeVisible({ timeout: 120_000 });
    await page.getByLabel('Kho / nhà thuốc (yfbm)').selectOption('00000021');
    await page.getByLabel('Chỉ thuốc sắp hết hàng (khả dụng ≤ ngưỡng)').check();
    await page.getByRole('button', { name: 'Tra cứu tồn kho' }).click();
    await expect(page.getByTestId('stock-summary')).toContainText('Kho thuoc Y hoc co truyen');
    await expect(page.getByTestId('stock-summary')).toContainText('hết hàng');
    await page.close();
  });
});

test.describe('dot-73 — bộ phận nhà thuốc theo thuốc', () => {
  test.setTimeout(180_000);
  test('ypId 980 trả đúng 2 bộ phận nhà thuốc', async () => {
    const page = await ctx.newPage();
    await page.goto('/tra-cuu-bo-phan-nha-thuoc');
    await expect(page.getByRole('heading', { name: 'Tra cứu bộ phận nhà thuốc theo thuốc' })).toBeVisible();
    await page.getByLabel('Mã thuốc nội bộ').fill('980');
    await page.getByRole('button', { name: 'Tra cứu bộ phận nhà thuốc' }).click();
    await expect(page.getByTestId('dept-summary')).toContainText('2 bộ phận nhà thuốc', { timeout: 120_000 });
    await expect(page.getByRole('table', { name: 'Danh sách bộ phận nhà thuốc theo thuốc' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Nha thuoc Y hoc co truyen' })).toBeVisible();
    await page.close();
  });

  test('tìm thuốc "Hong hoa" rồi bấm kết quả tra cứu ngay', async () => {
    const page = await ctx.newPage();
    await page.goto('/tra-cuu-bo-phan-nha-thuoc');
    await page.getByLabel('Tìm thuốc theo tên hoặc mã').fill('Hong hoa');
    await page.getByRole('button', { name: 'Tìm thuốc' }).click();
    await expect(page.getByTestId('dept-picks')).toContainText('Hong hoa', { timeout: 120_000 });
    await page.getByTestId('dept-picks').getByRole('button', { name: /Hong hoa/ }).first().click();
    await expect(page.getByTestId('dept-summary')).toBeVisible();
    await page.close();
  });
});

test.describe('dot-73 — BFF auth', () => {
  test('/api/pds/stock không cookie → 401; có cookie → 200 dữ liệu thật', async () => {
    const noAuth = await fetch(`${BASE_URL}/api/pds/stock?yfbm=00000018&pageSize=1`);
    expect(noAuth.status).toBe(401);
    const cookies = await ctx.cookies();
    const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join('; ');
    const authed = await fetch(`${BASE_URL}/api/pds/stock?yfbm=00000018&pageSize=1`, {
      headers: { Cookie: cookieHeader },
    });
    expect(authed.status).toBe(200);
    const json = (await authed.json()) as { ok: boolean; counts: { stockRows: number } };
    expect(json.ok).toBe(true);
    expect(json.counts.stockRows).toBe(216);
  });

  test('/api/pds/pharmacy-departments?ypId=x → 400', async () => {
    const cookies = await ctx.cookies();
    const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join('; ');
    const res = await fetch(`${BASE_URL}/api/pds/pharmacy-departments?ypId=x`, {
      headers: { Cookie: cookieHeader },
    });
    expect(res.status).toBe(400);
  });
});
