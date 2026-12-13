import { expect, test } from '@playwright/test';

/**
 * E2E dot-81 #81 — Danh mục thuốc / thu phí / vật tư chỉ-đọc (Base HOSP).
 * Chạy trên staging 3527 (config override playwright.dot81.config.ts,
 * globalSetup login đúng 1 lần, storageState /tmp/dot81-storage.json).
 * Dữ liệu thật: WebAPI.Manage 8016 `BaseData/*` (app-token PDS → API.Manage):
 * thuốc total 300, nhóm thu phí 57, hạng mục thu phí total 23949, vật tư total 0.
 * KHÔNG test sai mật khẩu.
 * Lưu ý Playwright 1.55: page.request/context.request KHÔNG tự gắn cookie
 * browser context — API đã login phải gọi bằng fetch trong page.evaluate.
 */

const MED_URL = '/du-lieu-co-ban/danh-muc-thuoc';
const CHARGE_URL = '/du-lieu-co-ban/danh-muc-thu-phi';
const MATERIAL_URL = '/du-lieu-co-ban/vat-tu';

async function bffGet(page: import('@playwright/test').Page, path: string) {
  return page.evaluate(async (p) => {
    const res = await fetch(p);
    return { status: res.status, json: (await res.json()) as Record<string, unknown> };
  }, path);
}

test.describe('dot-81 — BFF không session trả 401', () => {
  test('6 BFF route không cookie trả 401', async ({ browser }) => {
    const ctx = await browser.newContext({
      baseURL: 'http://127.0.0.1:3527',
      storageState: { cookies: [], origins: [] },
    });
    for (const url of [
      '/api/danh-muc/thuoc',
      '/api/danh-muc/thuoc/00001904-1',
      '/api/danh-muc/thu-phi',
      '/api/danh-muc/thu-phi/20240613',
      '/api/danh-muc/vat-tu',
      '/api/danh-muc/nhom-thu-phi',
    ]) {
      const res = await ctx.request.get(url);
      expect(res.status()).toBe(401);
    }
    await ctx.close();
  });
});

test.describe('dot-81 — BFF thuốc (GetMedicinePage)', () => {
  test('trang 1: 20 dòng, total 300, khớp probe', async ({ page }) => {
    await page.goto(MED_URL);
    const { status, json } = await bffGet(page, '/api/danh-muc/thuoc?page=1&pageSize=20');
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.total).toBe(300);
    expect(json.totalPages).toBe(15);
    expect(((json.data as unknown[]) ?? []).length).toBe(20);
  });

  test('trang 2: 20 dòng, total 300 (phân trang server-side)', async ({ page }) => {
    await page.goto(MED_URL);
    const { status, json } = await bffGet(page, '/api/danh-muc/thuoc?page=2&pageSize=20');
    expect(status).toBe(200);
    expect(json.total).toBe(300);
    expect(json.page).toBe(2);
    expect(((json.data as unknown[]) ?? []).length).toBe(20);
  });

  test('tìm "Hong hoa" → 1 dòng, ypCode 01002022, lsj 0.684', async ({ page }) => {
    await page.goto(MED_URL);
    const { status, json } = await bffGet(
      page,
      '/api/danh-muc/thuoc?keyword=' + encodeURIComponent('Hong hoa'),
    );
    expect(status).toBe(200);
    expect(json.total).toBe(1);
    const row = (json.data as { ypCode: string; ypmc: string; lsj: number }[])[0];
    expect(row.ypCode).toBe('01002022');
    expect(row.ypmc).toBe('Hong hoa');
    expect(row.lsj).toBe(0.684);
  });

  test('chi tiết 00001904-1: Aspirin, lsj 6.968', async ({ page }) => {
    await page.goto(MED_URL);
    const { status, json } = await bffGet(page, '/api/danh-muc/thuoc/00001904-1');
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    const row = json.data as { ypmc: string; lsj: number; jx: string };
    expect(row.ypmc).toBe('Aspirin Vien bao tan o ruot');
    expect(row.lsj).toBe(6.968);
    expect(row.jx).toBe('3');
  });

  test('chi tiết mã không có → 404, found false', async ({ page }) => {
    await page.goto(MED_URL);
    const { status, json } = await bffGet(page, '/api/danh-muc/thuoc/KHONG-CO');
    expect(status).toBe(404);
    expect(json.found).toBe(false);
  });

  test('page=0 → 400', async ({ page }) => {
    await page.goto(MED_URL);
    const { status } = await bffGet(page, '/api/danh-muc/thuoc?page=0');
    expect(status).toBe(400);
  });
});

