import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-76 — 2 trang tra cứu CIS.API thật qua BFF /api/cis/*
 * (CIS.API 5334, token GUID tài khoản dịch vụ svc-nextjs), portal CIS,
 * chạy trên bản production staging (CIS_E2E_BASE_URL, mặc định
 * 127.0.0.1:3525 — xem playwright config override
 * /tmp/dot76-playwright.config.ts: KHÔNG dùng webServer, chỉ dùng server
 * staging đã chạy).
 *
 * LOGIN — ngân sách build+E2E tối đa 1 lần đúng 000000: login ĐÚNG 1 lần
 * duy nhất qua globalSetup (tests/e2e/dot-76.global-setup.ts,
 * POST /api/auth/login, mật khẩu gốc qua env CIS_E2E_PASSWORD, BFF tự MD5
 * ở server), lưu storageState vào /tmp/dot76-storage.json để TẤT CẢ test
 * trang + script chụp tái dùng, KHÔNG login thêm. KHÔNG test sai mật khẩu.
 * HARNESS: Playwright `page.request`/`context.request` KHÔNG tự gắn cookie
 * của browser context — test API đã login gắn header `Cookie` tường minh.
 */

const STORAGE_PATH = '/tmp/dot76-storage.json';

let sessionCookie = '';

test.describe('dot-76 CIS — BFF không session', () => {
  test('2 route đều trả 401 khi chưa đăng nhập', async ({ request }) => {
    const t = await request.get('/api/cis/treatment-info?mzh=2410221410001');
    expect(t.status(), 'treatment-info phải 401 khi không session').toBe(401);
    const i = await request.get('/api/cis/inpatient-info?zyh=01000&xm=A%20Binh');
    expect(i.status(), 'inpatient-info phải 401 khi không session').toBe(401);
  });
});

test.describe('dot-76 CIS — login + dữ liệu thật', () => {
  // Cookie session cho test API: đọc từ storageState do globalSetup tạo
  // (KHÔNG login ở đây — xem ghi chú đầu file).
  test.beforeAll(async () => {
    const state = JSON.parse(fs.readFileSync(STORAGE_PATH, 'utf-8')) as {
      cookies?: { name: string; value: string }[];
    };
    const c = state.cookies?.find((x) => x.name === 'ohis_next_session_cis');
    expect(c?.value, 'thiếu cookie ohis_next_session_cis trong /tmp/dot76-storage.json').toBeTruthy();
    sessionCookie = `ohis_next_session_cis=${c!.value}`;
  });

  test.use({ storageState: STORAGE_PATH });

  test('BFF đã login: E4 mzh demo → 1 dòng thật, không có zjh', async ({ request }) => {
    const res = await request.get('/api/cis/treatment-info?mzh=2410221410001', {
      headers: { Cookie: sessionCookie },
    });
    expect(res.status()).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      found: boolean;
      data: Record<string, unknown>[];
    };
    expect(body.ok).toBe(true);
    expect(body.found).toBe(true);
    expect(body.data).toHaveLength(1);
    expect(body.data[0]?.xm).toBe('A Binh');
    expect(body.data[0]?.ghksmc).toBe('Khoa Noi');
    expect(body.data[0]?.brxzmc).toBe('Tu chi tra');
    expect('zjh' in (body.data[0] ?? {}), 'zjh không được lọt ra browser').toBe(false);
    expect('kh' in (body.data[0] ?? {}), 'kh không được lọt ra browser').toBe(false);
  });

  test('BFF đã login: E5 zyh+xm demo → 1 BN thật, không có sfzh; xm sai → không tìm thấy', async ({
    request,
  }) => {
    const res = await request.get('/api/cis/inpatient-info?zyh=01000&xm=A%20Binh', {
      headers: { Cookie: sessionCookie },
    });
    expect(res.status()).toBe(200);
    const body = (await res.json()) as { ok: boolean; found: boolean; data: Record<string, unknown> | null };
    expect(body.ok).toBe(true);
    expect(body.found).toBe(true);
    expect(body.data?.xm).toBe('A Binh');
    expect(body.data?.zyh).toBe('01000');
    expect(body.data?.BedCode).toBe('0537');
    expect('sfzh' in (body.data ?? {}), 'sfzh không được lọt ra browser').toBe(false);
    expect('cardno' in (body.data ?? {}), 'cardno không được lọt ra browser').toBe(false);

    const wrong = await request.get('/api/cis/inpatient-info?zyh=01000&xm=Sai%20Ten', {
      headers: { Cookie: sessionCookie },
    });
    expect(wrong.status()).toBe(200);
    const wrongBody = (await wrong.json()) as { ok: boolean; found: boolean; data: unknown };
    expect(wrongBody.ok).toBe(true);
    expect(wrongBody.found).toBe(false);
    expect(wrongBody.data).toBeNull();
  });

  test('BFF đã login: thiếu tham số → 400', async ({ request }) => {
    const t = await request.get('/api/cis/treatment-info', { headers: { Cookie: sessionCookie } });
    expect(t.status()).toBe(400);
    const i = await request.get('/api/cis/inpatient-info?zyh=01000', { headers: { Cookie: sessionCookie } });
    expect(i.status()).toBe(400);
  });

  test('trang điều trị ngoại trú: tra mzh demo → thấy 1 lượt khám thật', async ({ page }) => {
    await page.goto('/tra-cuu-ngoai-tru/dieu-tri');
    await expect(page.getByRole('heading', { name: 'Thông tin điều trị ngoại trú' })).toBeVisible();
    await page.getByTestId('treatment-search-mzh').fill('2410221410001');
    await page.getByRole('button', { name: 'Tra cứu', exact: true }).click();
    await expect(page.getByTestId('treatment-search-name')).toContainText('A Binh');
    await expect(page.getByTestId('treatment-search-name')).toContainText('2410221410001');
    await expect(page.getByTestId('treatment-search-mzh-value')).toContainText('2410221410001');
    await expect(page.getByText('Khoa Noi')).toBeVisible();
  });

  test('trang nội trú: tra zyh+xm demo → thấy 1 BN; xm sai → không tìm thấy', async ({ page }) => {
    await page.goto('/danh-sach-noi-tru/thong-tin-co-ban');
    await expect(page.getByRole('heading', { name: 'Thông tin cơ bản nội trú' })).toBeVisible();
    await page.getByTestId('inpatient-search-zyh').fill('01000');
    await page.getByTestId('inpatient-search-xm').fill('A Binh');
    await page.getByRole('button', { name: 'Tra cứu', exact: true }).click();
    await expect(page.getByTestId('inpatient-search-name')).toContainText('A Binh');
    await expect(page.getByTestId('inpatient-search-zyh-value')).toContainText('01000');
    await expect(page.getByTestId('inpatient-search-bed-value')).toContainText('0537');

    await page.getByTestId('inpatient-search-xm').fill('Sai Ten');
    await page.getByRole('button', { name: 'Tra cứu', exact: true }).click();
    await expect(page.getByTestId('inpatient-search-empty')).toBeVisible();
    await expect(page.getByTestId('inpatient-search-empty')).toContainText('Không tìm thấy');
  });
});
