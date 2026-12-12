import { expect, test } from '@playwright/test';

/**
 * E2E dot-62 — danh mục thuốc / thu phí thật qua WebAPI.Manage 8016.
 * - KHÔNG test sai mật khẩu (ngân sách vòng: 0 lần sai).
 * - Login ĐÚNG chỉ 1 lần ở globalSetup (dot62.setup.ts) → storageState tái dùng;
 *   mọi test trong file này KHÔNG login lại.
 * - Nhóm 401 dùng context trống (không storageState), không cần login.
 * - Số liệu kỳ vọng lấy từ probe dot-62: thuốc total 300, nhóm 57,
 *   hạng mục total 23949, nhóm 04 total 16560, chi tiết 00001904-1 / 20240613.
 */

const BFF_ROUTES = [
  '/api/danh-muc/thuoc',
  '/api/danh-muc/thuoc/00001904-1',
  '/api/danh-muc/nhom-thu-phi-manage',
  '/api/danh-muc/hang-muc-thu-phi',
  '/api/danh-muc/hang-muc-thu-phi/20240613',
] as const;

test.describe('dot-62 — BFF chưa login trả 401', () => {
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

  test('trang /danh-muc-thuoc chưa login bị đưa về /login', async ({ page }) => {
    await page.goto('/danh-muc-thuoc');
    await expect(
      page.getByRole('heading', { name: /Viet HIS — Quản trị dữ liệu cơ sở \(Base Web\)/i }),
    ).toBeVisible();
  });

  test('trang /danh-muc-thu-phi chưa login bị đưa về /login', async ({ page }) => {
    await page.goto('/danh-muc-thu-phi');
    await expect(
      page.getByRole('heading', { name: /Viet HIS — Quản trị dữ liệu cơ sở \(Base Web\)/i }),
    ).toBeVisible();
  });
});

test.describe('dot-62 — BFF trả dữ liệu thật khi đã login', () => {
  test('/api/danh-muc/thuoc → 200, total 300, 15 dòng/trang, đầu 00001904-1', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/danh-muc/thuoc');
      return {
        status: r.status,
        json: (await r.json()) as {
          ok: boolean;
          total: number;
          data: { ypCode: string; ypmc: string }[];
        },
      };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.total).toBe(300);
    expect(json.data).toHaveLength(15);
    expect(json.data[0]?.ypCode).toBe('00001904-1');
    expect(json.data[0]?.ypmc).toBe('Aspirin Vien bao tan o ruot');
  });

  test('/api/danh-muc/thuoc?keyword=00001904-1 → total 1 (tìm theo mã)', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/danh-muc/thuoc?keyword=00001904-1');
      return { status: r.status, json: (await r.json()) as { ok: boolean; total: number } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.total).toBe(1);
  });

  test('/api/danh-muc/thuoc?keyword=ZZZKHONGCO → total 0, trống thật', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/danh-muc/thuoc?keyword=ZZZKHONGCO');
      return {
        status: r.status,
        json: (await r.json()) as { ok: boolean; total: number; data: unknown[] },
      };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.total).toBe(0);
    expect(json.data).toHaveLength(0);
  });

  test('/api/danh-muc/thuoc/00001904-1 → 200, Aspirin, lsj 6.968', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/danh-muc/thuoc/00001904-1');
      return {
        status: r.status,
        json: (await r.json()) as { ok: boolean; data: { ypCode: string; ypmc: string; lsj: number } },
      };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.data.ypCode).toBe('00001904-1');
    expect(json.data.ypmc).toBe('Aspirin Vien bao tan o ruot');
    expect(json.data.lsj).toBeCloseTo(6.968);
  });

  test('/api/danh-muc/thuoc/KHONGCO → 404 thật', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/danh-muc/thuoc/KHONGCO');
      return { status: r.status, json: (await r.json()) as { ok: boolean } };
    });
    expect(status).toBe(404);
    expect(json.ok).toBe(false);
  });

  test('/api/danh-muc/nhom-thu-phi-manage → 200, count 57, đầu dlCode 104', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/danh-muc/nhom-thu-phi-manage');
      return {
        status: r.status,
        json: (await r.json()) as { ok: boolean; count: number; data: { dlCode: string }[] },
      };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.count).toBe(57);
    expect(json.data[0]?.dlCode).toBe('104');
  });

  test('/api/danh-muc/hang-muc-thu-phi → 200, total 23949', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/danh-muc/hang-muc-thu-phi');
      return { status: r.status, json: (await r.json()) as { ok: boolean; total: number } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.total).toBe(23949);
  });

  test('/api/danh-muc/hang-muc-thu-phi?code=04 → total 16560', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/danh-muc/hang-muc-thu-phi?code=04');
      return { status: r.status, json: (await r.json()) as { ok: boolean; total: number } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.total).toBe(16560);
  });

  test('/api/danh-muc/hang-muc-thu-phi/20240613 → 200, 门诊手册, dj 1', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/danh-muc/hang-muc-thu-phi/20240613');
      return {
        status: r.status,
        json: (await r.json()) as { ok: boolean; data: { sfxmCode: string; sfxmmc: string; dj: number } },
      };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.data.sfxmCode).toBe('20240613');
    expect(json.data.sfxmmc).toBe('门诊手册');
    expect(json.data.dj).toBe(1);
  });

  test('/api/danh-muc/hang-muc-thu-phi/KHONGCO → 404 thật', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/danh-muc/hang-muc-thu-phi/KHONGCO');
      return { status: r.status, json: (await r.json()) as { ok: boolean } };
    });
    expect(status).toBe(404);
    expect(json.ok).toBe(false);
  });
});