test.describe('dot-81 — BFF thu phí + nhóm + vật tư', () => {
  test('nhóm thu phí: 57 dòng, có 104 Phi xet nghiem', async ({ page }) => {
    await page.goto(CHARGE_URL);
    const { status, json } = await bffGet(page, '/api/danh-muc/nhom-thu-phi');
    expect(status).toBe(200);
    expect(json.total).toBe(57);
    const cats = json.data as { dlCode: string; dlmc: string }[];
    expect(cats.find((c) => c.dlCode === '104')?.dlmc).toBe('Phi xet nghiem');
    expect(cats.find((c) => c.dlCode === '04')?.dlmc).toBe('Phi kiem tra');
  });

  test('thu phí trang 1: total 23949, khớp probe', async ({ page }) => {
    await page.goto(CHARGE_URL);
    const { status, json } = await bffGet(page, '/api/danh-muc/thu-phi?page=1&pageSize=20');
    expect(status).toBe(200);
    expect(json.total).toBe(23949);
    expect(((json.data as unknown[]) ?? []).length).toBe(20);
  });

  test('thu phí tìm "门诊" → total 72', async ({ page }) => {
    await page.goto(CHARGE_URL);
    const { status, json } = await bffGet(
      page,
      '/api/danh-muc/thu-phi?keyword=' + encodeURIComponent('门诊'),
    );
    expect(status).toBe(200);
    expect(json.total).toBe(72);
  });

  test('thu phí lọc nhóm 04: total 16560, toàn sfdlCode 04', async ({ page }) => {
    await page.goto(CHARGE_URL);
    const { status, json } = await bffGet(page, '/api/danh-muc/thu-phi?category=04&pageSize=20');
    expect(status).toBe(200);
    expect(json.total).toBe(16560);
    const rows = json.data as { sfdlCode: string }[];
    expect(rows.length).toBe(20);
    for (const r of rows) expect(r.sfdlCode).toBe('04');
  });

  test('thu phí lọc nhóm 104 → total 0 trung thực (không hạng mục nào mang sfdlCode 104)', async ({
    page,
  }) => {
    await page.goto(CHARGE_URL);
    const { status, json } = await bffGet(page, '/api/danh-muc/thu-phi?category=104&pageSize=20');
    expect(status).toBe(200);
    expect(json.total).toBe(0);
    expect(((json.data as unknown[]) ?? []).length).toBe(0);
  });

  test('chi tiết 20240613: 门诊手册, dj 1.0, 5 dòng trùng mã', async ({ page }) => {
    await page.goto(CHARGE_URL);
    const { status, json } = await bffGet(page, '/api/danh-muc/thu-phi/20240613');
    expect(status).toBe(200);
    const row = json.data as { sfxmmc: string; dj: number; sfdlCode: string };
    expect(row.sfxmmc).toBe('门诊手册');
    expect(row.dj).toBe(1.0);
    expect(row.sfdlCode).toBe('04');
    expect(json.duplicateCount).toBe(5);
  });

  test('vật tư: total 0, data [] (endpoint chạy đúng, demo 0 dòng)', async ({ page }) => {
    await page.goto(MATERIAL_URL);
    const { status, json } = await bffGet(page, '/api/danh-muc/vat-tu?page=1&pageSize=20');
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.total).toBe(0);
    expect(((json.data as unknown[]) ?? []).length).toBe(0);
  });
});

