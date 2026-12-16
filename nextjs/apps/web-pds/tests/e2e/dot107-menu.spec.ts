import { expect, test, type Browser, type Page } from '@playwright/test';

/**
 * E2E dot-107 #59 — menu thật portal PDS (BFF /api/menu qua
 * GetMenuListbyAppId, AppId PDS).
 * Login ĐÚNG đúng 1 lần cho cả file (beforeAll → lưu storage state
 * /tmp/dot107-pds-auth.json); mỗi test tạo context mới từ state đó, 0 login thêm.
 * Mật khẩu chỉ qua env PDS_E2E_PASSWORD, không ghi vào file/test.
 * KHÔNG có test sai mật khẩu (ngưỡng khóa tài khoản demo).
 * Số node kỳ vọng = số BaseAPI trả thật cho AppId PDS (probe-gate dot-107
 * 2026-12-13: code 10000, 93 node, 11 nhóm gốc, 0 node mồ côi, tất cả zt=1).
 *
 * LƯU Ý: test sidebar hiện menu thật đang SKIP — `Shell.tsx` chưa nối
 * `<RealMenu />` (cấm sửa Shell trong vòng này; parent nối lúc merge, xem
 * dot-107-report.md § "Nhu cầu nav cho parent"). Chạy lại test này sau merge.
 */

test.describe.configure({ timeout: 300_000 });

const DEMO_USER = '000000';
const AUTH_FILE = '/tmp/dot107-pds-auth.json';
const EXPECTED_TOTAL = 93;

test.beforeAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(300_000);
  if (await sessionAlive(browser)) return;
  const password = process.env.PDS_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env PDS_E2E_PASSWORD — bỏ qua test cần login đúng');
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Hệ thống dược/i })).toBeVisible();
  await ctx.storageState({ path: AUTH_FILE });
  await ctx.close();
});

async function sessionAlive(browser: Browser): Promise<boolean> {
  try {
    const ctx = await browser.newContext({ storageState: AUTH_FILE });
    const page = await ctx.newPage();
    await page.goto('/');
    const ok = await page
      .getByRole('heading', { name: /Tổng quan — Hệ thống dược/i })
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

test.describe('dot-107 #59 — BFF menu thật PDS', () => {
  test('/api/menu khi đã login trả 200, đúng 93 node, không lộ token', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_pds');
      const res = await page.request.get('/api/menu', {
        headers: { Cookie: `ohis_next_session_pds=${session?.value ?? ''}` },
      });
      expect(res.status()).toBe(200);
      const json = (await res.json()) as {
        ok: boolean;
        data: { nodes: unknown[]; total: number; appId: string; organizeId: string | null };
      };
      expect(json.ok).toBe(true);
      expect(json.data.total).toBe(EXPECTED_TOTAL);
      expect(json.data.appId).toBe('PDS');
      expect(json.data.nodes).toHaveLength(EXPECTED_TOTAL);
      expect(JSON.stringify(json).toLowerCase()).not.toContain('bearer');
    } finally {
      await context.close();
    }
  });

  // Test không-cookie nằm ở file riêng dot107-menu-anon.spec.ts (chạy được
  // không cần mật khẩu — beforeAll ở file này skip toàn bộ khi thiếu env).

  test('sidebar hiện đúng 93 mục thật (parent đã nối <RealMenu /> vào Shell lúc merge)', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: /Tổng quan — Hệ thống dược/i })).toBeVisible();
      await expect(page.getByTestId('real-menu-count')).toContainText('Tổng 93 mục');
      await expect(page.getByTestId('real-menu-count')).toContainText('AppId PDS');
      // 4 nhóm workspace + 0 nhóm mồ côi.
      for (const ws of ['Dược / Vật tư', 'Khám ngoại trú', 'Nội trú', 'Quản trị, mẫu & kỹ thuật']) {
        await expect(page.getByTestId('real-menu-group').filter({ hasText: ws }).first()).toBeVisible();
      }
      await expect(page.getByTestId('real-menu-group')).toHaveCount(4);
      await expect(page.getByTestId('real-menu-item')).toHaveCount(EXPECTED_TOTAL);
      await expect(page.getByTestId('real-menu')).toContainText('Quan ly ton kho nha thuoc');
      await expect(page.getByTestId('real-menu')).toContainText('Tra cuu ton kho nha thuoc');
      await expect(page.getByTestId('admin-menu-note')).toContainText('Chỉ dành cho quản trị viên (HospAdmin)');
      await expect(page.getByTestId('admin-menu-note')).toContainText('chưa lọc theo role');
      await expect(page.getByTestId('real-menu-error')).toHaveCount(0);
    } finally {
      await context.close();
    }
  });
});
