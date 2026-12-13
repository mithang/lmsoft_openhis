import { expect, test } from '@playwright/test';

/**
 * E2E lịch sử tra cứu gần đây #27 (Sett dot-20 — Recent Patients, lưu cục bộ).
 * - Tra cứu ở #2 -> xuất hiện trong dropdown "Tra cứu gần đây" (tên + mã đã
 *   che 4 ký tự cuối + giờ); tra cứu ở /lich-su-kham -> thêm 1 dòng, mới nhất
 *   lên đầu; localStorage chỉ lưu mã + tên + giờ, không lưu kết quả.
 * - Bấm 1 dòng trong dropdown -> chạy LẠI tra cứu mới: assert BFF
 *   /api/sett/registration được gọi thêm lần nữa (không phải snapshot cũ).
 * - Nút "Xóa lịch sử" -> dropdown trống + localStorage rỗng.
 * - Đăng xuất -> localStorage lịch sử bị xóa (ca sau không thấy tên BN ca trước).
 *
 * LOGIN — ĐÚNG 1 LẦN CHO CẢ FILE (quy tắc cứng sau 3 lần khóa tài khoản):
 * file-level beforeAll login 1 lần qua form UI, lưu storageState vào
 * test-results/dot20-auth.json (gitignore); các describe đã login dùng
 * test.use({ storageState }) — KHÔNG gọi login() trong từng test.
 * Mật khẩu từ env SETT_E2E_PASSWORD (đọc lúc chạy, không ghi vào file/test).
 * Nguồn mật khẩu DUY NHẤT là read-only Sys_UserLogOn.UserPwdPlaintext —
 * KHÔNG lấy từ README (chỉ là placeholder, đã khóa tài khoản 3 lần).
 * KHÔNG test sai mật khẩu. Gặp 1 lần login thất bại thì dừng, không retry.
 *
 * THỨ TỰ BẮT BUỘC — test đăng xuất PHẢI ĐỨNG CUỐI FILE: LogoutButton gọi
 * /api/auth/logout -> destroySession() xóa session IN-MEMORY của cookie
 * trong dot20-auth.json (session dùng chung cho cả file). Mọi test sau
 * đăng xuất đều bị 307 về /login (đã rớt thật 1 lần: test lis mzh timeout
 * 240s vì session chết; worker restart sau timeout mới login lại cho test
 * sau). Không test nào được đứng sau test đăng xuất.
 */

const DEMO_USER = '000000';
const AUTH_FILE = 'test-results/dot20-auth.json';
const RECENT_KEY = 'his-sett-recent-lookups-v1';
const MZH = '2410120860003';
const KH = '10000';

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

async function readRecent(page: import('@playwright/test').Page): Promise<unknown> {
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }, RECENT_KEY);
}

async function openRecentDropdown(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /Tra cứu gần đây/ }).click();
}

