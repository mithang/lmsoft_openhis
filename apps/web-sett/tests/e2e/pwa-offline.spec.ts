import { expect, test } from '@playwright/test';

/**
 * E2E #30 — PWA offline: cài đặt + xem trang tĩnh + snapshot hàng đợi (dot-26).
 *
 * LOGIN — ĐÚNG 1 LẦN CHO CẢ FILE (quy tắc cứng sau 3 lần khóa tài khoản):
 * file-level beforeAll login 1 lần qua form UI, lưu storageState vào
 * test-results/dot26-auth.json (gitignore); các describe đã login dùng
 * test.use({ storageState }) — KHÔNG gọi login() trong từng test.
 * Mật khẩu từ env SETT_E2E_PASSWORD (đọc lúc chạy, không ghi vào file/test).
 * Nguồn mật khẩu DUY NHẤT là read-only Sys_UserLogOn.UserPwdPlaintext —
 * KHÔNG lấy từ README (chỉ là placeholder, đã khóa tài khoản 3 lần).
 * KHÔNG test sai mật khẩu. Gặp 1 lần login thất bại thì dừng, không retry.
 * File này KHÔNG có test đăng xuất nên session dùng chung không bị hủy.
 *
 * LƯU Ý middleware: /manifest.webmanifest, /sw.js, /offline khi CHƯA login bị
 * rewrite sang /login — nên các test đọc manifest/SW phải dùng context ĐÃ
 * login (storageState), không dùng request fixture trần. Xem báo cáo vòng.
 */

const DEMO_USER = '000000';
const AUTH_FILE = 'test-results/dot26-auth.json';
const QUEUE_SNAPSHOT_KEY = 'sett-queue-snapshot-v1';
const OPS_SNAPSHOT_KEY = 'sett-ops-snapshot-v1';

test.beforeAll(async ({ browser }) => {
  const password = process.env.SETT_E2E_PASSWORD;
  test.skip(!password, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
  const context = await browser.newContext({ storageState: undefined });
  const page = await context.newPage();
  await page.goto('/login');
  await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
  await page.getByLabel('Mật khẩu').fill(password!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
  await context.storageState({ path: AUTH_FILE });
  await context.close();
});

test.describe('Sett — #30 PWA: manifest + service worker (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  test('manifest trả 200 + JSON hợp lệ + icons tồn tại', async ({ page }) => {
    // page.request (APIRequestContext) KHÔNG gửi cookie session Secure qua
    // HTTP (trace chứng minh cookies: []) nên middleware rewrite sang /login —
    // đó là giới hạn của harness, không phải lỗi app: trình duyệt thật gửi
    // cookie bình thường. Dùng fetch() trong trang (đúng hành vi trình duyệt).
    await page.goto('/');
    const manifest = await page.evaluate(async () => {
      const res = await fetch('/manifest.webmanifest');
      if (!res.ok) throw new Error(`manifest HTTP ${res.status}`);
      return (await res.json()) as {
        name?: string;
        short_name?: string;
        display?: string;
        icons?: { src: string; sizes: string }[];
      };
    });
    expect(manifest.name).toContain('Sett');
    expect(manifest.short_name).toBe('Sett');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons?.length).toBeGreaterThanOrEqual(2);
    for (const icon of manifest.icons ?? []) {
      const check = await page.evaluate(async (src: string) => {
        const res = await fetch(src);
        return { status: res.status, type: res.headers.get('content-type') };
      }, icon.src);
      expect(check.status).toBe(200);
      expect(check.type).toContain('image/png');
    }
  });

  test('sw.js trả 200 + là JavaScript + có luật KHÔNG cache /api/*', async ({ page }) => {
    await page.goto('/');
    const sw = await page.evaluate(async () => {
      const res = await fetch('/sw.js');
      return {
        status: res.status,
        type: res.headers.get('content-type'),
        body: await res.text(),
      };
    });
    expect(sw.status).toBe(200);
    expect(sw.type).toContain('javascript');
    expect(sw.body).toContain("indexOf('/api/')");
    expect(sw.body).toContain('/huong-dan');
    expect(sw.body).toContain('/so-tay-nhan-vien');
    expect(sw.body).toContain('/thong-bao');
  });

  test('service worker đăng ký và active sau khi mở trang tổng quan', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
    await page.waitForFunction(
      async () => {
        if (!('serviceWorker' in navigator)) return false;
        const reg = await navigator.serviceWorker.getRegistration();
        return !!reg && !!reg.active;
      },
      undefined,
      { timeout: 30_000 },
    );
  });
});

