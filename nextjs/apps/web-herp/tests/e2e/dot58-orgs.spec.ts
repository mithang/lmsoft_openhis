import { expect, test, type Browser, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';

/**
 * E2E dot-58 #63 — trang /chon-co-so Herp (BFF /api/orgs qua OrgList +
 * BuildLoginStatusOpr bằng JWT theo user thật).
 * Login ĐÚNG đúng 1 lần cho cả file (beforeAll → lưu storage state
 * /tmp/dot58-herp-auth.json); mỗi test tạo context mới từ state đó, 0 login thêm.
 * Mật khẩu chỉ qua env HERP_E2E_PASSWORD (đọc từ DB lúc chạy, không ghi file/test).
 * KHÔNG có test sai mật khẩu (ngưỡng khóa tài khoản demo).
 * Số liệu kỳ vọng = dữ liệu thật đã probe 2026-12-13: OrgList [] (rỗng đúng),
 * organizeId = topOrganizeId = 6d5752a7-234a-403e-aa1c-df8b45d3469f,
 * needChooseOrgFlag = false. KHÔNG nút "Đổi cơ sở" (chuỗi đổi context FAIL).
 */

test.describe.configure({ timeout: 300_000 });

const DEMO_USER = '000000';
const AUTH_FILE = '/tmp/dot58-herp-auth.json';
const EXPECTED_ORG_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

test.beforeAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(300_000);
  if (await sessionAlive(browser)) return;
  const password = process.env.HERP_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env HERP_E2E_PASSWORD — bỏ qua test cần login đúng');
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Vật tư & Kho/i })).toBeVisible();
  await ctx.storageState({ path: AUTH_FILE });
  await ctx.close();
});

async function sessionAlive(browser: Browser): Promise<boolean> {
  try {
    const ctx = await browser.newContext({ storageState: AUTH_FILE });
    const page = await ctx.newPage();
    await page.goto('/');
    const ok = await page
      .getByRole('heading', { name: /Tổng quan — Vật tư & Kho/i })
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

test.describe('dot-58 #63 — /chon-co-so hiện org thật', () => {
  test('/api/orgs khi đã login trả 200, org hiện tại đúng, orgs rỗng, không lộ token', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_herp');
      const res = await page.request.get('/api/orgs', {
        headers: { Cookie: `ohis_next_session_herp=${session?.value ?? ''}` },
      });
      expect(res.status()).toBe(200);
      const body = (await res.json()) as {
        ok: boolean;
        data?: { currentOrganizeId: string; topOrganizeId: string; needChooseOrgFlag: boolean; orgs: unknown[] };
      };
      expect(body.ok).toBe(true);
      expect(body.data?.currentOrganizeId).toBe(EXPECTED_ORG_ID);
      expect(body.data?.topOrganizeId).toBe(EXPECTED_ORG_ID);
      expect(body.data?.needChooseOrgFlag).toBe(false);
      expect(body.data?.orgs).toEqual([]);
      expect(JSON.stringify(body)).not.toContain('eyJ');
    } finally {
      await context.close();
    }
  });

  test('/api/orgs khi chưa login trả 401', async ({ page }) => {
    const res = await page.request.get('/api/orgs');
    expect(res.status()).toBe(401);
  });

  test('trang hiện org hiện tại + "Không có tổ chức con" + ghi chú không nút đổi', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      await page.goto('/chon-co-so');
      await expect(page.getByRole('heading', { name: 'Chọn cơ sở y tế' })).toBeVisible();
      await expect(page.getByTestId('current-org')).toContainText(EXPECTED_ORG_ID);
      await expect(page.getByTestId('current-org')).toContainText('Không');
      await expect(page.getByTestId('child-orgs')).toContainText('Không có tổ chức con.');
      await expect(page.getByTestId('child-orgs')).toContainText('dữ liệu thật, không phải lỗi');
      await expect(page.getByTestId('org-switch-note')).toContainText('Vì sao không có nút đổi cơ sở');
      // KHÔNG nút đổi cơ sở (chuỗi đổi context đã probe FAIL — nút sẽ là nút chết).
      await expect(page.getByRole('button', { name: /Đổi cơ sở/i })).toHaveCount(0);
      await expect(page.getByTestId('orgs-error')).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('chụp ảnh §10.5 desktop + mobile, tràn ngang 0px', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      const shots: Array<Record<string, unknown>> = [];
      for (const [name, viewport] of [
        ['desktop', { width: 1440, height: 900 }],
        ['mobile', { width: 390, height: 844 }],
      ] as const) {
        await page.setViewportSize(viewport);
        await page.goto('/chon-co-so');
        await expect(page.getByTestId('current-org')).toBeVisible();
        await expect(page.getByTestId('child-orgs')).toContainText('Không có tổ chức con.');
        const m = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          innerWidth: window.innerWidth,
        }));
        const overflowPx = Math.max(0, m.scrollWidth - m.clientWidth);
        expect(overflowPx, `tràn ngang ${name} phải 0px`).toBe(0);
        const file = `herp-chon-co-so-${name}-${viewport.width}x${viewport.height}.png`;
        await page.screenshot({ path: `shots/dot-58/${file}`, fullPage: true });
        shots.push({
          file,
          portal: 'Herp',
          url: 'http://127.0.0.1:3536/chon-co-so',
          viewport: `${viewport.width}x${viewport.height}`,
          overflowPx,
          scrollWidth: m.scrollWidth,
          clientWidth: m.clientWidth,
          innerWidth: m.innerWidth,
          currentOrganizeId: EXPECTED_ORG_ID,
          childOrgs: 0,
          time: new Date().toISOString(),
        });
      }
      writeFileSync('shots/dot-58/manifest.json', `${JSON.stringify(shots, null, 2)}\n`);
    } finally {
      await context.close();
    }
  });
});
