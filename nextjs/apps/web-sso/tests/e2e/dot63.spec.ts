import { expect, test } from '@playwright/test';

/**
 * E2E dot-63 — #85 Trang quản trị menu/org/user SSO P2 (chỉ-đọc).
 * Dữ liệu thật đã probe-verified (dot-63-probe-report.md, raw /tmp/dot63-probe):
 * - menu-cay His.SSO: 200 node / 27 root / 21 mồ côi; CIS: 69 node / 10 root.
 * - menu-luoi: 88 node thô → 44 distinct (trùng đúng 2×).
 * - menu-dong-bo CIS: 69 dòng, sync=0 / nonsync=69; showSync=true → 0 dòng.
 * - nguoi-dung: total=6, 5/trang; keyword "bacsi" → 1 dòng.
 * - Mục 5/7/8 DỪNG — không có test dữ liệu cho 3 mục này, chỉ test panel chặn
 *   hiện đúng lý do (mục 7 ở /quan-tri/nguoi-dung/chon).
 * KHÔNG có test sai mật khẩu — ngân sách vòng tối đa 2 login đúng / 0 sai.
 */

const BFF_401 = [
  '/api/quan-tri/menu-cay?appId=His.SSO',
  '/api/quan-tri/menu-luoi',
  '/api/quan-tri/menu-dong-bo?appId=CIS',
  '/api/quan-tri/nguoi-dung',
];

for (const url of BFF_401) {
  test(`chưa login: BFF ${url} trả 401`, async ({ playwright }) => {
    const ctx = await playwright.request.newContext();
    const res = await ctx.get(url);
    expect(res.status()).toBe(401);
    await ctx.dispose();
  });
}

test('chưa login: vào /quan-tri/menu bị đưa về /login (middleware rewrite)', async ({ browser }) => {
  // Context mới với storage rỗng tường minh (browser.newContext() mặc định
  // kế thừa storageState của config — phải ép rỗng mới thật sự chưa login).
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await ctx.newPage();
  await page.goto('/quan-tri/menu');
  // Middleware rewrite (không đổi URL): vẫn ở /quan-tri/menu nhưng nội dung
  // là trang login.
  await expect(page).toHaveURL(/\/quan-tri\/menu/);
  await expect(page.getByRole('heading', { name: /Cổng đăng nhập tập trung \(SSO\)/i })).toBeVisible();
  await ctx.close();
});

