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
 * LOGIN — ĐÚNG 1 LẦN CHO CẢ FILE (quy tắc cứng sau 3 lần khóa tài khoản):
 * - File-level beforeAll login 1 lần qua form UI, lưu storageState vào
 *   test-results/dot18-auth.json (gitignore); các describe đã login dùng
 *   test.use({ storageState }) — KHÔNG gọi login() trong từng test.
 * - Mật khẩu từ env SETT_E2E_PASSWORD (đọc lúc chạy, không ghi vào file/test).
 *   Nguồn mật khẩu DUY NHẤT là read-only Sys_UserLogOn.UserPwdPlaintext —
 *   KHÔNG lấy từ README (dòng 46 chỉ là placeholder, đã khóa tài khoản 3 lần).
 * - KHÔNG test sai mật khẩu. Gặp 1 lần login thất bại thì dừng, không retry.
 */

const DEMO_USER = '000000';
const A11Y_KEY = 'sett-a11y-settings';
const AUTH_FILE = 'test-results/dot18-auth.json';

test.beforeAll(async ({ browser }) => {
  const password = process.env.SETT_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
  // test.use({ storageState }) ở cấp describe cũng áp lên beforeAll (bài học
  // dot-12): tạo context riêng với storageState: undefined.
  const context = await browser.newContext({ storageState: undefined });
  const page = await context.newPage();
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
  await context.storageState({ path: AUTH_FILE });
  await context.close();
});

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

test.describe('Sett — trợ năng #24: thanh công tắc trên /login (không cần login)', () => {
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
});

test.describe('Sett — trợ năng #24: thanh công tắc trên trang đã login', () => {
  test.use({ storageState: AUTH_FILE });

  test('toolbar trên trang đã login: bật/tắt tương phản cao + chế độ tối, persist qua reload', async ({
    page,
  }) => {
    // Trang đã login dùng storageState (login 1 lần ở beforeAll); page mới mở
    // ở about:blank nên phải goto trước (lỗi verify vòng đầu: thiếu goto).
    await page.goto('/');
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
    await page.goto('/');
    await expect(page.getByRole('link', { name: /Bỏ qua điều hướng/ })).toBeAttached();
    await expect(page.getByRole('table', { name: 'Danh sách đăng ký chờ khám' })).toBeVisible();
    await page.goto('/tra-cuu-benh-nhan');
    await expect(page.getByLabel('Mã tra cứu (kh / mzh / zyh)')).toBeVisible();
    await page.goto('/hang-doi-kham');
    await expect(page.getByLabel(/Tìm nhanh theo tên/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Gọi số' }).first()).toBeVisible();
  });

  test('mục hướng dẫn trợ năng có trên /huong-dan', async ({ page }) => {
    await page.goto('/huong-dan');
    // Tiêu đề mục 5 bắt đầu bằng "5. " — phân biệt với h2 "Trợ năng" của
    // chính thanh công tắc (cùng trang có 2 heading khớp /Trợ năng/).
    await expect(page.getByRole('heading', { name: /^5\. Trợ năng/ })).toBeVisible();
    await expect(page.getByText(/Chỉ trợ năng ở tầng giao diện portal Next.js mới/)).toBeVisible();
    await expect(page.getByText(/screen reader thật/)).toBeVisible();
    await expect(page.getByText(/Giọng đọc tiếng Việt.*#23/)).toBeVisible();
  });
});

test.describe('Sett — trợ năng #24: Axe 0 critical/serious', () => {
  test.use({ storageState: AUTH_FILE });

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
