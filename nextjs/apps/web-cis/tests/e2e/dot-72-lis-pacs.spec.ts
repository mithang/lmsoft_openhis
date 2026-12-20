import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-72 #89 — tra cứu LIS / PACS thật qua BFF /api/lis-pacs/*
 * (WebAPI.Manage 8016), portal CIS, chạy trên bản production staging
 * (CIS_E2E_BASE_URL, mặc định 127.0.0.1:3522 — xem playwright config override
 * /tmp/dot72-playwright.config.ts: KHÔNG dùng webServer, chỉ dùng server
 * staging đã chạy).
 *
 * LOGIN — ngân sách cả vòng tối đa 2 lần đúng: login ĐÚNG 1 lần duy nhất
 * qua globalSetup (tests/e2e/dot-72.global-setup.ts, POST /api/auth/login,
 * mật khẩu gốc qua env CIS_E2E_PASSWORD, BFF tự MD5 ở server), lưu
 * storageState vào /tmp/dot72-storage.json để TẤT CẢ test trang + script
 * chụp tái dùng, KHÔNG login thêm. Nếu file storageState còn hạn (<25 phút)
 * thì globalSetup tái dùng, không login lại. KHÔNG test sai mật khẩu.
 * LƯU Ý: Playwright tạo browser context (đọc storageState) TRƯỚC khi
 * beforeAll chạy, nên KHÔNG login trong beforeAll — login phải ở globalSetup.
 * HARNESS: Playwright `page.request`/`context.request` KHÔNG tự gắn cookie
 * của browser context — test API đã login gắn header `Cookie` tường minh
 * (xem cis.spec.ts).
 */

const STORAGE_PATH = '/tmp/dot72-storage.json';
const ROUTES = [
  'his-dept',
  'his-doctor',
  'his-diagnose',
  'his-operation',
  'his-patient-info',
  'his-user-dept',
  'lis-dept',
  'lis-doctor',
  'lis-fee-item',
  'pacs-dept',
  'pacs-doc',
] as const;

let sessionCookie = '';

test.describe('dot-72 LIS/PACS — BFF không session', () => {
  test('11 route đều trả 401 khi chưa đăng nhập', async ({ request }) => {
    for (const r of ROUTES) {
      const res = await request.get(`/api/lis-pacs/${r}`);
      expect(res.status(), `/${r} phải 401 khi không session`).toBe(401);
    }
  });
});

