import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * E2E trợ năng #24 (Sett dot-18 — WCAG 2.1 AA, kiểm thử bằng Axe):
 * - Thanh công tắc trợ năng có mặt trên /login và mọi trang đã login; bật/tắt
 *   từng chế độ, lựa chọn persist qua reload (localStorage `sett-a11y-*`).
 * - Axe trên 3 trang chính (/, /hang-doi-kham, /tra-cuu-benh-nhan) ở 3 trạng
 *   thái (mặc định / cỡ chữ 150% / tương phản cao): 0 violation critical/serious.
 * - A11y cơ bản: skip link, bảng có accessible name, input có label,
 *   loading/empty có role=status, lỗi có role=alert.
 *
 * KHÔNG test sai mật khẩu (đã đủ 2 lần sai tích lũy ở P1 — lần thứ 3 khóa
 * tài khoản demo 000000). Login đúng 1 lần mỗi test qua BFF, mật khẩu từ env
 * SETT_E2E_PASSWORD (đọc lúc chạy, không ghi vào file/test).
 */

const DEMO_USER = '000000';
const A11Y_KEY = 'sett-a11y-settings';

async function login(page: import('@playwright/test').Page) {
  const password = process.env.SETT_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
}

async function axeCriticalSerious(page: import('@playwright/test').Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
}

async function setA11y(page: import('@playwright/test').Page, settings: Record<string, unknown>) {
  await page.evaluate(
    ({ key, value }: { key: string; value: Record<string, unknown> }) =>
      window.localStorage.setItem(key, JSON.stringify(value)),
    { key: A11Y_KEY, value: settings },
  );
  await page.reload();
  await page.waitForLoadState('networkidle');
}

test.describe('Sett — trợ năng #24: thanh công tắc + persist', () => {
  test('toolbar có mặt trên /login và áp được cỡ chữ 150% (persist qua reload)', async ({ page }) => {
    await page.goto('/login');
    const toolbar = page.getByTestId('a11y-toolbar');
    await expect(toolbar).toBeVisible();
    await expect(toolbar.getByRole('button', { name: /Cỡ chữ 150%/ })).toBeVisible();
    await toolbar.getByRole('button', { name: /Cỡ chữ 150%/ }).click();
    await expect(page.locator('html')).toHaveClass(/a11y-font-150/);
    await expect
      .poll(async () => page.evaluate((k) => window.localStorage.getItem(k), A11Y_KEY))
      .toContain('"fontSize":150');
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/a11y-font-150/);
    await expect(toolbar.getByRole('button', { name: /Cỡ chữ 150%/ })).toHaveAttribute('aria-pressed', 'true');
    // Đặt lại mặc định để không ảnh hưởng test khác.
    await toolbar.getByRole('button', { name: 'Đặt lại mặc định' }).click();
    await expect(page.locator('html')).not.toHaveClass(/a11y-font-150/);
  });

  test('toolbar trên trang đã login: bật/tắt tương phản cao + chế độ tối, persist qua reload', async ({
    page,
  }) => {
    await login(page);
    const toolbar = page.getByTestId('a11y-toolbar');
    await expect(toolbar).toBeVisible();
    await toolbar.getByRole('button', { name: 'Tương phản cao', exact: true }).click();
    await expect(page.locator('html')).toHaveClass(/a11y-high-contrast/);
    await toolbar.getByRole('button', { name: 'Chế độ tối', exact: true }).click();
    await expect(page.locator('html')).toHaveClass(/a11y-dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/a11y-high-contrast/);
    await expect(page.locator('html')).toHaveClass(/a11y-dark/);
    await expect(toolbar.getByRole('button', { name: 'Tương phản cao', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await toolbar.getByRole('button', { name: 'Đặt lại mặc định' }).click();
    await expect(page.locator('html')).not.toHaveClass(/a11y-high-contrast/);
    await expect(page.locator('html')).not.toHaveClass(/a11y-dark/);
  });

  test('skip link + bảng có tên + input có label trên trang chính', async ({ page }) => {
    await login(page);
    await expect(page.getByRole('link', { name: /Bỏ qua điều hướng/ })).toBeAttached();
    await expect(page.getByRole('table', { name: 'Danh sách đăng ký chờ khám' })).toBeVisible();
    await page.goto('/tra-cuu-benh-nhan');
    await expect(page.getByLabel('Mã tra cứu (kh / mzh / zyh)')).toBeVisible();
    await page.goto('/hang-doi-kham');
    await expect(page.getByLabel(/Tìm nhanh theo tên/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Gọi số' }).first()).toBeVisible();
  });

  test('mục hướng dẫn trợ năng có trên /huong-dan', async ({ page }) => {
    await login(page);
    await page.goto('/huong-dan');
    await expect(page.getByRole('heading', { name: /Trợ năng/ })).toBeVisible();
    await expect(page.getByText(/Chỉ trợ năng ở tầng giao diện portal Next.js mới/)).toBeVisible();
    await expect(page.getByText(/screen reader thật/)).toBeVisible();
    await expect(page.getByText(/Giọng đọc tiếng Việt.*#23/)).toBeVisible();
  });
});

test.describe('Sett — trợ năng #24: Axe 0 critical/serious', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  const pages = ['/', '/hang-doi-kham', '/tra-cuu-benh-nhan'] as const;
  const states: { name: string; settings: Record<string, unknown> }[] = [
    { name: 'mặc định', settings: { fontSize: 100, contrast: 'normal', theme: 'light' } },
    { name: 'cỡ chữ 150%', settings: { fontSize: 150, contrast: 'normal', theme: 'light' } },
    { name: 'tương phản cao', settings: { fontSize: 100, contrast: 'high', theme: 'light' } },
  ];

  for (const href of pages) {
    for (const state of states) {
      test(`axe ${href} — ${state.name}: 0 critical/serious`, async ({ page }) => {
        await page.goto(href);
        await setA11y(page, state.settings);
        const bad = await axeCriticalSerious(page);
        expect(
          bad.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node`),
          `axe violations ${href} [${state.name}]`,
        ).toEqual([]);
      });
    }
  }
});
