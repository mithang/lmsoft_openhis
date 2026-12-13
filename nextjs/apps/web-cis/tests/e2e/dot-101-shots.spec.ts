import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * Ảnh §10.5 dot-101 — trang /danh-sach-noi-tru/y-lenh (trang duy nhất vòng
 * này code), 2 viewport × 2 trạng thái (cq 4 dòng thật / ls rỗng thật).
 * Tái dùng storageState /tmp/dot101-storage.json (KHÔNG login thêm).
 * Đo tràn ngang + đếm console error / pageerror, ghi manifest.json.
 * Chạy riêng bằng config /tmp/dot101-shots.config.ts (KHÔNG nằm trong
 * suite E2E mặc định — tránh chạy lại lúc `pnpm test:e2e`).
 */
const STORAGE_PATH = '/tmp/dot101-storage.json';
const OUT = path.resolve('shots/dot-101');
fs.mkdirSync(OUT, { recursive: true });

const manifest: Record<string, unknown>[] = [];

test.use({ storageState: STORAGE_PATH });

test.describe('dot-101 shots §10.5', () => {
  for (const [name, width, height] of [
    ['desktop', 1440, 900],
    ['mobile', 390, 844],
  ] as const) {
    test(`y-lenh ${name} ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const errors: string[] = [];
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto('/danh-sach-noi-tru/y-lenh');
      await expect(page.getByRole('heading', { name: 'Y lệnh nội trú' })).toBeVisible();
      await page.getByTestId('doctor-advice-zyh').fill('01000');
      await page.getByRole('button', { name: 'Tra cứu', exact: true }).click();
      await expect(page.getByTestId('doctor-advice-row')).toHaveCount(4);
      const overflowCq = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      const f1 = `y-lenh-${name}-cq-4-dong.png`;
      await page.screenshot({ path: path.join(OUT, f1), fullPage: true });
      manifest.push({
        file: f1,
        viewport: `${width}x${height}`,
        state: 'cq-4-dong-that',
        overflowPx: overflowCq,
        consoleErrors: errors.length,
      });

      await page.getByTestId('doctor-advice-tab-ls').click();
      await expect(page.getByTestId('doctor-advice-empty')).toBeVisible();
      const overflowLs = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      const f2 = `y-lenh-${name}-ls-rong.png`;
      await page.screenshot({ path: path.join(OUT, f2), fullPage: true });
      manifest.push({
        file: f2,
        viewport: `${width}x${height}`,
        state: 'ls-rong-that',
        overflowPx: overflowLs,
        consoleErrors: errors.length,
      });
      expect(overflowCq, 'tràn ngang tab cq phải 0px').toBe(0);
      expect(overflowLs, 'tràn ngang tab ls phải 0px').toBe(0);
      expect(errors, `console/pageerror phải 0 (có: ${errors.slice(0, 3).join(' | ')})`).toEqual([]);
    });
  }

  test.afterAll(() => {
    fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
  });
});
