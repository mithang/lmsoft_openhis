import { expect, test } from '@playwright/test';

/**
 * E2E dot-60 — 5 mục đọc MRQC Central qua WebAPI.Manage 8016.
 * - KHÔNG test sai mật khẩu (ngân sách vòng: 0 lần sai).
 * - Login ĐÚNG chỉ 1 lần ở globalSetup (dot60.setup.ts) → storageState tái dùng;
 *   mọi test trong file này KHÔNG login lại.
 * - Nhóm 401 dùng context trống (không storageState), không cần login.
 */

const BFF_ROUTES = [
  '/api/qc/benh-nhan-trung-tam',
  '/api/qc/chan-doan?zyh=01000',
  '/api/qc/cay-benh-an?zyh=01000',
  '/api/qc/y-lenh?zyh=01000&yzlx=cq',
  '/api/qc/cay-loai-mau-benh-an',
] as const;

test.describe('dot-60 — BFF chưa login trả 401', () => {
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

  test('trang /benh-nhan-trung-tam chưa login bị đưa về /login', async ({ page }) => {
    await page.goto('/benh-nhan-trung-tam');
    await expect(page.getByRole('heading', { name: /MRQC — Kiểm soát chất lượng/i })).toBeVisible();
  });
});

test.describe('dot-60 — 5 BFF route trả dữ liệu thật khi đã login', () => {
  test('/api/qc/benh-nhan-trung-tam → 200, 1 BN 01000 Khoa Noi', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/benh-nhan-trung-tam');
      return { status: r.status, json: (await r.json()) as { ok: boolean; count: number; data: { Zyh: string; DeptName: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.count).toBe(1);
    expect(json.data[0]?.Zyh).toBe('01000');
    expect(json.data[0]?.DeptName).toBe('Khoa Noi');
  });

  test('/api/qc/chan-doan → 200, 1 chẩn đoán Cho xac dinh', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/chan-doan?zyh=01000');
      return { status: r.status, json: (await r.json()) as { ok: boolean; count: number; data: { Zdmc: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.count).toBe(1);
    expect(json.data[0]?.Zdmc).toBe('Cho xac dinh');
  });

  test('/api/qc/cay-benh-an → 200, 7 node (6 gốc + 1 văn bản)', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/cay-benh-an?zyh=01000');
      return { status: r.status, json: (await r.json()) as { ok: boolean; count: number; data: { Blmc: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.count).toBe(7);
    expect(json.data.map((d) => d.Blmc)).toContain('181437入院记录');
  });

  test('/api/qc/y-lenh → 200, 4 y lệnh dài hạn', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/y-lenh?zyh=01000&yzlx=cq');
      return { status: r.status, json: (await r.json()) as { ok: boolean; count: number; data: { Yzmc: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.count).toBe(4);
    expect(json.data.map((d) => d.Yzmc)).toContain('藿香正气软胶囊');
  });

  test('/api/qc/cay-loai-mau-benh-an → 200, 6 loại mẫu', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/cay-loai-mau-benh-an');
      return { status: r.status, json: (await r.json()) as { ok: boolean; count: number; data: { bllxmc: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.count).toBe(6);
    expect(json.data.map((d) => d.bllxmc)).toContain('Y lenh don');
  });
});

test.describe('dot-60 — 5 trang hiển thị dữ liệu thật + phân trang', () => {
  const pages: { href: string; heading: RegExp; sample: string }[] = [
    { href: '/benh-nhan-trung-tam', heading: /Danh sách bệnh nhân trung tâm/, sample: 'Khoa Noi' },
    { href: '/chan-doan', heading: /Chẩn đoán bệnh nhân trung tâm/, sample: 'Cho xac dinh' },
    { href: '/cay-benh-an', heading: /Cây bệnh án bệnh nhân trung tâm/, sample: '181437入院记录' },
    { href: '/y-lenh', heading: /Y lệnh bệnh nhân trung tâm/, sample: '藿香正气软胶囊' },
    { href: '/cay-loai-mau-benh-an', heading: /Cây loại mẫu bệnh án/, sample: 'Y lenh don' },
  ];

  for (const p of pages) {
    test(`${p.href} hiển thị dữ liệu thật`, async ({ page }) => {
      await page.goto(p.href);
      await expect(page.getByRole('heading', { name: p.heading }).first()).toBeVisible();
      await expect(page.getByTestId('manage-browse-result')).toContainText(p.sample);
      await expect(page.getByTestId('manage-browse-count')).toContainText('dòng dữ liệu thật');
    });
  }

  test('/cay-benh-an phân trang hoạt động (7 dòng, 5/trang)', async ({ page }) => {
    await page.goto('/cay-benh-an');
    await expect(page.getByTestId('manage-browse-result')).toContainText('181437入院记录');
    await expect(page.getByTestId('manage-pagination')).toContainText('Trang 1 / 2');
    await page.getByRole('button', { name: 'Trang sau' }).click();
    await expect(page.getByTestId('manage-pagination')).toContainText('Trang 2 / 2');
  });

  test('/y-lenh chi tiết dòng hiển thị đúng dữ liệu gốc (mojibake + tiếng Trung)', async ({ page }) => {
    await page.goto('/y-lenh');
    await expect(page.getByTestId('manage-browse-result')).toContainText('Dài h?n');
    await page.getByRole('button', { name: 'Xem', exact: true }).first().click();
    await expect(page.getByTestId('manage-detail')).toContainText('藿香正气软胶囊');
  });

  test('/benh-nhan-trung-tam tìm theo mã BN không có → trạng thái trống thật', async ({ page }) => {
    await page.goto('/benh-nhan-trung-tam');
    await expect(page.getByTestId('manage-browse-result')).toContainText('01000');
    await page.getByLabel('Từ khóa tìm kiếm (srz)').fill('99999-khong-co');
    await page.getByRole('button', { name: 'Tìm bệnh nhân' }).click();
    await expect(page.getByTestId('manage-browse-result')).toContainText('Không tìm thấy dòng dữ liệu nào');
  });
});