test.describe('dot-81 — UI trang thuốc', () => {
  test('trang 1 hiện 20 dòng / total 300; tìm Hong hoa → 1 dòng; chi tiết đúng ypCode/lsj', async ({
    page,
  }) => {
    await page.goto(MED_URL);
    await expect(page.getByRole('heading', { name: 'Danh mục thuốc' })).toBeVisible();
    await expect(page.getByTestId('medicine-search-loading')).toHaveCount(0);
    await expect(page.getByTestId('medicine-search-count')).toContainText('Tổng 300 thuốc');
    await expect(page.getByTestId('medicine-search-row')).toHaveCount(20);

    await page.getByTestId('medicine-search-keyword').fill('Hong hoa');
    await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
    await expect(page.getByTestId('medicine-search-count')).toContainText('Tổng 1 thuốc');
    await expect(page.getByTestId('medicine-search-row')).toHaveCount(1);
    await expect(page.getByTestId('medicine-search-row').first()).toContainText('01002022');

    await page.getByTestId('medicine-search-detail-link').first().click();
    await expect(page.getByRole('heading', { name: 'Chi tiết thuốc' })).toBeVisible();
    await expect(page.getByTestId('medicine-detail-loading')).toHaveCount(0);
    await expect(page.getByTestId('medicine-detail-name')).toContainText('Hong hoa');
    await expect(page.getByTestId('medicine-detail-ypcode')).toContainText('01002022');
    await expect(page.getByTestId('medicine-detail-lsj')).toContainText('0.684');
  });
});

test.describe('dot-81 — UI trang thu phí', () => {
  test('trang 1 total 23949; lọc nhóm 04; tìm 门诊 → 72', async ({ page }) => {
    await page.goto(CHARGE_URL);
    await expect(page.getByRole('heading', { name: 'Danh mục hạng mục thu phí' })).toBeVisible();
    await expect(page.getByTestId('charge-item-search-loading')).toHaveCount(0);
    await expect(page.getByTestId('charge-item-search-count')).toContainText('Tổng 23949 hạng mục');
    await expect(page.getByTestId('charge-item-search-row')).toHaveCount(20);

    await page.getByTestId('charge-item-search-category').selectOption('04');
    await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
    await expect(page.getByTestId('charge-item-search-count')).toContainText('Tổng 16560 hạng mục');

    await page.getByTestId('charge-item-search-category').selectOption('');
    await page.getByTestId('charge-item-search-keyword').fill('门诊');
    await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
    await expect(page.getByTestId('charge-item-search-count')).toContainText('Tổng 72 hạng mục');
    await expect(page.getByTestId('charge-item-search-row').first()).toContainText('20240613');
  });

  test('chi tiết 20240613 hiện tên + đơn giá + ghi chú trùng mã', async ({ page }) => {
    await page.goto('/du-lieu-co-ban/danh-muc-thu-phi/20240613');
    await expect(page.getByRole('heading', { name: 'Chi tiết hạng mục thu phí' })).toBeVisible();
    await expect(page.getByTestId('charge-item-detail-loading')).toHaveCount(0);
    await expect(page.getByTestId('charge-item-detail-name')).toContainText('门诊手册');
    await expect(page.getByTestId('charge-item-detail-dj')).toContainText('1');
    await expect(page.getByTestId('charge-item-detail-board')).toContainText('5 dòng dữ liệu');
  });
});

test.describe('dot-81 — UI trang vật tư', () => {
  test('vật tư hiện empty-state trung thực (sfdlCode=18, 0 dòng)', async ({ page }) => {
    await page.goto(MATERIAL_URL);
    await expect(page.getByRole('heading', { name: 'Danh mục vật tư' })).toBeVisible();
    await expect(page.getByTestId('material-search-loading')).toHaveCount(0);
    await expect(page.getByTestId('material-search-empty')).toBeVisible();
    await expect(page.getByTestId('material-search-empty')).toContainText(
      'Chưa có dữ liệu vật tư trên demo (sfdlCode=18, 0 dòng)',
    );
    await expect(page.getByTestId('material-search-row')).toHaveCount(0);
  });
});
