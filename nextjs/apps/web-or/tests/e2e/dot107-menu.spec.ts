import { expect, test, type Browser, type Page } from '@playwright/test';

/**
 * E2E dot-107 #59 — menu thật portal OR (BFF /api/menu qua
 * GetMenuListbyAppId, AppId OR).
 * Login ĐÚNG đúng 1 lần cho cả file (beforeAll → lưu storage state
 * /tmp/dot107-or-auth.json); mỗi test tạo context mới từ state đó, 0 login thêm.
 * Mật khẩu chỉ qua env OR_E2E_PASSWORD, không ghi vào file/test.
 * KHÔNG có test sai mật khẩu (ngưỡng khóa tài khoản demo).
 * Số node kỳ vọng = số BaseAPI trả thật cho AppId OR (probe-gate dot-107
 * 2026-12-13: code 10000, 17 node, 3 nhóm gốc, 2 node mồ côi, tất cả zt=1).
 *
 * LƯU Ý: test sidebar hiện menu thật đang SKIP — `Shell.tsx` chưa nối
 * `<RealMenu />` (cấm sửa Shell trong vòng này; parent nối lúc merge, xem
 * dot-107-report.md § "Nhu cầu nav cho parent"). Chạy lại test này sau merge.
 */

test.describe.configure({ timeout: 300_000 });

const DEMO_USER = '000000';
const AUTH_FILE = '/tmp/dot107-or-auth.json';
const EXPECTED_TOTAL = 17;

test.beforeAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(300_000);
  if (await sessionAlive(browser)) return;
  const password = process.env.OR_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env OR_E2E_PASSWORD — bỏ qua test cần login đúng');
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Hệ thống phòng mổ/i })).toBeVisible();
  await ctx.storageState({ path: AUTH_FILE });
  await ctx.close();
});

async function sessionAlive(browser: Browser): Promise<boolean> {
  try {
    const ctx = await browser.newContext({ storageState: AUTH_FILE });
    const page = await ctx.newPage();
    await page.goto('/');
    const ok = await page
      .getByRole('heading', { name: /Tổng quan — Hệ thống phòng mổ/i })
      .isVisible()
      .catch(() => false);
    await ctx.close();
    return ok;
  } catch {
    return false;
  }
}

/** Tạo page đã đăng nhập từ state lưu ở beforeAll (không login lại). */
async function authedPage(browser: Browser): Promise<{ context: import('@playwright/test').BrowserContext; page: Page }> {
  const context = await browser.newContext({ storageState: AUTH_FILE });
  return { context, page: await context.newPage() };
}

test.describe('dot-107 #59 — BFF menu thật OR', () => {
  test('/api/menu khi đã login trả 200, đúng 17 node, không lộ token', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session');
      const res = await page.request.get('/api/menu', {
        headers: { Cookie: `ohis_next_session=${session?.value ?? ''}` },
      });
      expect(res.status()).toBe(200);
      const json = (await res.json()) as {
        ok: boolean;
        data: { nodes: unknown[]; total: number; appId: string; organizeId: string | null };
      };
      expect(json.ok).toBe(true);
      expect(json.data.total).toBe(EXPECTED_TOTAL);
      expect(json.data.appId).toBe('OR');
      expect(json.data.nodes).toHaveLength(EXPECTED_TOTAL);
      expect(JSON.stringify(json).toLowerCase()).not.toContain('bearer');
    } finally {
      await context.close();
    }
  });

  // Test không-cookie nằm ở file riêng dot107-menu-anon.spec.ts (chạy được
  // không cần mật khẩu — beforeAll ở file này skip toàn bộ khi thiếu env).

  test.skip('sidebar hiện đúng 17 mục thật (chờ parent nối <RealMenu /> vào Shell lúc merge)', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: /Tổng quan — Hệ thống phòng mổ/i })).toBeVisible();
      await expect(page.getByTestId('real-menu-count')).toContainText('Tổng 17 mục');
      await expect(page.getByTestId('real-menu-count')).toContainText('AppId OR');
      // 1 nhóm workspace + 1 nhóm mục mồ côi (2 node).
      await expect(page.getByTestId('real-menu-group')).toHaveCount(2);
      await expect(page.getByTestId('real-menu-item')).toHaveCount(EXPECTED_TOTAL);
      await expect(page.getByTestId('real-menu')).toContainText('Quan ly phau thuat');
      await expect(page.getByTestId('real-menu')).toContainText('Phau thuat Dang ky Tra cuu');
      await expect(page.getByTestId('real-menu')).toContainText('Mục chưa xếp nhóm');
      await expect(page.getByTestId('admin-menu-note')).toContainText('Chỉ dành cho quản trị viên (HospAdmin)');
      await expect(page.getByTestId('admin-menu-note')).toContainText('chưa lọc theo role');
      await expect(page.getByTestId('real-menu-error')).toHaveCount(0);
    } finally {
      await context.close();
    }
  });
});
