import { expect, test } from '@playwright/test';

/**
 * E2E dot-109 #118 — Lọc danh mục thuốc theo mã dạng bào chế `jx` (Base HOSP).
 * Chạy trên staging 3540 (config override playwright.dot109.config.ts,
 * globalSetup login đúng 1 lần, storageState /tmp/dot109-storage.json).
 * Dữ liệu thật: WebAPI.Manage 8016 `GetMedicinePage` (app-token → API.Manage):
 * thuốc total 300; jx chỉ là mã (không tên dạng) nên dropdown hiện mã thô.
 * KHÔNG test sai mật khẩu.
 * Lưu ý Playwright 1.55: page.request/context.request KHÔNG tự gắn cookie
 * browser context — API đã login phải gọi bằng fetch trong page.evaluate.
 */

const MED_URL = '/du-lieu-co-ban/danh-muc-thuoc';

async function bffGet(page: import('@playwright/test').Page, path: string) {
  return page.evaluate(async (p) => {
    const res = await fetch(p);
    return { status: res.status, json: (await res.json()) as Record<string, unknown> };
  }, path);
}

/** Đọc mã jx ở cột thứ 7 của 1 dòng bảng. */
async function rowJx(row: import('@playwright/test').Locator): Promise<string> {
  return (await row.locator('td').nth(6).innerText()).trim();
}

test.describe('dot-109 — BFF không session trả 401', () => {
  test('BFF thuốc không cookie trả 401', async ({ browser }) => {
    const ctx = await browser.newContext({
      baseURL: 'http://127.0.0.1:3540',
      storageState: { cookies: [], origins: [] },
    });
    const res = await ctx.request.get('/api/danh-muc/thuoc');
    expect(res.status()).toBe(401);
    await ctx.close();
  });
});

test.describe('dot-109 — dropdown mã jx (dữ liệu thật)', () => {
  test('dropdown có đủ mã jx + đếm thật, tổng đếm ≤ 300', async ({ page }) => {
    await page.goto(MED_URL);
    const filter = page.getByTestId('medicine-search-jx-filter');
    await expect(filter).toBeEnabled();
    await expect(filter.locator('option').first()).toContainText('Tất cả dạng bào chế (300 thuốc)');
    const options = await filter.locator('option').all();
    // Ít nhất 2 option (Tất cả + ≥1 mã) và mỗi mã đều có đếm ≥ 1.
    expect(options.length).toBeGreaterThan(1);
    let sum = 0;
    for (const opt of options.slice(1)) {
      const text = (await opt.innerText()).trim();
      const m = text.match(/^Mã (\S+) — (\d+) thuốc$/);
      expect(m, `option sai định dạng: ${text}`).not.toBeNull();
      sum += Number(m?.[2]);
    }
    expect(sum).toBeGreaterThan(0);
    expect(sum).toBeLessThanOrEqual(300);
  });

  test('BFF tải toàn bộ 300 dòng qua 3 trang pageSize=100 (nguồn đếm của dropdown)', async ({
    page,
  }) => {
    await page.goto(MED_URL);
    let total = 0;
    let seen = 0;
    for (let p = 1; p <= 3; p++) {
      const { status, json } = await bffGet(page, `/api/danh-muc/thuoc?page=${p}&pageSize=100`);
      expect(status).toBe(200);
      expect(json.ok).toBe(true);
      total = (json.total as number) ?? 0;
      seen += ((json.data as unknown[]) ?? []).length;
    }
    expect(total).toBe(300);
    expect(seen).toBe(300);
  });
});

test.describe('dot-109 — lọc theo mã jx', () => {
  test("chọn mã jx '3': chỉ hiện thuốc jx 3, đếm khớp option", async ({ page }) => {
    await page.goto(MED_URL);
    const filter = page.getByTestId('medicine-search-jx-filter');
    await expect(filter).toBeEnabled();
    const optionText = (await filter.locator('option[value="3"]').innerText()).trim();
    const m = optionText.match(/^Mã 3 — (\d+) thuốc$/);
    expect(m, `không có option mã 3: ${optionText}`).not.toBeNull();
    const expected = Number(m?.[1]);
    await filter.selectOption('3');
    await expect(page.getByTestId('medicine-search-count')).toContainText(
      `Mã dạng bào chế 3: Tổng ${expected} thuốc`,
    );
    const rows = page.getByTestId('medicine-search-row');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeLessThanOrEqual(20);
    for (const row of await rows.all()) {
      expect(await rowJx(row)).toBe('3');
    }
    // Aspirin (jx 3 thật, dot-81) phải có trong kết quả khi tìm đúng mã.
    await expect(page.getByText('Aspirin Vien bao tan o ruot')).toBeVisible();
  });

  test("jx '33' + từ khóa 'Hong': chỉ còn thuốc jx 33 khớp 'Hong' (kết hợp lọc)", async ({ page }) => {
    await page.goto(MED_URL);
    const filter = page.getByTestId('medicine-search-jx-filter');
    await expect(filter).toBeEnabled();
    await filter.selectOption('33');
    await page.getByTestId('medicine-search-keyword').fill('Hong');
    await page.getByRole('button', { name: 'Tìm kiếm' }).click();
    const countText = await page.getByTestId('medicine-search-count').innerText();
    const m = countText.match(/Mã dạng bào chế 33: Tổng (\d+) thuốc/);
    expect(m, `dòng đếm sai định dạng: ${countText}`).not.toBeNull();
    const total = Number(m?.[1]);
    // Dữ liệu thật: có 3 thuốc jx 33 khớp 'Hong' (không chỉ Hong hoa) — đếm
    // theo dữ liệu trả về thay vì hardcode 1.
    expect(total).toBeGreaterThanOrEqual(1);
    const rows = page.getByTestId('medicine-search-row');
    await expect(rows).toHaveCount(total);
    for (const row of await rows.all()) {
      expect(await rowJx(row)).toBe('33');
      const name = (await row.locator('td').nth(1).innerText()).toLowerCase();
      const code = (await row.locator('td').nth(0).innerText()).trim();
      expect(name.includes('hong') || code === 'Hong').toBe(true);
    }
    // Hong hoa (jx 33 thật, dot-81) phải có trong kết quả.
    await expect(rows.filter({ hasText: 'Hong hoa' })).toHaveCount(1);
  });

  test('chọn lại Tất cả: trở về đủ 300 thuốc, phân trang server-side', async ({ page }) => {
    await page.goto(MED_URL);
    const filter = page.getByTestId('medicine-search-jx-filter');
    await expect(filter).toBeEnabled();
    await filter.selectOption('3');
    await expect(page.getByTestId('medicine-search-count')).toContainText('Mã dạng bào chế 3:');
    await filter.selectOption('');
    await expect(page.getByTestId('medicine-search-count')).toContainText('Tổng 300 thuốc');
    await expect(page.getByTestId('medicine-search-row')).toHaveCount(20);
  });
});