test.describe('dot-62 — trang render dữ liệu thật', () => {
  test('/danh-muc-thuoc render bảng 300 thuốc + phân trang server', async ({ page }) => {
    await page.goto('/danh-muc-thuoc');
    await expect(page.getByRole('heading', { name: 'Danh mục thuốc' })).toBeVisible();
    await expect(page.getByTestId('server-paged-count')).toContainText('Tìm thấy 300 dòng');
    await expect(page.getByText('Aspirin Vien bao tan o ruot').first()).toBeVisible();
    await page.getByRole('button', { name: 'Trang sau' }).click();
    await expect(page.getByTestId('server-paged-count')).toContainText('trang 2 / 20');
  });

  test('/danh-muc-thuoc/00001904-1 render chi tiết 4 nhóm', async ({ page }) => {
    await page.goto('/danh-muc-thuoc/00001904-1');
    await expect(page.getByTestId('medicine-detail-title')).toContainText('Aspirin Vien bao tan o ruot');
    await expect(page.getByRole('heading', { name: 'Nhận dạng' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Trạng thái / giá' })).toBeVisible();
    await expect(page.getByText('XB01ACA056A012010501271').first()).toBeVisible();
  });

  test('/danh-muc-thu-phi render 57 nhóm + hạng mục nhóm 121 (56 hạng mục)', async ({ page }) => {
    await page.goto('/danh-muc-thu-phi');
    await expect(page.getByRole('heading', { name: 'Danh mục thu phí' })).toBeVisible();
    await expect(page.getByTestId('charge-category-count')).toContainText('Tìm thấy 57 nhóm');
    await expect(page.getByText('Phi xet nghiem').first()).toBeVisible();
    // Chỉ 7/57 dlCode có hạng mục thật trong demo (04, 08, 121, 00000047,
    // 00000078, 00000097, 00000060 — đã verify bằng SELECT trực tiếp).
    // Nhóm 104 (đầu bảng) có 0 hạng mục thật nên trang hiện empty đúng dữ liệu.
    // Test này tìm nhóm 121 rồi bấm "Xem hạng mục" → 56 hạng mục.
    await page.getByLabel(/Tìm theo tên \/ mã nhóm/).fill('121');
    await page.getByRole('button', { name: 'Tìm nhóm thu phí' }).click();
    await expect(page.getByTestId('charge-category-count')).toContainText('Tìm thấy 1 nhóm');
    await page.getByRole('button', { name: 'Xem hạng mục' }).first().click();
    await expect(page.getByTestId('charge-items')).toBeVisible();
    await expect(page.getByTestId('server-paged-count')).toContainText('Tìm thấy 56 dòng dữ liệu thật');
  });

  test('/danh-muc-thu-phi/20240613 render chi tiết hạng mục', async ({ page }) => {
    await page.goto('/danh-muc-thu-phi/20240613');
    await expect(page.getByTestId('charge-item-detail-title')).toContainText('门诊手册');
    await expect(page.getByRole('heading', { name: 'Giá / BHYT' })).toBeVisible();
    await expect(page.getByText('001101000010000-AAAA000020').first()).toBeVisible();
  });
});
