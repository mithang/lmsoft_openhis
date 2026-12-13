import { expect, test } from '@playwright/test';

/**
 * E2E dot-86 — #90 Nhóm DRG qua WebAPI.Manage 8016.
 * - KHÔNG test sai mật khẩu (ngân sách vòng: 0 lần sai).
 * - Login ĐÚNG chỉ 1 lần ở globalSetup (dot86.setup.ts) → storageState tái dùng;
 *   mọi test trong file này KHÔNG login lại.
 * - Nhóm 401 dùng context trống (không storageState), không cần login.
 * - Số liệu kỳ vọng = probe dot-86 đã PASS: 01000 → 0000 (无法入组),
 *   batch 2 dòng (01000 → 0000, 22058878 → HC15).
 */

test.describe('dot-86 — BFF chưa login trả 401', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('/api/qc/nhom-drg?zyh=01000 → 401', async ({ page }) => {
    await page.goto('/login');
    const { status, json } = await page.evaluate(async () => {
      const res = await fetch('/api/qc/nhom-drg?zyh=01000');
      return { status: res.status, json: (await res.json()) as { ok: boolean } };
    });
    expect(status).toBe(401);
    expect(json.ok).toBe(false);
  });

  test('/api/qc/nhom-drg?batch=1 → 401', async ({ page }) => {
    await page.goto('/login');
    const { status } = await page.evaluate(async () => {
      const res = await fetch('/api/qc/nhom-drg?batch=1');
      return { status: res.status };
    });
    expect(status).toBe(401);
  });

  test('trang /nhom-drg chưa login bị đưa về /login', async ({ page }) => {
    await page.goto('/nhom-drg');
    await expect(page.getByRole('heading', { name: /MRQC — Kiểm soát chất lượng/i })).toBeVisible();
  });
});

test.describe('dot-86 — BFF trả dữ liệu thật khi đã login', () => {
  test('/api/qc/nhom-drg?zyh=01000 → 200, drg 0000 (khớp probe)', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/nhom-drg?zyh=01000');
      return {
        status: r.status,
        json: (await r.json()) as {
          ok: boolean;
          zyh: string;
          input: { gender: string; age: number; dept: string; inHospitalTime: number; zdList: string[] };
          result: { mdc: string; adrg: string; drg: string; status: string; messages: string[] };
        },
      };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.zyh).toBe('01000');
    expect(json.input.gender).toBe('1');
    expect(json.input.dept).toBe('KS01');
    expect(json.input.zdList).toEqual(['0.001']);
    expect(json.result.mdc).toBe('0000');
    expect(json.result.adrg).toBe('00');
    expect(json.result.drg).toBe('0000');
    expect(json.result.status).toBe('无法入组');
    expect(json.result.messages).toHaveLength(2);
  });

  test('/api/qc/nhom-drg?zyh=99999 → 404 trung thực', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/nhom-drg?zyh=99999');
      return { status: r.status, json: (await r.json()) as { ok: boolean; error: string } };
    });
    expect(status).toBe(404);
    expect(json.ok).toBe(false);
    expect(json.error).toContain('99999');
  });

  test('/api/qc/nhom-drg?zyh=01 00 → 400 (sai định dạng)', async ({ page }) => {
    await page.goto('/');
    const { status } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/nhom-drg?zyh=01%2000');
      return { status: r.status };
    });
    expect(status).toBe(400);
  });

  test('/api/qc/nhom-drg?batch=1 → 200, 2 dòng (01000 → 0000, 22058878 → HC15)', async ({ page }) => {
    await page.goto('/');
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/qc/nhom-drg?batch=1');
      return {
        status: r.status,
        json: (await r.json()) as {
          ok: boolean;
          results: { Index: string; drg: string; mdc: string; isVendorExample: boolean }[];
        },
      };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.results).toHaveLength(2);
    expect(json.results[0]?.Index).toBe('01000');
    expect(json.results[0]?.drg).toBe('0000');
    expect(json.results[0]?.isVendorExample).toBe(false);
    expect(json.results[1]?.Index).toBe('22058878');
    expect(json.results[1]?.drg).toBe('HC15');
    expect(json.results[1]?.mdc).toBe('MDCH');
    expect(json.results[1]?.isVendorExample).toBe(true);
  });
});

test.describe('dot-86 — trang /nhom-drg hiển thị dữ liệu thật', () => {
  test('tra cứu 01000 → hiện 0000 + thông điệp engine + bảng đầu vào', async ({ page }) => {
    await page.goto('/nhom-drg');
    await expect(page.getByRole('heading', { name: 'Nhóm DRG', exact: true })).toBeVisible();
    await expect(page.getByTestId('drg-empty')).toContainText('Chưa tra cứu');
    await page.getByRole('button', { name: 'Nhóm DRG', exact: true }).click();
    await expect(page.getByTestId('drg-result')).toBeVisible();
    await expect(page.getByTestId('drg-drg')).toContainText('0000');
    await expect(page.getByTestId('drg-mdc')).toContainText('0000');
    await expect(page.getByTestId('drg-messages')).toContainText('0.001 未知名称');
    await expect(page.getByTestId('drg-input')).toContainText('KS01');
    await expect(page.getByTestId('drg-input')).toContainText('0.001');
  });

  test('tra cứu zyh không tồn tại → empty/404 trung thực', async ({ page }) => {
    await page.goto('/nhom-drg');
    await page.getByLabel('Số hồ sơ (zyh)').fill('99999');
    await page.getByRole('button', { name: 'Nhóm DRG', exact: true }).click();
    await expect(page.getByTestId('drg-error')).toContainText('Không tìm thấy hồ sơ');
  });

  test('batch → bảng 2 dòng, ghi rõ dòng vendor', async ({ page }) => {
    await page.goto('/nhom-drg');
    await page.getByRole('button', { name: 'Chạy nhóm hàng loạt (2 hồ sơ mẫu kiểm chứng)' }).click();
    const table = page.getByTestId('drg-batch-result');
    await expect(table).toBeVisible();
    await expect(table).toContainText('01000');
    await expect(table).toContainText('0000');
    await expect(table).toContainText('22058878');
    await expect(table).toContainText('HC15');
    await expect(table).toContainText('Ví dụ mẫu của vendor (không phải hồ sơ thật)');
    await expect(table).toContainText('Hồ sơ demo thật');
  });
});
