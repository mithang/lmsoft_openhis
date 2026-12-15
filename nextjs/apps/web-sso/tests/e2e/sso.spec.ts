import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * E2E luồng chính làm được ở P2 hạn chế:
 * - Chưa đăng nhập -> vào trang shell bị đưa về /login (middleware rewrite).
 * - Đúng mật khẩu (env SSO_E2E_PASSWORD) -> vào cổng ứng dụng, thấy dữ liệu thật
 *   (cách dùng thuốc) + banner BLOCKED-JWT + điều hướng các trang shell đều
 *   hiển thị trạng thái chặn đúng.
 * - /api/apps khi đã login -> 200 danh sách thật (dot-53 #58, GetRegAppList
 *   bằng JWT theo user thật); /api/menu đã mở ở dot-63 (#85, mục 4) -> 200,
 *   88 node thô.
 * - /api/clients-data khi đã login -> 503 BLOCKED-NO-API.
 * - /api/connection-status khi đã login -> 200, menu + users đã mở ở dot-63,
 *   chỉ orgs/departments còn blocked.
 * - /dashboard redirect về / (đúng hành vi Home/DashBoard .NET).
 *
 * KHÔNG có test sai mật khẩu trong suite này — đã có 2 lần sai mật khẩu tích
 * lũy ở P1 (1 probe + 1 E2E), lần sai thứ 3 = ngưỡng khóa tài khoản demo 000000
 * (LoginFailedTimesLimit_Count=3, bài học 2026-11-07). Thông điệp sai mật khẩu
 * đã được verify live ở Phase 0/P1 qua cùng đường CheckPwd.
 */

const DEMO_USER = '000000';

async function login(page: import('@playwright/test').Page) {
  // Tái dùng phiên đã login (dot-53: login đúng 1 lần/vòng, lưu ở
  // /tmp/dot53-auth.json) thay vì login lại từng test.
  const authFile = process.env.SSO_E2E_AUTH_FILE;
  if (authFile) {
    const state = JSON.parse(readFileSync(authFile, 'utf8')) as { cookies: import('@playwright/test').Cookie[] };
    await page.context().addCookies(state.cookies);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Cổng ứng dụng — Viet HIS/i })).toBeVisible();
    return;
  }
  const password = process.env.SSO_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env SSO_E2E_PASSWORD — bỏ qua test cần login đúng');
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Cổng ứng dụng — Viet HIS/i })).toBeVisible();
}

test.describe('SSO — login qua BFF', () => {
  test('chưa đăng nhập vào / thì thấy trang login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Cổng đăng nhập tập trung \(SSO\)/i })).toBeVisible();
  });

  test('đúng mật khẩu vào được cổng ứng dụng thật', async ({ page }) => {
    await login(page);
    // dot-160: 5 endpoint trang chủ đã nối JWT dịch vụ — banner chỉ còn khi có endpoint lỗi thật.
    const banner = page.getByTestId('jwt-blocked-banner');
    if (await banner.count()) await expect(banner).toContainText('chưa kết nối được');
    await expect(page.getByTestId('connection-status')).toContainText(/Kết nối được|Chưa kết nối được/);
    // Dữ liệu thật: bảng cách dùng thuốc có dòng (AllowAnonymous).
    await expect(page.getByRole('table', { name: 'Danh sách cách dùng thuốc' })).toBeVisible();
    // Launcher: đủ 11 portal, có trạng thái sống probe live.
    await expect(page.getByTestId('portal-status-His.SSO')).toContainText('Bản .NET');
    await expect(page.getByTestId('portal-status-MRQC')).toContainText('Bản Next.js staging');
  });

  test('/dashboard redirect về cổng ứng dụng', async ({ page }) => {
    await login(page);
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: /Cổng ứng dụng — Viet HIS/i })).toBeVisible();
  });
});

test.describe('SSO — shell + trạng thái chặn (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('điều hướng các trang shell đều hiển thị trạng thái chặn đúng', async ({ page }) => {
    const shells: { href: string; heading: RegExp; kind: string }[] = [
      { href: '/workspace', heading: /Bàn làm việc/, kind: 'BLOCKED-NO-API' },
      { href: '/sso-index', heading: /Cổng SSO \(giao diện cũ\)/, kind: 'BLOCKED-JWT' },
      { href: '/quan-tri/menu', heading: /Quản trị menu hệ thống/, kind: 'BLOCKED-NO-API' },
      { href: '/quan-tri/vai-tro', heading: /Vai trò hệ thống/, kind: 'BLOCKED-NO-API' },
      // /quan-tri/nguoi-dung KHÔNG còn trong list chặn: đã mở khóa ở dot-63
      // (#85, mục 6) thành lưới user thật — xem dot63.spec.ts.
      { href: '/quan-tri/nguoi-dung/chon', heading: /Chọn người dùng/, kind: 'BLOCKED-NO-API' },
      { href: '/quan-tri/nguoi-dung/vai-tro', heading: /Vai trò người dùng/, kind: 'BLOCKED-NO-API' },
      { href: '/quan-tri/thong-bao', heading: /Thông báo hệ thống/, kind: 'BLOCKED-NO-API' },
    ];
    for (const s of shells) {
      await page.goto(s.href);
      await expect(page.getByRole('heading', { name: s.heading }).first()).toBeVisible();
      await expect(page.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', s.kind);
    }
  });

  test('trang tĩnh cổng công việc hiển thị được (DONE)', async ({ page }) => {
    await page.goto('/privacy');
    await expect(page.getByRole('heading', { name: /Cổng công việc/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Cổng ứng dụng', exact: true })).toBeVisible();
  });

  test('BFF /api/apps trả 200 danh sách thật khi đã login (dot-53 #58)', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/apps');
      return { status: r.status, json: (await r.json()) as { ok: boolean; data: { appId: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.data).toHaveLength(12);
    expect(json.data.map((a) => a.appId)).toContain('His.NextJS');
  });

  test('BFF /api/menu trả 200 menu thật khi đã login (dot-63 #85, mục 4)', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/menu');
      return { status: r.status, json: (await r.json()) as { ok: boolean; data: { id: string; name: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    // GetMenuList thô: 88 node (trùng đúng 2×) — dedupe ở route /api/quan-tri/menu-luoi.
    expect(json.data).toHaveLength(88);
    expect(json.data.map((n) => n.name)).toContain('Quan ly he thong');
  });

  test('BFF /api/clients-data trả 503 BLOCKED-NO-API khi đã login', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/clients-data');
      return { status: r.status, json: (await r.json()) as { kind: string } };
    });
    expect(status).toBe(503);
    expect(json.kind).toBe('BLOCKED-NO-API');
  });

  test('BFF /api/connection-status: reg-apps đã mở (dot-53 #58), menu + users đã mở ở dot-63 (#85), orgs/departments còn chặn', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/connection-status');
      return { status: r.status, json: (await r.json()) as { ok: boolean; data: { id: string; blocked: boolean }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.data.map((d) => d.id).sort()).toEqual(['departments', 'menu', 'orgs', 'reg-apps', 'users']);
    const byId = new Map(json.data.map((d) => [d.id, d.blocked]));
    expect(byId.get('reg-apps')).toBe(false);
    expect(byId.get('menu')).toBe(false);
    expect(byId.get('users')).toBe(false);
    expect(['departments', 'orgs'].every((id) => byId.get(id) === true)).toBe(true);
  });
});
