import { expect, test } from '@playwright/test';

/**
 * E2E dot-78 — sơ đồ giường /thanh-toan/giuong-benh (Base HOSP, staging 3527).
 * Session lấy từ global-setup (login đúng 1 lần, /tmp/dot78-storage.json).
 * API đã login phải gọi bằng fetch trong page.evaluate (Playwright 1.55
 * page.request/context.request KHÔNG tự gắn cookie browser context).
 *
 * KHÔNG có test sai mật khẩu trong suite này.
 */

test.describe('dot-78 — sơ đồ giường (đã login)', () => {
  test('BFF /api/danh-muc/khu-benh trả 200, đúng 3 khu khớp probe', async ({ page }) => {
    // Trang mới mở ở about:blank nên fetch tương đối không hợp lệ — phải
    // vào 1 trang cùng origin trước rồi mới fetch trong page.evaluate.
    await page.goto('/thanh-toan/giuong-benh');
    await expect(page.getByTestId('ward-bed-loading')).toBeHidden();
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/danh-muc/khu-benh');
      return { status: r.status, json: (await r.json()) as { ok: boolean; total: number; found: boolean; data: { bqCode: string; bqmc: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.found).toBe(true);
    expect(json.total).toBe(3);
    expect(json.data.map((d) => d.bqCode)).toEqual(['00000012', '00000014', '00000015']);
  });

  test('BFF /api/danh-muc/khu-theo-khoa trả 200, đúng 4 quan hệ khớp probe', async ({ page }) => {
    await page.goto('/thanh-toan/giuong-benh');
    await expect(page.getByTestId('ward-bed-loading')).toBeHidden();
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/danh-muc/khu-theo-khoa');
      return { status: r.status, json: (await r.json()) as { ok: boolean; total: number; found: boolean; data: { ks: string; bq: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.total).toBe(4);
    expect(json.data[0]).toMatchObject({ ks: 'KS09', bq: '00000012' });
  });

  test('BFF /api/noi-tru/benh-nhan trả 200, đúng 1 BN zyh 01000 giường 01', async ({ page }) => {
    await page.goto('/thanh-toan/giuong-benh');
    await expect(page.getByTestId('ward-bed-loading')).toBeHidden();
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/noi-tru/benh-nhan');
      return { status: r.status, json: (await r.json()) as { ok: boolean; total: number; found: boolean; data: { zyh: string; cw: string; bqmc: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.total).toBe(1);
    expect(json.data[0]).toMatchObject({ zyh: '01000', cw: '01', bqmc: 'Khu 1 Khoa Noi' });
  });

  test('trang load 3 widget khu, widget 00000012 đếm 1 giường đang có BN', async ({ page }) => {
    await page.goto('/thanh-toan/giuong-benh');
    await expect(page.getByRole('heading', { name: /Giường bệnh/ }).first()).toBeVisible();
    await expect(page.getByTestId('ward-bed-loading')).toBeHidden();
    await expect(page.getByTestId('area-widget-00000012')).toBeVisible();
    await expect(page.getByTestId('area-widget-00000012')).toContainText('Giường đang có BN: 1');
    await expect(page.getByTestId('area-widget-00000014')).toContainText('Giường đang có BN: 0');
    await expect(page.getByTestId('area-widget-00000015')).toContainText('Giường đang có BN: 0');
    await expect(page.getByTestId('area-widget-00000012')).toContainText('chưa có dữ liệu (không có endpoint đọc)');
  });

  test('chọn khu 00000012 → lưới hiện đúng 1 ô giường 01; chọn khu 00000014 → rỗng thật', async ({ page }) => {
    await page.goto('/thanh-toan/giuong-benh');
    await expect(page.getByTestId('ward-bed-loading')).toBeHidden();
    await page.getByTestId('area-select').selectOption('00000012');
    await expect(page.getByTestId('bed-cell-01')).toBeVisible();
    await expect(page.getByTestId('bed-cell-01')).toContainText('Đang có BN');
    await page.getByTestId('area-select').selectOption('00000014');
    await expect(page.getByTestId('bed-grid-empty')).toBeVisible();
    await expect(page.getByTestId('bed-grid-empty')).toContainText('không có giường nào đang có bệnh nhân');
  });

  test('bấm ô giường 01 → panel tóm tắt inline đúng BN zyh 01000', async ({ page }) => {
    await page.goto('/thanh-toan/giuong-benh');
    await expect(page.getByTestId('ward-bed-loading')).toBeHidden();
    await page.getByTestId('bed-cell-01').click();
    const panel = page.getByTestId('patient-summary');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('01000');
    await expect(panel).toContainText('2024-10-16 16:28:56');
    await expect(panel).toContainText('Khu 1 Khoa Noi');
  });

  test('tab Chờ xếp giường hiện empty thật (không endpoint yêu cầu giường)', async ({ page }) => {
    await page.goto('/thanh-toan/giuong-benh');
    await expect(page.getByTestId('ward-bed-loading')).toBeHidden();
    await page.getByTestId('tab-cho-xep').click();
    await expect(page.getByTestId('waiting-empty')).toBeVisible();
    await expect(page.getByTestId('waiting-empty')).toContainText('không có endpoint yêu cầu giường');
  });

  test('panel chặn ghi giường hiển thị (chờ quyết #1 + UpdateBedOccupy)', async ({ page }) => {
    await page.goto('/thanh-toan/giuong-benh');
    await expect(page.getByTestId('ward-bed-loading')).toBeHidden();
    const panel = page.getByTestId('blocked-write-panel');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('#1');
    await expect(panel).toContainText('UpdateBedOccupy');
  });

  test('bảng quan hệ khoa–khu hiện 4 dòng, dòng đầu KS09 → 00000012', async ({ page }) => {
    await page.goto('/thanh-toan/giuong-benh');
    await expect(page.getByTestId('ward-bed-loading')).toBeHidden();
    const table = page.getByTestId('relations-table');
    await expect(table).toBeVisible();
    await expect(table.locator('tbody tr')).toHaveCount(4);
    await expect(table.locator('tbody tr').first()).toContainText('KS09');
  });
});

test.describe('dot-78 — BFF không session trả 401', () => {
  test('3 BFF route không cookie trả 401', async ({ browser }) => {
    // Ghi đè storageState: context mới không kế thừa session của config
    // (bài học dot-77: newContext() vẫn kế thừa storageState của config).
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    for (const url of ['/api/danh-muc/khu-benh', '/api/danh-muc/khu-theo-khoa', '/api/noi-tru/benh-nhan']) {
      const r = await page.request.get(url);
      expect(r.status()).toBe(401);
    }
    await context.close();
  });

  test('chưa đăng nhập vào /thanh-toan/giuong-benh bị đưa về trang đăng nhập', async ({ browser }) => {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    await page.goto('/thanh-toan/giuong-benh');
    // Middleware REWRITE sang /login (không redirect) nên URL vẫn giữ nguyên —
    // khẳng định bằng form đăng nhập hiển thị, không khẳng định URL.
    await expect(page.getByRole('button', { name: 'Đăng nhập', exact: true })).toBeVisible();
    await expect(page.getByLabel('Tên đăng nhập')).toBeVisible();
    await context.close();
  });
});
