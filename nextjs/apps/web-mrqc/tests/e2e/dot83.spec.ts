import { expect, test } from '@playwright/test';

/**
 * E2E dot-83 — #86(a): loại/mẫu/cây bệnh án MRQC Central qua WebAPI.Manage 8016.
 * - KHÔNG test sai mật khẩu (ngân sách vòng: 0 lần sai).
 * - Login ĐÚNG chỉ 1 lần ở globalSetup (dot83.setup.ts) → storageState tái dùng;
 *   mọi test trong file này KHÔNG login lại.
 * - Nhóm 401 dùng context trống (không storageState), không cần login.
 * - Số liệu kỳ vọng = probe dot-83: 6 loại, 14 mẫu; ghép cây theo Bllx
 *   (1:4, 3:4, 2:2, yzd:2, 5:1, 4:1).
 */

test.describe('dot-83 — BFF chưa login trả 401', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('/api/qc/cay-loai-mau → 401', async ({ page }) => {
    await page.goto('/login');
    const { status, json } = await page.evaluate(async () => {
      const res = await fetch('/api/qc/cay-loai-mau');
      return { status: res.status, json: (await res.json()) as { ok: boolean } };
    });
    expect(status).toBe(401);
    expect(json.ok).toBe(false);
  });

  test('trang /cay-loai-mau-benh-an chưa login bị đưa về /login', async ({ page }) => {
    await page.goto('/cay-loai-mau-benh-an');
    await expect(page.getByRole('heading', { name: /MRQC — Kiểm soát chất lượng/i })).toBeVisible();
  });
});

test.describe('dot-83 — 3 BFF route trả dữ liệu thật khi đã login', () => {
  test('/api/qc/loai-benh-an → 200, 6 loại', async ({ page }) => {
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

  test('/api/qc/cay-loai-mau → 200, 6 loại + 14 mẫu', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/cay-loai-mau');
      return {
        status: r.status,
        json: (await r.json()) as {
          ok: boolean;
          counts: { types: number; templates: number };
          data: { types: { Bllx: string }[]; templates: { Bllx: string }[] };
        },
      };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.counts).toEqual({ types: 6, templates: 14 });
    expect(json.data.templates.filter((t) => t.Bllx === '1')).toHaveLength(4);
    expect(json.data.templates.filter((t) => t.Bllx === '3')).toHaveLength(4);
  });
});

test.describe('dot-83 — tìm kiếm / lọc client-side', () => {
  test('/loai-benh-an tìm "Y lenh" → 1 dòng', async ({ page }) => {
    await page.goto('/loai-benh-an');
    await expect(page.getByTestId('manage-browse-result')).toContainText('Y lenh don');
    await page.getByLabel('Tìm kiếm loại bệnh án (tên hoặc mã)').fill('Y lenh');
    await expect(page.getByTestId('manage-browse-count')).toContainText('Tìm thấy 1 dòng dữ liệu thật.');
    await expect(page.getByTestId('manage-browse-result')).not.toContainText('Van ban cham soc');
  });

  test('/mau-benh-an lọc Bllx=1 → 4 mẫu; tìm "00338" → 1 mẫu', async ({ page }) => {
    await page.goto('/mau-benh-an');
    await expect(page.getByTestId('manage-browse-result')).toContainText('Nhap vien Ghi chep');
    await page.getByLabel('Lọc theo loại bệnh án').selectOption('1');
    await expect(page.getByTestId('manage-browse-count')).toContainText('Tìm thấy 4 dòng dữ liệu thật.');
    await expect(page.getByTestId('manage-browse-result')).toContainText('Ra vien Ghi chep');
    await expect(page.getByTestId('manage-browse-result')).not.toContainText('Ghi chep benh trinh hang ngay');
    await page.getByLabel('Lọc theo loại bệnh án').selectOption('');
    await page.getByLabel('Tìm kiếm mẫu bệnh án (tên hoặc mã mẫu)').fill('00338');
    await expect(page.getByTestId('manage-browse-count')).toContainText('Tìm thấy 1 dòng dữ liệu thật.');
    await expect(page.getByTestId('manage-browse-result')).toContainText('Nhap vien Ghi chep');
  });

  test('/mau-benh-an tìm không khớp → trạng thái trống thật', async ({ page }) => {
    await page.goto('/mau-benh-an');
    await expect(page.getByTestId('manage-browse-result')).toContainText('Nhap vien Ghi chep');
    await page.getByLabel('Tìm kiếm mẫu bệnh án (tên hoặc mã mẫu)').fill('zzz-khong-co');
    await expect(page.getByTestId('manage-browse-count')).toContainText(
      'Không có dòng nào khớp bộ lọc trong danh sách đã tải.',
    );
  });
});

test.describe('dot-83 — cây loại → mẫu con', () => {
  test('/cay-loai-mau-benh-an hiện 6 loại + 14 mẫu, mở loại 1 thấy 4 mẫu con', async ({ page }) => {
    await page.goto('/cay-loai-mau-benh-an');
    await expect(page.getByRole('heading', { name: /Cây loại mẫu bệnh án/ }).first()).toBeVisible();
    await expect(page.getByTestId('bllx-tree-count')).toContainText('6 loại bệnh án, 14 mẫu bệnh án thật.');
    await expect(page.getByTestId('bllx-tree-node')).toHaveCount(6);
    await page.getByRole('button', { name: 'Mở rộng loại Vao/ra vien Ghi chep' }).click();
    await expect(page.getByRole('button', { name: /Nhap vien Ghi chep/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Ra vien Ghi chep/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Ghi chep nhap vien - Mau trong/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Ghi chep ra vien - Mau trong/ })).toBeVisible();
  });

  test('/cay-loai-mau-benh-an tìm "00338" → 1 mẫu; bấm mẫu hiện chi tiết Mblj gốc', async ({ page }) => {
    await page.goto('/cay-loai-mau-benh-an');
    await expect(page.getByTestId('bllx-tree-node')).toHaveCount(6);
    await page.getByLabel('Tìm mẫu bệnh án (tên hoặc mã mẫu)').fill('00338');
    await expect(page.getByTestId('bllx-tree-count')).toContainText('Khớp tìm kiếm: 1 mẫu trong 1 loại.');
    await expect(page.getByTestId('bllx-tree-node')).toHaveCount(1);
    await page.getByRole('button', { name: /Nhap vien Ghi chep/ }).click();
    await expect(page.getByTestId('bllx-tree-detail')).toContainText('00338');
    await expect(page.getByTestId('bllx-tree-detail')).toContainText('住院文书');
  });
});
