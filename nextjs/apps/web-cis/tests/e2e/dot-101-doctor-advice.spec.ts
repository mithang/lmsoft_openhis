import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-101 #96 — y lệnh nội trú qua BFF /api/cis/y-lenh-noi-tru
 * ← WebAPI.Manage 8016 `GetDoctorAdviceRecore` (app-token His.NextJS),
 * portal CIS, chạy trên bản production staging (PDS_E2E_BASE_URL, mặc định
 * 127.0.0.1:3630 — xem playwright config override
 * /tmp/dot101-playwright.config.ts: KHÔNG dùng webServer, chỉ dùng server
 * staging đã chạy).
 *
 * LOGIN — ngân sách build+E2E tối đa 2 lần đúng 000000: login ĐÚNG 1 lần
 * duy nhất qua globalSetup (tests/e2e/dot-101.global-setup.ts,
 * POST /api/auth/login, mật khẩu gốc qua env CIS_E2E_PASSWORD, BFF tự MD5
 * ở server), lưu storageState vào /tmp/dot101-storage.json để TẤT CẢ test
 * trang + script chụp tái dùng, KHÔNG login thêm ở đây. 1 lần đúng còn lại
 * dành cho hồi quy UALogin adopt (script riêng). KHÔNG test sai mật khẩu.
 * HARNESS: Playwright `page.request`/`context.request` KHÔNG tự gắn cookie
 * của browser context — test API đã login gắn header `Cookie` tường minh.
 */

const STORAGE_PATH = '/tmp/dot101-storage.json';

let sessionCookie = '';

// Tải VM thường >4 (LOOP-1000 K116 chạy song song + staging): goto 1 trang
// mất tới ~30s (xem trace test :112) nên timeout mặc định 60s của config
// không đủ cho test trang — nới lên 180s, action 30s. Không phải lỗi app.
test.setTimeout(180_000);
test.use({ actionTimeout: 30_000 });

test.describe('dot-101 #96 — BFF không session', () => {
  test('route y-lenh-noi-tru trả 401 khi chưa đăng nhập', async ({ request }) => {
    const r = await request.get('/api/cis/y-lenh-noi-tru?zyh=01000&yzlx=cq');
    expect(r.status(), 'y-lenh-noi-tru phải 401 khi không session').toBe(401);
  });

  test('trang y lệnh chưa login → thấy trang login (middleware REWRITE, URL giữ nguyên)', async ({
    page,
  }) => {
    await page.goto('/danh-sach-noi-tru/y-lenh');
    await expect(page.getByRole('heading', { name: /CIS — Khám chữa bệnh ngoại trú/i })).toBeVisible();
  });
});

