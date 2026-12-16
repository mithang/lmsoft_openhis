import { expect, test, type Browser, type Page } from '@playwright/test';

/**
 * E2E dot-54 #59 — menu thật trên sidebar CIS (BFF /api/menu qua
 * GetMenuListbyAppId, AppId CIS).
 * Login ĐÚNG đúng 1 lần cho cả file (beforeAll → lưu storage state
 * /tmp/dot54-cis-auth.json); mỗi test tạo context mới từ state đó, 0 login thêm.
 * Mật khẩu chỉ qua env CIS_E2E_PASSWORD, không ghi vào file/test.
 * KHÔNG có test sai mật khẩu (ngưỡng khóa tài khoản demo).
 * Số node kỳ vọng = số BaseAPI trả thật cho AppId CIS (probe 2026-12-13:
 * code 10000, 69 node, tất cả zt=1) — không copy số 200 của His.SSO.
 */

test.describe.configure({ timeout: 300_000 });

const DEMO_USER = '000000';
const AUTH_FILE = '/tmp/dot54-cis-auth.json';
const EXPECTED_TOTAL = 69;

test.beforeAll(async ({ browser }, testInfo) => {
  // VM yếu + nhiều vòng song song: Firefox khởi động chậm nên nới timeout
  // cho hook login (lần chạy đầu timeout 60s mặc định khi load trung bình >12).
  testInfo.setTimeout(300_000);
  // Tái dùng phiên đã lưu nếu còn sống (login đúng 1 lần/vòng); chỉ login
  // lại khi chưa có file hoặc phiên đã hết hạn.
  if (await sessionAlive(browser)) return;
  const password = process.env.CIS_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env CIS_E2E_PASSWORD — bỏ qua test cần login đúng');
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Khám chữa bệnh ngoại trú/i })).toBeVisible();
  await ctx.storageState({ path: AUTH_FILE });
  await ctx.close();
});

async function sessionAlive(browser: Browser): Promise<boolean> {
  try {
    const ctx = await browser.newContext({ storageState: AUTH_FILE });
    const page = await ctx.newPage();
    await page.goto('/');
    const ok = await page
      .getByRole('heading', { name: /Tổng quan — Khám chữa bệnh ngoại trú/i })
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

test.describe('dot-54 #59 — sidebar CIS hiện menu thật', () => {
  test('sidebar hiện đúng 69 mục thật, nhóm workspace đúng, có ghi chú chỉ admin', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: /Tổng quan — Khám chữa bệnh ngoại trú/i })).toBeVisible();
      await expect(page.getByTestId('real-menu-count')).toContainText('Tổng 69 mục');
      await expect(page.getByTestId('real-menu-count')).toContainText('AppId CIS');
      // Nhóm workspace suy từ tên nhóm gốc thật: 5 nhóm + 1 nhóm mục mồ côi.
      for (const ws of ['Khám ngoại trú', 'Nội trú', 'Dược / Vật tư', 'Khám từ xa', 'Quản trị, mẫu & kỹ thuật']) {
        await expect(page.getByTestId('real-menu-group').filter({ hasText: ws }).first()).toBeVisible();
      }
      await expect(page.getByTestId('real-menu-group')).toHaveCount(6);
      await expect(page.getByTestId('real-menu-item')).toHaveCount(EXPECTED_TOTAL);
      // Mục thật tiêu biểu (tên gốc chưa có dấu) + node mồ côi 'Mau'.
      await expect(page.getByTestId('real-menu')).toContainText('Tram bac si ngoai tru');
      await expect(page.getByTestId('real-menu')).toContainText('Don thuoc Mau');
      await expect(page.getByTestId('real-menu')).toContainText('Mục chưa xếp nhóm');
      // Ghi chú admin + trạng thái tổ chức (demo chỉ 1 org, không bộ chọn giả).
      await expect(page.getByTestId('admin-menu-note')).toContainText('Chỉ dành cho quản trị viên (HospAdmin)');
      await expect(page.getByTestId('admin-menu-note')).toContainText('chưa lọc theo role');
      await expect(page.getByTestId('org-status')).toContainText('chỉ có 1 tổ chức');
      await expect(page.getByTestId('real-menu-error')).toHaveCount(0);
      // Menu tĩnh phía trên vẫn giữ nguyên (không thêm/bớt/sắp xếp lại).
      await expect(page.getByRole('link', { name: /Đăng ký khám/ }).first()).toBeVisible();
      await expect(page.getByRole('link', { name: /Khám bệnh \(Encounter\)/ }).first()).toBeVisible();
    } finally {
      await context.close();
    }
  });

  test('/api/menu khi đã login trả 200, đúng 69 node, không lộ token', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_cis');
      const res = await page.request.get('/api/menu', {
        headers: { Cookie: `ohis_next_session_cis=${session?.value ?? ''}` },
      });
      expect(res.status()).toBe(200);
      const json = (await res.json()) as {
        ok: boolean;
        data: { nodes: unknown[]; total: number; appId: string; organizeId: string | null };
      };
      expect(json.ok).toBe(true);
      expect(json.data.total).toBe(EXPECTED_TOTAL);
      expect(json.data.appId).toBe('CIS');
      expect(json.data.nodes).toHaveLength(EXPECTED_TOTAL);
      expect(JSON.stringify(json).toLowerCase()).not.toContain('bearer');
    } finally {
      await context.close();
    }
  });

  test('/api/menu không cookie trả 401', async ({ page }) => {
    test.setTimeout(180_000);
    const res = await page.request.get('/api/menu');
    expect(res.status()).toBe(401);
  });
});