test.describe('BFF dot-63 — dữ liệu thật (đã login)', () => {
  test.beforeEach(async ({ page }) => {
    // fetch tương đối trong page.evaluate cần page đã có URL gốc.
    await page.goto('/');
  });
  test('menu-cay His.SSO: 200 node / 27 root / 21 mồ côi', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/quan-tri/menu-cay?appId=His.SSO');
      return { status: r.status, json: (await r.json()) as { ok: boolean; total: number; rootCount: number; orphanCount: number; data: { name: string }[] } };
    });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.total).toBe(200);
    expect(json.rootCount).toBe(27);
    expect(json.orphanCount).toBe(21);
    expect(json.data.map((n) => n.name)).toContain('Phan loai lon benh an');
  });

  test('menu-cay CIS: 69 node / 10 root', async ({ page }) => {
    const { status, json } = await page.evaluate(async () => {
      const r = await fetch('/api/quan-tri/menu-cay?appId=CIS');
      return { status: r.status, json: (await r.json()) as { ok: boolean; total: number; rootCount: number } };
    });
    expect(status).toBe(200);
    expect(json.total).toBe(69);
    expect(json.rootCount).toBe(10);
  });

  test('menu-luoi: 88 thô → 44 distinct; keyword thuoc lọc đúng', async ({ page }) => {
    const all = await page.evaluate(async () => {
      const r = await fetch('/api/quan-tri/menu-luoi');
      return { status: r.status, json: (await r.json()) as { ok: boolean; total: number; totalDistinct: number; totalRaw: number; data: { name: string }[] } };
    });
    expect(all.status).toBe(200);
    expect(all.json.totalRaw).toBe(88);
    expect(all.json.totalDistinct).toBe(44);
    expect(all.json.total).toBe(44);
    expect(all.json.data.map((n) => n.name)).toContain('Quan ly he thong');
    const filtered = await page.evaluate(async () => {
      const r = await fetch('/api/quan-tri/menu-luoi?keyword=thuoc');
      return (await r.json()) as { total: number; data: { name: string }[] };
    });
    expect(filtered.total).toBeGreaterThanOrEqual(1);
    expect(filtered.total).toBeLessThan(44);
    expect(filtered.data.every((n) => n.name.toLowerCase().includes('thuoc'))).toBe(true);
  });

  test('menu-dong-bo CIS: 69 dòng, sync=0; showSync=true → 0 dòng', async ({ page }) => {
    const all = await page.evaluate(async () => {
      const r = await fetch('/api/quan-tri/menu-dong-bo?appId=CIS&showSync=false');
      return { status: r.status, json: (await r.json()) as { ok: boolean; total: number; syncCount: number; nonsyncCount: number; data: { isSync: boolean }[] } };
    });
    expect(all.status).toBe(200);
    expect(all.json.total).toBe(69);
    expect(all.json.syncCount).toBe(0);
    expect(all.json.nonsyncCount).toBe(69);
    expect(all.json.data.every((d) => d.isSync === false)).toBe(true);
    const synced = await page.evaluate(async () => {
      const r = await fetch('/api/quan-tri/menu-dong-bo?appId=CIS&showSync=true');
      return (await r.json()) as { total: number };
    });
    expect(synced.total).toBe(0);
  });

  test('nguoi-dung: total 6, trang 1 có 5 dòng, trang 2 có 1 dòng', async ({ page }) => {
    const p1 = await page.evaluate(async () => {
      const r = await fetch('/api/quan-tri/nguoi-dung?page=1&rows=5');
      return (await r.json()) as { ok: boolean; total: number; page: number; totalPages: number; data: { account: string }[] };
    });
    expect(p1.ok).toBe(true);
    expect(p1.total).toBe(6);
    expect(p1.totalPages).toBe(2);
    expect(p1.data).toHaveLength(5);
    const p2 = await page.evaluate(async () => {
      const r = await fetch('/api/quan-tri/nguoi-dung?page=2&rows=5');
      return (await r.json()) as { total: number; data: { account: string }[] };
    });
    expect(p2.total).toBe(6);
    expect(p2.data).toHaveLength(1);
    const all = [...p1.data, ...p2.data].map((u) => u.account).sort();
    expect(all).toEqual(['000000', 'bacsi', 'dieuduong', 'duocsi', 'thungan', 'xzadmin']);
  });

  test('nguoi-dung keyword bacsi → 1 dòng, không lộ mật khẩu', async ({ page }) => {
    const { status, json, text } = await page.evaluate(async () => {
      const r = await fetch('/api/quan-tri/nguoi-dung?keyword=bacsi');
      const t = await r.text();
      return { status: r.status, json: JSON.parse(t) as { total: number; data: { account: string; name: string }[] }, text: t };
    });
    expect(status).toBe(200);
    expect(json.total).toBe(1);
    expect(json.data[0]?.account).toBe('bacsi');
    expect(json.data[0]?.name).toBe('Bac si Demo');
    expect(text).not.toContain('userPassword');
    expect(text).not.toContain('userSecretkey');
  });
});