test.describe('Sett — lịch sử tra cứu gần đây #27 (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  test('tra cứu ở #2 rồi ở /lich-su-kham: dropdown có 2 dòng, mới nhất lên đầu, mã đã che', async ({ page }) => {
    await page.goto('/tra-cuu-benh-nhan');
    await expect(page.getByTestId('recent-lookups')).toBeVisible();
    await page.getByLabel('Mã tra cứu (kh / mzh / zyh)').fill(MZH);
    await page.getByRole('button', { name: 'Tra cứu bệnh nhân', exact: true }).click();
    await expect(page.getByTestId('patient-lookup-result')).toBeVisible();
    await expect(page.getByTestId('patient-lookup-result')).toContainText('A Binh');
    await expect(page.getByTestId('patient-lookup-result')).toContainText('3');

    // Lịch sử đã ghi 1 dòng: tên thật + mã che (chỉ 4 ký tự cuối) + giờ.
    let recent = (await readRecent(page)) as { code: string; name: string | null; at: string }[];
    expect(recent).toHaveLength(1);
    expect(recent[0].code).toBe(MZH);
    expect(recent[0].name).toBe('A Binh');
    await openRecentDropdown(page);
    const item = page.getByTestId('recent-lookup-item').first();
    await expect(item).toBeVisible();
    await expect(item).toContainText('A Binh');
    await expect(item).toContainText('•••••••••0003');
    await expect(item).not.toContainText(MZH);
    await expect(page.getByTestId('recent-lookups')).toContainText('không lưu lên máy chủ');

    // Sang /lich-su-kham tra cứu kh=10000 -> thêm dòng mới lên đầu.
    await page.goto('/lich-su-kham');
    await page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)').fill(KH);
    await page.getByRole('button', { name: 'Xem lịch sử khám', exact: true }).click();
    await expect(page.getByTestId('visit-timeline-result')).toBeVisible();
    await expect(page.getByTestId('visit-timeline-result')).toContainText('4 lần khám');
    recent = (await readRecent(page)) as { code: string; name: string | null; at: string }[];
    expect(recent).toHaveLength(2);
    expect(recent[0].code).toBe(KH);
    expect(recent[1].code).toBe(MZH);
    await openRecentDropdown(page);
    await expect(page.getByTestId('recent-lookup-item')).toHaveCount(2);
  });

  test('bấm 1 dòng trong dropdown ở #2: gọi LẠI BFF (dữ liệu tươi, không snapshot cũ)', async ({ page }) => {
    await page.goto('/tra-cuu-benh-nhan');
    // Gieo sẵn 1 entry vào localStorage (không tốn thêm lần tra cứu).
    await page.evaluate(
      ({ key, mzh }: { key: string; mzh: string }) =>
        window.localStorage.setItem(
          key,
          JSON.stringify([{ code: mzh, name: 'A Binh', at: new Date().toISOString() }]),
        ),
      { key: RECENT_KEY, mzh: MZH },
    );
    await page.reload();
    await openRecentDropdown(page);
    const item = page.getByTestId('recent-lookup-item').first();
    await expect(item).toBeVisible();
    const code = await item.getAttribute('data-code');
    expect(code).toBe(MZH);

    let registrationCalls = 0;
    page.on('request', (req) => {
      if (req.url().includes('/api/sett/registration?')) registrationCalls += 1;
    });
    await item.click();
    await expect(page.getByTestId('patient-lookup-result')).toBeVisible();
    await expect(page.getByTestId('patient-lookup-result')).toContainText('A Binh');
    // Bấm dòng lịch sử phải gọi lại BFF (ít nhất 1 lần gọi registration mới).
    expect(registrationCalls).toBeGreaterThanOrEqual(1);
    // Ô nhập mã đã điền đúng mã vừa chọn (tra cứu chạy cho đúng BN đó).
    await expect(page.getByLabel('Mã tra cứu (kh / mzh / zyh)')).toHaveValue(MZH);
  });

  test('nút "Xóa lịch sử": dropdown trống + localStorage rỗng', async ({ page }) => {
    await page.goto('/tra-cuu-benh-nhan');
    await page.evaluate(
      ({ key, mzh }: { key: string; mzh: string }) =>
        window.localStorage.setItem(
          key,
          JSON.stringify([{ code: mzh, name: 'A Binh', at: new Date().toISOString() }]),
        ),
      { key: RECENT_KEY, mzh: MZH },
    );
    await page.reload();
    await openRecentDropdown(page);
    await expect(page.getByTestId('recent-lookup-item')).toHaveCount(1);
    await page.getByTestId('recent-lookups-clear').click();
    await expect(page.getByTestId('recent-lookup-item')).toHaveCount(0);
    expect(await readRecent(page)).toBeNull();
  });

  test('/tra-cuu-xet-nghiem: tra cứu mzh 0 dòng vẫn ghi lịch sử (tên null, không bịa tên)', async ({ page }) => {
    await page.goto('/tra-cuu-xet-nghiem');
    await page.getByLabel('Số khám bệnh (mzh)').fill(MZH);
    await page.getByRole('button', { name: 'Tra cứu báo cáo xét nghiệm', exact: true }).click();
    await expect(page.getByTestId('lis-report-result')).toBeVisible();
    const recent = (await readRecent(page)) as { code: string; name: string | null; field?: string; ywlx?: string }[];
    expect(recent).toHaveLength(1);
    expect(recent[0].code).toBe(MZH);
    expect(recent[0].name).toBeNull();
    // LisReportSearch ghi đúng trường đã dùng (mzh) + ywlx đang dùng ('1').
    expect(recent[0].field).toBe('mzh');
    expect(recent[0].ywlx).toBe('1');
    await openRecentDropdown(page);
    await expect(page.getByTestId('recent-lookup-item').first()).toContainText('Không rõ tên');
  });

  test('/tra-cuu-xet-nghiem: bấm dòng lịch sử kh=10000 thì điền đúng ô kh, gọi BFF bằng kh (không ép thành mzh)', async ({ page }) => {
    await page.goto('/tra-cuu-xet-nghiem');
    // Gieo sẵn entry kh (như VisitTimeline đã ghi): bấm lại phải dùng kh.
    await page.evaluate(
      ({ key, kh }: { key: string; kh: string }) =>
        window.localStorage.setItem(
          key,
          JSON.stringify([{ code: kh, name: 'A Binh', at: new Date().toISOString(), field: 'kh', ywlx: '1' }]),
        ),
      { key: RECENT_KEY, kh: KH },
    );
    await page.reload();
    await openRecentDropdown(page);
    const item = page.getByTestId('recent-lookup-item').first();
    await expect(item).toBeVisible();
    const lisUrls: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/sett/lis-report?')) lisUrls.push(req.url());
    });
    await item.click();
    await expect(page.getByTestId('lis-report-result')).toBeVisible();
    // Form điền đúng trường kh, ô mzh vẫn trống (demo 0 báo cáo nên 0 dòng là đúng).
    await expect(page.getByLabel('Số thẻ (kh)')).toHaveValue(KH);
    await expect(page.getByLabel('Số khám bệnh (mzh)')).toHaveValue('');
    // BFF được gọi bằng kh=10000, KHÔNG phải mzh=10000 (sai trường sẽ trả 0 dòng oan).
    expect(lisUrls.length).toBeGreaterThanOrEqual(1);
    expect(lisUrls[0]).toContain('kh=10000');
    expect(lisUrls[0]).not.toContain('mzh=10000');
    // Entry ghi lại vẫn giữ field kh.
    const recent = (await readRecent(page)) as { code: string; field?: string; ywlx?: string }[];
    expect(recent).toHaveLength(1);
    expect(recent[0].code).toBe(KH);
    expect(recent[0].field).toBe('kh');
    expect(recent[0].ywlx).toBe('1');
  });

  // TEST ĐĂNG XUẤT — PHẢI ĐỨNG CUỐI FILE (xem chú thích đầu file): đăng xuất
  // xóa session dùng chung trong dot20-auth.json, mọi test sau đó đều 307
  // về /login. Không thêm test nào sau test này.
  test('đăng xuất: lịch sử tự xóa khỏi máy (ca sau không thấy tên BN ca trước)', async ({ page }) => {
    await page.goto('/tra-cuu-benh-nhan');
    await page.evaluate(
      ({ key, mzh }: { key: string; mzh: string }) =>
        window.localStorage.setItem(
          key,
          JSON.stringify([{ code: mzh, name: 'A Binh', at: new Date().toISOString() }]),
        ),
      { key: RECENT_KEY, mzh: MZH },
    );
    await page.reload();
    expect(await readRecent(page)).not.toBeNull();
    await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
    await expect(page).toHaveURL(/\/login/);
    expect(await readRecent(page)).toBeNull();
  });
});
