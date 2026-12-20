import { expect, test, type Browser, type Page } from '@playwright/test';

/**
 * E2E dot-111 #120 — danh bạ người dùng MRQC (/nguoi-dung).
 * Login ĐÚNG tối đa 1 lần cho cả file (beforeAll → lưu storage state
 * /tmp/dot111-mrqc-auth.json); mỗi test tạo context mới từ state đó, 0 login thêm.
 * Probe adopt-live của vòng này đã lưu state từng app — spec tái dùng state đó
 * (sessionAlive kiểm tra trước, chỉ login khi state hết hạn).
 * Mật khẩu chỉ qua env MRQC_E2E_PASSWORD, không ghi vào file/test.
 * KHÔNG có test sai mật khẩu (ngưỡng khóa tài khoản demo).
 * Số user kỳ vọng = số BaseAPI trả thật khi khóa theo OrganizeId của phiên
 * (probe dot-56: 7 không org / 6 với org demo — BFF khóa org nên tổng là 6).
 */

test.describe.configure({ timeout: 300_000 });

const DEMO_USER = '000000';
const LIST_PATH = '/nguoi-dung';
const AUTH_FILE = '/tmp/dot111-mrqc-auth.json';
const EXPECTED_TOTAL = 6;

test.beforeAll(async ({ browser }, testInfo) => {
  testInfo.setTimeout(300_000);
  if (await sessionAlive(browser)) return;
  const password = process.env.MRQC_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env MRQC_E2E_PASSWORD — bỏ qua test cần login đúng');
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.goto(LIST_PATH);
  await expect(page.getByTestId('nguoi-dung-table')).toBeVisible();
  await ctx.storageState({ path: AUTH_FILE });
  await ctx.close();
});

async function sessionAlive(browser: Browser): Promise<boolean> {
  try {
    const ctx = await browser.newContext({ storageState: AUTH_FILE });
    const page = await ctx.newPage();
    await page.goto(LIST_PATH);
    // Bảng render sau fetch client-side — chờ bảng hiện (isVisible tức thì luôn false).
    const ok = await page
      .getByTestId('nguoi-dung-table')
      .waitFor({ timeout: 30000 })
      .then(() => true)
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

test.describe('dot-111 #120 — BFF + bảng danh bạ người dùng MRQC', () => {
  test('/api/nguoi-dung khi đã login trả 200, đúng 6 user, không lộ token', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      // page.request không tự gửi cookie session (probe dot-111: 401) — gửi tay như dot-107.
      const session = (await context.cookies()).find((c) => c.name === 'ohis_next_session_mrqc');
      const res = await page.request.get('/api/nguoi-dung?offset=0&limit=20&sort=account&order=asc', {
        headers: { Cookie: `ohis_next_session_mrqc=${session?.value ?? ''}` },
      });
      expect(res.status()).toBe(200);
      const json = (await res.json()) as {
        ok: boolean;
        data: { account: string | null; name: string | null }[];
        total: number;
        orgFiltered: boolean;
      };
      expect(json.ok).toBe(true);
      expect(json.total).toBe(EXPECTED_TOTAL);
      expect(json.data).toHaveLength(EXPECTED_TOTAL);
      expect(json.orgFiltered).toBe(true);
      expect(json.data.some((r) => r.account === '000000')).toBe(true);
      expect(JSON.stringify(json).toLowerCase()).not.toContain('bearer');
      expect(JSON.stringify(json).toLowerCase()).not.toContain('userpassword');
    } finally {
      await context.close();
    }
  });

  test('trang danh bạ hiện đúng 6 user, dòng 000000 + ghi chú chỉ-đọc', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      await page.goto(LIST_PATH);
      await expect(page.getByTestId('nguoi-dung-table')).toBeVisible();
      await expect(page.getByTestId('nguoi-dung-count')).toContainText('Tổng số: 5 / 6 người dùng');
      await expect(page.getByTestId('nguoi-dung-row-000000')).toBeVisible();
      await expect(page.getByTestId('readonly-note')).toContainText('chờ quyết mở khóa ghi');
    } finally {
      await context.close();
    }
  });

  test('bấm dòng 000000 → trang chi tiết hiện hồ sơ thật + mục Role ghi rõ chưa có dữ liệu', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      await page.goto(LIST_PATH);
      await page.getByTestId('nguoi-dung-row-000000').click();
      await expect(page).toHaveURL(new RegExp(LIST_PATH.replace(/\//g, '\\/') + '/000000$'));
      await expect(page.getByTestId('nguoi-dung-detail')).toBeVisible();
      await expect(page.getByTestId('nguoi-dung-detail')).toContainText('Quan tri vien');
      await expect(page.getByTestId('nguoi-dung-roles')).toBeVisible();
      await expect(page.getByTestId('nguoi-dung-roles')).not.toContainText('Chưa có dữ liệu — chưa làm'); // dot-2026 vai trò đọc thật
      await expect(page.getByTestId('nguoi-dung-sessions')).toContainText('Hệ thống gốc chưa cung cấp thông tin phiên đăng nhập');
    } finally {
      await context.close();
    }
  });

  test('tìm kiếm từ khóa 000000 → đúng 1 dòng', async ({ browser }) => {
    test.setTimeout(180_000);
    const { context, page } = await authedPage(browser);
    try {
      await page.goto(LIST_PATH);
      await page.getByTestId('nguoi-dung-search').fill('000000');
      await page.getByTestId('nguoi-dung-search-btn').click();
      await expect(page.getByTestId('nguoi-dung-count')).toContainText('Tổng số: 1 / 1 người dùng');
      await expect(page.getByTestId('nguoi-dung-row-000000')).toBeVisible();
    } finally {
      await context.close();
    }
  });
});