test.describe('Sett — #30 trang /offline (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  test('hiện giải thích mất mạng + mục xem được offline + nút thử lại', async ({ page }) => {
    await page.goto('/offline');
    const offline = page.getByTestId('offline-page');
    await expect(offline).toBeVisible();
    await expect(offline).toContainText('Bạn đang ngoại tuyến');
    await expect(offline).toContainText('Không có mạng.');
    await expect(offline).toContainText('Xem được khi mất mạng');
    await expect(offline).toContainText('Cần có mạng mới xem được');
    await expect(offline).toContainText('dữ liệu cá nhân nên không lưu offline');
    await expect(page.getByRole('button', { name: 'Thử kết nối lại' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Về trang tổng quan' })).toBeVisible();
  });

  test('không tràn ngang ở /offline (desktop)', async ({ page }) => {
    await page.goto('/offline');
    await expect(page.getByTestId('offline-page')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});

test.describe('Sett — #30 trang tĩnh xem được khi offline (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  test('huong-dan + so-tay-nhan-vien + thong-bao load được sau khi tắt mạng', async ({ page }) => {
    // Mở từng trang lúc còn mạng để service worker cache document.
    await page.goto('/huong-dan');
    await expect(page.getByTestId('patient-guide')).toBeVisible();
    await page.goto('/so-tay-nhan-vien');
    await expect(page.getByTestId('staff-handbook')).toBeVisible();
    await page.goto('/thong-bao');
    await expect(page.getByTestId('hospital-notices')).toBeVisible();

    // Tắt mạng ở tầng trình duyệt rồi tải lại từng trang — SW phải trả bản cache.
    await page.context().setOffline(true);
    try {
      await page.goto('/huong-dan');
      await expect(page.getByTestId('patient-guide')).toBeVisible();
      await page.goto('/so-tay-nhan-vien');
      await expect(page.getByTestId('staff-handbook')).toBeVisible();
      await page.goto('/thong-bao');
      await expect(page.getByTestId('hospital-notices')).toBeVisible();
    } finally {
      await page.context().setOffline(false);
    }
  });
});

test.describe('Sett — #30 snapshot hàng đợi + dashboard khi mất BFF (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  test('bảng hàng đợi: mất BFF thì hiện snapshot kèm giờ + vẫn thấy dòng đã tải', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/hang-doi-kham');
    await expect(page.getByTestId('queue-row').first()).toBeVisible();
    const saved = await page.evaluate(
      (key) => window.localStorage.getItem(key),
      QUEUE_SNAPSHOT_KEY,
    );
    expect(saved).not.toBeNull();

    // Mô phỏng mất mạng ở tầng BFF: chặn mọi gọi /api/sett/registration.
    await page.route('**/api/sett/registration*', (route) => route.abort());
    try {
      await page.getByRole('button', { name: 'Làm mới ngay' }).click();
      const banner = page.getByTestId('queue-offline-banner');
      await expect(banner).toBeVisible();
      await expect(banner).toContainText('Bạn đang ngoại tuyến');
      await expect(banner).toContainText('Dữ liệu lúc');
      await expect(banner).toContainText('chưa cập nhật — kiểm tra lại khi có mạng.');
      // Dòng đã tải vẫn hiện (không phải trang lỗi trống).
      await expect(page.getByTestId('queue-row').first()).toBeVisible();
      await page.screenshot({ path: 'shots/dot-26/desktop/02-hang-doi-kham-offline.png' });
    } finally {
      await page.unroute('**/api/sett/registration*');
    }

    // Có mạng lại: bấm làm mới thì banner biến mất (dữ liệu tươi).
    await page.getByRole('button', { name: 'Làm mới ngay' }).click();
    await expect(page.getByTestId('queue-offline-banner')).toHaveCount(0);
  });

  test('dashboard: mất BFF thì hiện snapshot kèm giờ + KPI snapshot', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/dashboard-van-hanh');
    await expect(page.getByTestId('ops-dashboard')).toBeVisible();
    await expect(page.getByTestId('ops-dashboard-limits')).toBeVisible();
    const saved = await page.evaluate((key) => window.localStorage.getItem(key), OPS_SNAPSHOT_KEY);
    expect(saved).not.toBeNull();

    await page.route('**/api/sett/**', (route) => route.abort());
    try {
      await page.getByRole('button', { name: 'Cập nhật ngay' }).click();
      const banner = page.getByTestId('ops-offline-banner');
      await expect(banner).toBeVisible();
      await expect(banner).toContainText('Bạn đang ngoại tuyến');
      await expect(banner).toContainText('Dữ liệu lúc');
      await expect(banner).toContainText('chưa cập nhật — kiểm tra lại khi có mạng.');
      // KPI snapshot vẫn hiện (không phải trang lỗi trống).
      await expect(page.getByTestId('ops-dashboard')).toContainText('Ca đang chờ khám');
      await page.screenshot({ path: 'shots/dot-26/desktop/04-dashboard-van-hanh-offline.png' });
    } finally {
      await page.unroute('**/api/sett/**');
    }

    await page.getByRole('button', { name: 'Cập nhật ngay' }).click();
    await expect(page.getByTestId('ops-offline-banner')).toHaveCount(0);
  });
});

test.describe('Sett — #30 chụp ảnh dot-26 (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  const pages: { name: string; url: string; testId: string }[] = [
    { name: '00-offline', url: '/offline', testId: 'offline-page' },
    { name: '01-hang-doi-kham', url: '/hang-doi-kham', testId: 'queue-board' },
    { name: '03-dashboard-van-hanh', url: '/dashboard-van-hanh', testId: 'ops-dashboard' },
    { name: '05-huong-dan', url: '/huong-dan', testId: 'patient-guide' },
    { name: '06-so-tay-nhan-vien', url: '/so-tay-nhan-vien', testId: 'staff-handbook' },
    { name: '07-thong-bao', url: '/thong-bao', testId: 'hospital-notices' },
  ];

  for (const viewport of [
    { label: 'desktop', width: 1440, height: 900 },
    { label: 'mobile', width: 390, height: 844 },
  ]) {
    test(`ảnh ${viewport.label} 6 trang, tràn ngang 0px`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      for (const p of pages) {
        await page.goto(p.url);
        await expect(page.getByTestId(p.testId)).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBe(0);
        await page.screenshot({ path: `shots/dot-26/${viewport.label}/${p.name}.png`, fullPage: true });
      }
    });
  }
});