test.describe('Trang dot-63 — render dữ liệu thật (đã login)', () => {
  test('/quan-tri/menu: cây 200 node + lưới 44 dòng + panel chặn chi tiết', async ({ page }) => {
    await page.goto('/quan-tri/menu');
    await expect(page.getByRole('heading', { name: /Quản trị menu hệ thống/ })).toBeVisible();
    await expect(page.getByTestId('menu-tree-count')).toContainText('27 nhóm gốc, 200 node, 21 node mồ côi');
    await expect(page.getByTestId('menu-tree')).toContainText('Quan ly nguon so kham');
    await page.getByTestId('menu-tab-grid').click();
    await expect(page.getByTestId('menu-grid-count')).toContainText('44 dòng distinct');
    await expect(page.getByTestId('menu-grid-table')).toContainText('Quan ly he thong');
    // Mục 5 DỪNG: panel chặn chi tiết menu hiện lý do lệch DB.
    await expect(page.getByText('Chưa xem được chi tiết menu SSO')).toBeVisible();
    await expect(page.getByText(/UnionDb/)).toBeVisible();
    // Ghi (c) vẫn chặn: 2 form chặn thật.
    await expect(page.getByRole('button', { name: 'Lưu menu' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đồng bộ menu' })).toBeVisible();
  });

  test('/quan-tri/menu: tìm cây theo tên + tìm lưới theo keyword', async ({ page }) => {
    await page.goto('/quan-tri/menu');
    await page.getByTestId('menu-tree-search').fill('Phan loai');
    await expect(page.getByTestId('menu-tree-count')).toContainText('Tìm thấy');
    await expect(page.getByTestId('menu-tree-results')).toContainText('Phan loai lon benh an');
    await page.getByTestId('menu-tab-grid').click();
    await page.getByTestId('menu-grid-search').fill('thuoc');
    await expect(page.getByTestId('menu-grid-count')).toContainText('khớp từ khóa');
    await expect(page.getByTestId('menu-grid-table')).toContainText('Nha thuoc Thuoc Bao tri');
  });

  test('/quan-tri/menu/dong-bo: CIS 69 dòng, sync=0; lọc ShowSync → trống thật', async ({ page }) => {
    await page.goto('/quan-tri/menu/dong-bo');
    await expect(page.getByRole('heading', { name: /Đồng bộ menu giữa các ứng dụng/ })).toBeVisible();
    await expect(page.getByTestId('sync-count')).toContainText('69 menu, đã đồng bộ 0, chưa đồng bộ 69');
    await expect(page.getByTestId('sync-table')).toContainText('Chưa đồng bộ');
    await page.getByTestId('sync-show-sync').check();
    await expect(page.getByTestId('sync-count')).toContainText('đang xem 0 dòng');
  });

  test('/quan-tri/nguoi-dung: 6 user, phân trang + tìm bacsi → 1 dòng', async ({ page }) => {
    await page.goto('/quan-tri/nguoi-dung');
    await expect(page.getByRole('heading', { name: /Người dùng hệ thống/ })).toBeVisible();
    await expect(page.getByTestId('users-count')).toContainText('Tìm thấy 6 người dùng');
    await expect(page.getByTestId('users-table')).toContainText('bacsi');
    await page.getByTestId('users-next').click();
    await expect(page.getByTestId('users-page')).toContainText('Trang 2 / 2');
    await page.getByTestId('users-prev').click();
    await page.getByTestId('users-search').fill('bacsi');
    await expect(page.getByTestId('users-count')).toContainText('Tìm thấy 1 người dùng');
    await expect(page.getByTestId('users-table')).toContainText('Bac si Demo');
  });

  test('/quan-tri/nguoi-dung/chon: chặn với nguyên nhân gốc TopOrganizeId', async ({ page }) => {
    await page.goto('/quan-tri/nguoi-dung/chon');
    await expect(page.getByRole('heading', { name: /Chọn người dùng/ })).toBeVisible();
    await expect(page.getByText('Chưa tải được cây tổ chức / người dùng — thiếu dữ liệu demo')).toBeVisible();
    await expect(page.getByText(/TopOrganizeId/)).toBeVisible();
  });
});
