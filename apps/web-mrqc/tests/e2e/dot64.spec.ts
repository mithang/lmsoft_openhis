import { expect, test } from '@playwright/test';

/**
 * E2E dot-64 — 2 mục đọc MRQC Central còn lại qua WebAPI.Manage 8016 (#86a):
 * loại bệnh án + mẫu bệnh án.
 * - KHÔNG test sai mật khẩu (ngân sách vòng: 0 lần sai).
 * - Login ĐÚNG chỉ 1 lần ở globalSetup (dot64.setup.ts) → storageState tái dùng;
 *   mọi test trong file này KHÔNG login lại.
 * - Nhóm 401 dùng context trống (không storageState), không cần login.
 */

const BFF_ROUTES = ['/api/qc/loai-benh-an', '/api/qc/mau-benh-an'] as const;

test.describe('dot-64 — BFF chưa login trả 401', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const route of BFF_ROUTES) {
    test(`${route} → 401`, async ({ page }) => {
      // Vào /login trước để page có origin thật (fetch tương đối cần origin).
      await page.goto('/login');
      const { status, json } = await page.evaluate(async (r) => {
        const res = await fetch(r);
        return { status: res.status, json: (await res.json()) as { ok: boolean } };
      }, route);
      expect(status).toBe(401);
      expect(json.ok).toBe(false);
    });
  }

  test('trang /loai-benh-an chưa login bị đưa về /login', async ({ page }) => {
    await page.goto('/loai-benh-an');
    await expect(page.getByRole('heading', { name: /MRQC — Kiểm soát chất lượng/i })).toBeVisible();
  });
});

test.describe('dot-64 — 2 BFF route trả dữ liệu thật khi đã login', () => {
  test('/api/qc/loai-benh-an → 200, 6 loại (cùng 6 loại cây dot-60)', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/loai-benh-an');
      return { status: r.status, json: (await r.json()) as { ok: boolean; count: number; data: { Bllxmc: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.count).toBe(6);
    expect(json.data.map((d) => d.Bllxmc)).toContain('Y lenh don');
  });

  test('/api/qc/mau-benh-an → 200, 14 mẫu', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/mau-benh-an');
      return { status: r.status, json: (await r.json()) as { ok: boolean; count: number; data: { Mbmc: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.count).toBe(14);
    expect(json.data.map((d) => d.Mbmc)).toContain('Nhap vien Ghi chep');
  });
});

test.describe('dot-64 — 2 trang hiển thị dữ liệu thật + phân trang', () => {
  const pages: { href: string; heading: RegExp; sample: string }[] = [
    { href: '/loai-benh-an', heading: /Loại bệnh án/, sample: 'Y lenh don' },
    { href: '/mau-benh-an', heading: /Mẫu bệnh án/, sample: 'Nhap vien Ghi chep' },
  ];

  for (const p of pages) {
    test(`${p.href} hiển thị dữ liệu thật`, async ({ page }) => {
      await page.goto(p.href);
      await expect(page.getByRole('heading', { name: p.heading }).first()).toBeVisible();
      await expect(page.getByTestId('manage-browse-result')).toContainText(p.sample);
      await expect(page.getByTestId('manage-browse-count')).toContainText('dòng dữ liệu thật');
    });
  }

  test('/mau-benh-an phân trang hoạt động (14 dòng, 5/trang)', async ({ page }) => {
    await page.goto('/mau-benh-an');
    await expect(page.getByTestId('manage-browse-result')).toContainText('Nhap vien Ghi chep');
    await expect(page.getByTestId('manage-pagination')).toContainText('Trang 1 / 3');
    await page.getByRole('button', { name: 'Trang sau' }).click();
    await expect(page.getByTestId('manage-pagination')).toContainText('Trang 2 / 3');
  });

  test('/mau-benh-an chi tiết dòng hiển thị đúng dữ liệu gốc (Mblj tiếng Trung)', async ({ page }) => {
    await page.goto('/mau-benh-an');
    await expect(page.getByTestId('manage-browse-result')).toContainText('Nhap vien Ghi chep');
    await page.getByRole('button', { name: 'Xem', exact: true }).first().click();
    await expect(page.getByTestId('manage-detail')).toContainText('住院文书');
  });

  test('/loai-benh-an chi tiết dòng hiển thị ParentId trống (cả 6 loại đều gốc)', async ({ page }) => {
    await page.goto('/loai-benh-an');
    await expect(page.getByTestId('manage-browse-result')).toContainText('Y lenh don');
    await page.getByRole('button', { name: 'Xem', exact: true }).first().click();
    await expect(page.getByTestId('manage-detail')).toContainText('Gốc');
  });
});