test.describe('dot-101 #96 — login + dữ liệu thật', () => {
  // Cookie session cho test API: đọc từ storageState do globalSetup tạo
  // (KHÔNG login ở đây — xem ghi chú đầu file).
  test.beforeAll(async () => {
    const state = JSON.parse(fs.readFileSync(STORAGE_PATH, 'utf-8')) as {
      cookies?: { name: string; value: string }[];
    };
    const c = state.cookies?.find((x) => x.name === 'ohis_next_session_cis');
    expect(c?.value, 'thiếu cookie ohis_next_session_cis trong /tmp/dot101-storage.json').toBeTruthy();
    sessionCookie = `ohis_next_session_cis=${c!.value}`;
  });

  test.use({ storageState: STORAGE_PATH });

  test('BFF đã login: cq zyh 01000 → 4 dòng thật, đều Yzzt=4 Dừng', async ({ request }) => {
    const res = await request.get('/api/cis/y-lenh-noi-tru?zyh=01000&yzlx=cq', {
      headers: { Cookie: sessionCookie },
    });
    expect(res.status()).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      yzlx: string;
      data: Record<string, unknown>[];
      total: number;
    };
    expect(body.ok).toBe(true);
    expect(body.yzlx).toBe('cq');
    expect(body.total).toBe(4);
    expect(body.data).toHaveLength(4);
    expect(body.data[0]?.Yzmc).toBe('藿香正气软胶囊');
    expect(body.data[0]?.Yzjl).toBe('1粒');
    expect(body.data[0]?.Yfmc).toBe('Uong');
    expect(body.data[0]?.Yzpcmc).toBe('QD');
    expect(body.data[0]?.Ysmc).toBe('Quan tri vien');
    expect(body.data[0]?.Yzzt).toBe(4);
    expect(body.data.every((r) => r.Yzlb === 'Dài hạn')).toBe(true);
  });

  test('BFF đã login: ls/dr/zx → 200 + rỗng thật; lọc yzzt=0 → 0 dòng, yzzt=4 → 4 dòng', async ({
    request,
  }) => {
    for (const yzlx of ['ls', 'dr', 'zx']) {
      const res = await request.get(`/api/cis/y-lenh-noi-tru?zyh=01000&yzlx=${yzlx}`, {
        headers: { Cookie: sessionCookie },
      });
      expect(res.status()).toBe(200);
      const body = (await res.json()) as { ok: boolean; total: number; data: unknown[] };
      expect(body.ok).toBe(true);
      expect(body.total, `tab ${yzlx} demo phải rỗng thật`).toBe(0);
      expect(body.data).toEqual([]);
    }
    const f0 = await request.get('/api/cis/y-lenh-noi-tru?zyh=01000&yzlx=cq&yzzt=0', {
      headers: { Cookie: sessionCookie },
    });
    expect(((await f0.json()) as { total: number }).total).toBe(0);
    const f4 = await request.get('/api/cis/y-lenh-noi-tru?zyh=01000&yzlx=cq&yzzt=4', {
      headers: { Cookie: sessionCookie },
    });
    expect(((await f4.json()) as { total: number }).total).toBe(4);
  });

  test('BFF đã login: thiếu zyh / yzlx lạ → 400', async ({ request }) => {
    const noZyh = await request.get('/api/cis/y-lenh-noi-tru?yzlx=cq', {
      headers: { Cookie: sessionCookie },
    });
    expect(noZyh.status()).toBe(400);
    const badYzlx = await request.get('/api/cis/y-lenh-noi-tru?zyh=01000&yzlx=xx', {
      headers: { Cookie: sessionCookie },
    });
    expect(badYzlx.status()).toBe(400);
  });

  test('trang y lệnh: tra zyh 01000 → thấy 4 dòng thật tab Dài hạn', async ({ page }) => {
    await page.goto('/danh-sach-noi-tru/y-lenh');
    await expect(page.getByRole('heading', { name: 'Y lệnh nội trú' })).toBeVisible();
    await page.getByTestId('doctor-advice-zyh').fill('01000');
    await page.getByRole('button', { name: 'Tra cứu', exact: true }).click();
    await expect(page.getByTestId('doctor-advice-row')).toHaveCount(4);
    await expect(page.getByTestId('doctor-advice-count')).toContainText('4 y lệnh dài hạn');
    await expect(page.getByText('藿香正气软胶囊')).toBeVisible();
    await expect(page.getByText('健胃消食片/成人').first()).toBeVisible();
    // Cả 4 dòng đều Dừng (demo thật) — lọc trong bảng, không dính <option> "Dừng" của select lọc.
    await expect(page.getByTestId('doctor-advice-row').filter({ hasText: 'Dừng' })).toHaveCount(4);
  });

  test('trang y lệnh: 3 tab còn lại rỗng thật; lọc trạng thái Chờ duyệt → 0 dòng', async ({
    page,
  }) => {
    await page.goto('/danh-sach-noi-tru/y-lenh');
    await page.getByTestId('doctor-advice-zyh').fill('01000');
    await page.getByRole('button', { name: 'Tra cứu', exact: true }).click();
    await expect(page.getByTestId('doctor-advice-row')).toHaveCount(4);
    for (const tab of ['ls', 'dr', 'zx']) {
      await page.getByTestId(`doctor-advice-tab-${tab}`).click();
      await expect(page.getByTestId('doctor-advice-empty')).toBeVisible();
      await expect(page.getByTestId('doctor-advice-row')).toHaveCount(0);
    }
    await page.getByTestId('doctor-advice-tab-cq').click();
    await expect(page.getByTestId('doctor-advice-row')).toHaveCount(4);
    await page.getByTestId('doctor-advice-status-filter').selectOption('0');
    await expect(page.getByTestId('doctor-advice-empty')).toBeVisible();
    await page.getByTestId('doctor-advice-status-filter').selectOption('4');
    await expect(page.getByTestId('doctor-advice-row')).toHaveCount(4);
  });
});
