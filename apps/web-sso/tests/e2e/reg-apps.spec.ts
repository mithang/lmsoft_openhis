import { expect, test, type Browser, type Page } from '@playwright/test';

/**
 * E2E dot-53 #58 — trang quản trị ứng dụng đã đăng ký (/quan-tri/ung-dung).
 * Login ĐÚNG đúng 1 lần cho cả file (beforeAll → lưu storage state
 * /tmp/dot53-auth.json); mỗi test tạo context mới từ state đó, 0 login thêm.
 * Mật khẩu chỉ qua env SSO_E2E_PASSWORD, không ghi vào file/test.
 * KHÔNG có test sai mật khẩu (ngưỡng khóa tài khoản demo).
 */

const DEMO_USER = '000000';
const AUTH_FILE = '/tmp/dot53-auth.json';

test.beforeAll(async ({ browser }) => {
  // Tái dùng phiên đã lưu nếu còn sống (login đúng 1 lần/vòng); chỉ login
  // lại khi chưa có file hoặc phiên đã hết hạn.
  if (await sessionAlive(browser)) return;
  const password = process.env.SSO_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env SSO_E2E_PASSWORD — bỏ qua test cần login đúng');
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Cổng ứng dụng — Viet HIS/i })).toBeVisible();
  await ctx.storageState({ path: AUTH_FILE });
  await ctx.close();
});

async function sessionAlive(browser: Browser): Promise<boolean> {
  try {
    const ctx = await browser.newContext({ storageState: AUTH_FILE });
    const page = await ctx.newPage();
    await page.goto('/');
    const ok = await page
      .getByRole('heading', { name: /Cổng ứng dụng — Viet HIS/i })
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

async function gotoApps(page: Page) {
  await page.goto('/quan-tri/ung-dung');
  await expect(page.getByRole('heading', { name: /Ứng dụng đã đăng ký/i }).first()).toBeVisible();
}

test.describe('dot-53 #58 — bảng ứng dụng đã đăng ký thật', () => {
  test('hiện đúng bảng 12 app thật, có His.NextJS, không còn BlockedPanel', async ({ browser }) => {
    const { context, page } = await authedPage(browser);
    try {
      await gotoApps(page);
      await expect(page.getByTestId('apps-count')).toContainText('Tổng số: 12 / 12 ứng dụng');
      await expect(page.getByTestId('apps-table')).toContainText('His.NextJS');
      await expect(page.getByTestId('apps-table')).toContainText('HIS.SSO');
      await page.getByRole('button', { name: 'Trang sau', exact: true }).click();
      await expect(page.getByTestId('apps-table')).toContainText('HIS.BaseAPI');
      await expect(page.getByTestId('blocked-panel')).toHaveCount(0);
      await expect(page.getByTestId('apps-error')).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('tìm kiếm lọc đúng theo tên/AppId', async ({ browser }) => {
    const { context, page } = await authedPage(browser);
    try {
      await gotoApps(page);
      await page.getByTestId('apps-search').fill('His.NextJS');
      await expect(page.getByTestId('apps-count')).toContainText('Tổng số: 1 / 12 ứng dụng');
      await expect(page.getByTestId('apps-table')).toContainText('His.NextJS');
      await page.getByTestId('apps-search').fill('His.SSO');
      await expect(page.getByTestId('apps-count')).toContainText('Tổng số: 1 / 12 ứng dụng');
      await page.getByTestId('apps-search').fill('khong-co-app-nay');
      await expect(page.getByTestId('apps-count')).toContainText('Tổng số: 0 / 12 ứng dụng');
      await expect(page.getByTestId('apps-table')).toContainText('Không tìm thấy ứng dụng nào');
      await page.getByTestId('apps-search').fill('');
      await expect(page.getByTestId('apps-count')).toContainText('Tổng số: 12 / 12 ứng dụng');
    } finally {
      await context.close();
    }
  });

  test('phân trang client-side: 12 app, 10/trang', async ({ browser }) => {
    const { context, page } = await authedPage(browser);
    try {
      await gotoApps(page);
      await expect(page.getByTestId('apps-pagination')).toContainText('Trang 1 / 2');
      await page.getByRole('button', { name: 'Trang sau', exact: true }).click();
      await expect(page.getByTestId('apps-pagination')).toContainText('Trang 2 / 2');
      await page.getByRole('button', { name: 'Trang trước', exact: true }).click();
      await expect(page.getByTestId('apps-pagination')).toContainText('Trang 1 / 2');
    } finally {
      await context.close();
    }
  });

  test('bấm 1 app xem chi tiết đúng', async ({ browser }) => {
    const { context, page } = await authedPage(browser);
    try {
      await gotoApps(page);
      await page.getByTestId('app-detail-btn-His.NextJS').click();
      const detail = page.getByTestId('app-detail');
      await expect(detail).toContainText('His.NextJS');
      await expect(detail).toContainText('Next.js BFF Portal');
      await expect(detail).toContainText('WebApi');
      await expect(detail).toContainText('Đang hoạt động');
      await page.getByRole('button', { name: 'Đóng chi tiết', exact: true }).click();
      await expect(page.getByTestId('app-detail')).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('BFF /api/apps trả 200 với 12 app khi đã login', async ({ browser }) => {
    const { context, page } = await authedPage(browser);
    try {
      await page.goto('/quan-tri/ung-dung');
      const { status, json } = await page.evaluate(async () => {
        const r = await fetch('/api/apps');
        return { status: r.status, json: (await r.json()) as { ok: boolean; data: { appId: string }[] } };
      });
      expect(status).toBe(200);
      expect(json.ok).toBe(true);
      expect(json.data).toHaveLength(12);
      expect(json.data.map((a) => a.appId)).toContain('His.NextJS');
    } finally {
      await context.close();
    }
  });

  test('không cookie thì /api/apps trả 401', async ({ playwright }) => {
    const ctx = await playwright.request.newContext();
    const res = await ctx.get('/api/apps');
    expect(res.status()).toBe(401);
    await ctx.dispose();
  });

  test('BFF /api/connection-status: reg-apps đã mở, menu + users đã mở ở dot-63 (#85), orgs/departments còn chặn', async ({ browser }) => {
    const { context, page } = await authedPage(browser);
    try {
      await page.goto('/quan-tri/ung-dung');
      const { status, json } = await page.evaluate(async () => {
        const r = await fetch('/api/connection-status');
        return { status: r.status, json: (await r.json()) as { ok: boolean; data: { id: string; blocked: boolean }[] } };
      });
      expect(status).toBe(200);
      expect(json.ok).toBe(true);
      const byId = new Map(json.data.map((d) => [d.id, d.blocked]));
      expect(byId.get('reg-apps')).toBe(false);
      expect(byId.get('menu')).toBe(false);
      expect(byId.get('users')).toBe(false);
      expect(byId.get('orgs')).toBe(true);
      expect(byId.get('departments')).toBe(true);
    } finally {
      await context.close();
    }
  });
});

// Phiên lưu ở /tmp/dot53-auth.json để script chụp ảnh tái dùng (không login thêm).