test.describe('dot-72 LIS/PACS — login + dữ liệu thật', () => {
  // Cookie session cho test API: đọc từ storageState do globalSetup tạo
  // (KHÔNG login ở đây — xem ghi chú đầu file).
  test.beforeAll(async () => {
    const state = JSON.parse(fs.readFileSync(STORAGE_PATH, 'utf-8')) as {
      cookies?: { name: string; value: string }[];
    };
    const c = state.cookies?.find((x) => x.name === 'ohis_next_session_cis');
    expect(c?.value, 'thiếu cookie ohis_next_session_cis trong /tmp/dot72-storage.json').toBeTruthy();
    sessionCookie = `ohis_next_session_cis=${c!.value}`;
  });

  test.use({ storageState: STORAGE_PATH });

  test('BFF đã login: his-dept total 18, lis-fee-item total 20, pacs-dept total 3', async ({ request }) => {
    const checks: { route: string; total: number }[] = [
      { route: 'his-dept', total: 18 },
      { route: 'his-doctor', total: 14 },
      { route: 'his-patient-info', total: 5 },
      { route: 'his-user-dept', total: 6 },
      { route: 'lis-dept', total: 18 },
      { route: 'lis-doctor', total: 2 },
      { route: 'lis-fee-item', total: 20 },
      { route: 'pacs-dept', total: 3 },
      { route: 'pacs-doc', total: 2 },
    ];
    for (const c of checks) {
      const res = await request.get(`/api/lis-pacs/${c.route}`, { headers: { Cookie: sessionCookie } });
      expect(res.status(), `/${c.route} phải 200`).toBe(200);
      const body = (await res.json()) as { ok: boolean; total: number; count: number };
      expect(body.ok).toBe(true);
      expect(body.total, `/${c.route} total phải ${c.total}`).toBe(c.total);
    }
  });

  test('BFF đã login: his-diagnose tìm mã thật ZYXH20 trả >0 dòng; his-operation total 13470', async ({ request }) => {
    const diag = await request.get('/api/lis-pacs/his-diagnose?keyword=ZYXH20', {
      headers: { Cookie: sessionCookie },
    });
    expect(diag.status()).toBe(200);
    const diagBody = (await diag.json()) as { ok: boolean; total: number };
    expect(diagBody.ok).toBe(true);
    expect(diagBody.total).toBeGreaterThan(0);
    const op = await request.get('/api/lis-pacs/his-operation?pageSize=1', {
      headers: { Cookie: sessionCookie },
    });
    expect(op.status()).toBe(200);
    const opBody = (await op.json()) as { ok: boolean; total: number };
    expect(opBody.ok).toBe(true);
    expect(opBody.total).toBe(13470);
  });

  test('3 trang load 200 + hiện đúng số dòng thật', async ({ page }) => {
    await page.goto('/tra-cuu-lis-pacs/lis-his');
    await expect(page.getByRole('heading', { name: 'Danh mục HIS qua LIS' })).toBeVisible();
    await expect(page.getByTestId('lis-his-total')).toContainText('Tổng 18 dòng');

    await page.goto('/tra-cuu-lis-pacs/lis-tu-dien');
    await expect(page.getByRole('heading', { name: 'Từ điển LIS' })).toBeVisible();
    await expect(page.getByTestId('lis-tu-dien-total')).toContainText('Tổng 18 dòng');

    await page.goto('/tra-cuu-lis-pacs/pacs');
    await expect(page.getByRole('heading', { name: 'Danh mục PACS' })).toBeVisible();
    await expect(page.getByTestId('pacs-total')).toContainText('Tổng 3 dòng');
  });

  test('phân trang hoạt động: sang trang 2 đổi dữ liệu (his-dept 18 dòng, 15/trang)', async ({ page }) => {
    await page.goto('/tra-cuu-lis-pacs/lis-his');
    await expect(page.getByTestId('lis-his-total')).toContainText('Tổng 18 dòng');
    await expect(page.getByTestId('lis-his-pageinfo')).toContainText('Trang 1 / 2');
    const firstPage1 = await page.getByTestId('lis-his-row').first().innerText();
    await expect(page.getByTestId('lis-his-row')).toHaveCount(15);
    await page.getByRole('button', { name: 'Trang sau' }).click();
    await expect(page.getByTestId('lis-his-pageinfo')).toContainText('Trang 2 / 2');
    await expect(page.getByTestId('lis-his-row')).toHaveCount(3);
    const firstPage2 = await page.getByTestId('lis-his-row').first().innerText();
    expect(firstPage2).not.toBe(firstPage1);
    await page.getByRole('button', { name: 'Trang trước' }).click();
    await expect(page.getByTestId('lis-his-pageinfo')).toContainText('Trang 1 / 2');
  });

  test('tìm kiếm: chẩn đoán ZYXH20 có dòng; từ khóa không có kết quả hiện trạng thái empty', async ({ page }) => {
    await page.goto('/tra-cuu-lis-pacs/lis-his');
    await page.getByTestId('lis-his-tab-his-diagnose').click();
    await page.getByLabel('Từ khóa tìm kiếm').fill('ZYXH20');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(page.getByTestId('lis-his-total')).toContainText('khớp từ khóa “ZYXH20”');
    await expect(page.getByTestId('lis-his-row').first()).toBeVisible();

    await page.getByLabel('Từ khóa tìm kiếm').fill('ZZZZ-KHONG-CO-KET-QUA');
    await page.getByRole('button', { name: 'Tìm', exact: true }).click();
    await expect(page.getByTestId('lis-his-empty')).toBeVisible();
    await expect(page.getByTestId('lis-his-empty')).toContainText('Không tìm thấy dòng nào');
  });

  test('tab PACS + tab từ điển LIS chuyển bảng đúng', async ({ page }) => {
    await page.goto('/tra-cuu-lis-pacs/pacs');
    await page.getByTestId('pacs-tab-pacs-doc').click();
    await expect(page.getByTestId('pacs-total')).toContainText('Tổng 2 dòng');

    await page.goto('/tra-cuu-lis-pacs/lis-tu-dien');
    await page.getByTestId('lis-tu-dien-tab-lis-fee-item').click();
    await expect(page.getByTestId('lis-tu-dien-total')).toContainText('Tổng 20 dòng');
    await expect(page.getByTestId('lis-tu-dien-row')).toHaveCount(15);
  });
});
