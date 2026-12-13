import { expect, test, type Browser, type Page } from '@playwright/test';

/**
 * E2E dot-54 #59 — menu thật trên sidebar MRMS (BFF /api/menu qua
 * GetMenuListbyAppId, AppId MR → 26 node).
 * Login ĐÚNG đúng 1 lần cho cả file (beforeAll → lưu storage state
 * /tmp/dot54-mrms-auth.json); mỗi test tạo context mới từ state đó, 0 login
 * thêm. Mật khẩu chỉ qua env MRMS_E2E_PASSWORD, không ghi vào file/test.
 * KHÔNG có test sai mật khẩu (ngưỡng khóa tài khoản demo).
 */

const DEMO_USER = '000000';
const AUTH_FILE = '/tmp/dot54-mrms-auth.json';
const ORG_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

test.beforeAll(async ({ browser }) => {
  // Tái dùng phiên đã lưu nếu còn sống (login đúng 1 lần/vòng); chỉ login
  // lại khi chưa có file hoặc phiên đã hết hạn.
  if (await sessionAlive(browser)) return;
  const password = process.env.MRMS_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env MRMS_E2E_PASSWORD — bỏ qua test cần login đúng');
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  // VM tải nặng (load >10) nên SSR dashboard chậm: chỉ chờ redirect khỏi
  // /login (cookie phiên đã được set), không chờ heading trong 15s.
  await page.waitForURL('**/', { timeout: 120_000 });
  await expect(page.getByRole('heading', { name: /Tổng quan — Quản lý hồ sơ bệnh án/i })).toBeVisible({ timeout: 120_000 });
  await ctx.storageState({ path: AUTH_FILE });
  await ctx.close();
});

async function sessionAlive(browser: Browser): Promise<boolean> {
  try {
    const ctx = await browser.newContext({ storageState: AUTH_FILE });
    const page = await ctx.newPage();
    await page.goto('/');
    const ok = await page
      .getByRole('heading', { name: /Tổng quan — Quản lý hồ sơ bệnh án/i })
      .isVisible({ timeout: 60_000 })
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

test.describe('dot-54 #59 — menu thật sidebar MRMS', () => {
  test('không cookie → /api/menu 401', async ({ browser }) => {
    const ctx = await browser.newContext();
    try {
      const res = await ctx.request.get('/api/menu');
      expect(res.status()).toBe(401);
    } finally {
      await ctx.close();
    }
  });

  test('đã login → sidebar hiện menu thật 26 node, nhóm workspace đúng', async ({ browser }) => {
    const { context, page } = await authedPage(browser);
    try {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: /Tổng quan — Quản lý hồ sơ bệnh án/i })).toBeVisible();
      const menu = page.getByTestId('real-menu');
      await expect(menu).toBeVisible();
      await expect(menu).toHaveAttribute('data-node-count', '26');
      // Nhóm workspace đúng số mục con: Ngoại trú 1 / Nội trú 4 / Viện phí 3 / Chung 14.
      await expect(menu.getByRole('heading', { name: 'Ngoại trú (1)' })).toBeVisible();
      await expect(menu.getByRole('heading', { name: 'Nội trú (4)' })).toBeVisible();
      await expect(menu.getByRole('heading', { name: 'Viện phí (3)' })).toBeVisible();
      await expect(menu.getByRole('heading', { name: 'Chung (14)' })).toBeVisible();
      // Node thật (tên vendor không dấu, hiển thị nguyên văn).
      await expect(menu).toContainText('Quan ly benh an');
      await expect(menu).toContainText('Trang dau benh an');
      await expect(menu).toContainText('Bao cao Quan ly');
      await expect(menu).toContainText('Du lieu Thong ke');
      await expect(menu).toContainText('(chưa có mục con)');
      await expect(menu).toContainText('test khung co ban');
      // Menu tĩnh không còn hiển thị khi menu thật đã tải.
      await expect(page.getByRole('link', { name: 'Tổng quan', exact: true })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('ghi chú chỉ-dành-cho-admin + trạng thái tổ chức 1 org hiển thị', async ({ browser }) => {
    const { context, page } = await authedPage(browser);
    try {
      await page.goto('/');
      await expect(page.getByTestId('real-menu')).toBeVisible();
      const note = page.getByTestId('admin-menu-note');
      await expect(note).toContainText('chỉ dành cho quản trị viên (HospAdmin)');
      await expect(note).toContainText('chưa lọc theo vai trò');
      await expect(note).toContainText('#62');
      const org = page.getByTestId('org-status');
      await expect(org).toContainText('Tổ chức hiện tại');
      await expect(org).toContainText(ORG_ID);
      await expect(org).toContainText('Chỉ có 1 tổ chức');
    } finally {
      await context.close();
    }
  });

  test('BFF /api/menu 200, 26 node, không lộ token', async ({ browser }) => {
    const { context, page } = await authedPage(browser);
    try {
      await page.goto('/');
      const { status, json, text } = await page.evaluate(async () => {
        const r = await fetch('/api/menu');
        const t = await r.text();
        return { status: r.status, json: JSON.parse(t) as unknown, text: t };
      });
      expect(status).toBe(200);
      const body = json as { ok: boolean; data: { nodes: { name: string }[]; total: number; appId: string } };
      expect(body.ok).toBe(true);
      expect(body.data.total).toBe(26);
      expect(body.data.nodes).toHaveLength(26);
      expect(body.data.appId).toBe('MR');
      expect(text).not.toContain('eyJ');
      expect(text.toLowerCase()).not.toContain('token');
    } finally {
      await context.close();
    }
  });
});
