import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-74 — Bảng tin ca trực / bàn giao ca #74 (web-sett).
 *
 * Dữ liệu thật đã biết (probe live dot-74, /tmp/dot74-probe/):
 * - Y009 lịch trực hôm nay 2026-12-13 / 7 ngày tới / khoảng 2024 / không
 *   lọc ngày: đều 40004, 0 dòng. DB mz_ghpb_schedule còn 206 dòng zt=1
 *   toàn 2024-10-12 → 2024-11-21 nhưng code gốc hard-filter
 *   OutDate >= DateTime.Now nên API không bao giờ trả dòng 2024.
 * - InHosPatientQuery paradata rỗng -> 10000, đúng 1 dòng: zyh 01000,
 *   xm 阿炳 (còn tiếng Trung, hiện thô + nhãn "tên gốc"), kh 10000,
 *   bqmc "Khu 1 Khoa Noi", cw 01, ryrq 2024-10-16 16:28:56, cyrq
 *   2024-10-24 00:00:00, zyts 8, zybz "3", brxzmc "Tu chi tra", nl "25岁".
 *   DB zy_brjbxx zt=1: còn đang nằm (cyrq NULL) = 0 -> nhóm "Đang nằm"
 *   rỗng thật, nhóm "Đã ra viện" 1 dòng. Tách theo cyrq, không theo zybz.
 * - Thông báo #86: Msg_NoticeQueue demo 0 dòng, NoticeQuery + GetNoticeInfo
 *   đều 40004 — DỪNG (quyết dot-64), không gọi BFF nào.
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (tests/e2e/.auth/dot74-auth.json — KHÔNG dùng
 * test-results/ vì Playwright xóa thư mục đó mỗi lần chạy test, bài học
 * dot-30). Chạy lại spec / script chụp ảnh thì tái dùng phiên đã lưu
 * (guard theo kích thước file) — 0 login thêm. Không test sai mật khẩu.
 * BÀI HỌC dot-41/dot-42 (login PHẢI chạy đúng baseURL staging vòng):
 * session BFF là in-memory theo process nên auth chỉ dùng được trên đúng
 * cổng staging của vòng — chạy spec với
 * SETT_E2E_BASE_URL=http://127.0.0.1:3524, KHÔNG login nhầm trên 3521.
 * BÀI HỌC dot-30/dot-42 (fill-before-hydrate): chờ heading login hiện,
 * fill, verify input_value() cả 2 ô, fill lại tối đa 3 lần, mới click.
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'tests/e2e/.auth/dot74-auth.json';

async function fillLogin(page: import('@playwright/test').Page, password: string) {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password);
    const user = await page.getByLabel('Tên đăng nhập').inputValue();
    const pass = await page.getByLabel('Mật khẩu').inputValue();
    if (user === DEMO_USER && pass === password) return;
  }
  throw new Error('Không fill được form login sau 3 lần (input_value không khớp)');
}

test.describe.serial('Sett dot-74 — Bảng tin ca trực / bàn giao ca #74', () => {
  test.use({ storageState: AUTH_STATE });
  test.setTimeout(180_000);

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('tests/e2e/.auth', { recursive: true });
    // Tái dùng phiên đã lưu (chạy lại spec / script chụp ảnh) — 0 login thêm.
    if (fs.existsSync(AUTH_STATE) && fs.statSync(AUTH_STATE).size > 100) return;
    const password = process.env.SETT_E2E_PASSWORD;
    if (!password) {
      fs.writeFileSync(AUTH_STATE, JSON.stringify({ cookies: [], origins: [] }));
      return;
    }
    // test.use({ storageState }) ở cấp describe cũng áp lên beforeAll: phải
    // ghi đè storageState: undefined ở đây, nếu không newContext() đọc file
    // auth chưa tồn tại và fail trước cả login (bài học dot-12).
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await fillLogin(page, password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible({
      timeout: 120_000,
    });
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('chưa đăng nhập vào /ca-truc-hom-nay thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/ca-truc-hom-nay');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible({
      timeout: 120_000,
    });
    await ctx.close();
  });

  test('bảng tin ca trực: 3 mục I-PASS hiện đủ, lịch trực rỗng thật, thông báo rỗng thật', async ({ page }) => {
    await page.goto('/ca-truc-hom-nay');
    const board = page.getByTestId('shift-handover-board');
    await expect(board).toBeVisible({ timeout: 120_000 });
    await expect(page.getByRole('heading', { name: /Bảng tin ca trực \/ Bàn giao ca/ })).toBeVisible();

    // I — Lịch trực hôm nay: rỗng thật + ghi rõ lý do (206 lịch 10–11/2024 đã qua).
    // Ngày hiển thị phải là hôm nay theo giờ VN (Asia/Ho_Chi_Minh), không phải ngày UTC của máy chủ.
    const vnToday = new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date());
    const schedule = page.getByTestId('handover-schedule');
    await expect(schedule.getByText(`Lịch trực ngày ${vnToday} — không có lịch trực nào`)).toBeVisible({
      timeout: 120_000,
    });
    await expect(schedule.getByText(/206 lịch trực demo toàn tháng 10–11\/2024, đã qua/)).toBeVisible();
    await expect(schedule.getByText(/Không có lịch trực hôm nay/)).toBeVisible();

    // S — Thông báo hệ thống: rỗng thật, không gọi BFF, link sang /thong-bao (trang tĩnh #32).
    const notices = page.getByTestId('handover-notices');
    await expect(notices.getByText('Chưa có thông báo hệ thống nào')).toBeVisible();
    await expect(notices.getByText(/Msg_NoticeQueue trên demo đang trống/)).toBeVisible();
    await expect(notices.getByText(/trang đó là tin mẫu, không phải dữ liệu thật/)).toBeVisible();
    await expect(notices.getByRole('link', { name: /Thông báo bệnh viện/ })).toHaveAttribute('href', '/thong-bao');
  });

  test('P — bệnh nhân nội trú: đang nằm 0 (rỗng thật), đã ra viện 1 dòng thật zyh 01000', async ({ page }) => {
    await page.goto('/ca-truc-hom-nay');
    const board = page.getByTestId('shift-handover-board');
    await expect(board).toBeVisible({ timeout: 120_000 });
    const patients = page.getByTestId('handover-patients');
    // Ghi rõ chưa lọc được "khoa mình" (session không có dept).
    await expect(patients.getByText(/chưa lọc được “khoa mình”/)).toBeVisible();
    await expect(patients.getByText(/không giả vờ đã lọc theo khoa/)).toBeVisible();

    const inGroup = page.getByTestId('handover-in');
    await expect(inGroup.getByRole('heading', { name: /Đang nằm \(0\)/ })).toBeVisible({ timeout: 120_000 });
    await expect(inGroup.getByText(/Demo không còn bệnh nhân nào đang nằm/)).toBeVisible();
    await expect(inGroup.locator('tbody tr')).toHaveCount(0);

    const outGroup = page.getByTestId('handover-discharged');
    await expect(outGroup.getByRole('heading', { name: /Đã ra viện gần đây \(1\)/ })).toBeVisible();
    await expect(outGroup.locator('tbody tr')).toHaveCount(1);
    const row = outGroup.locator('tbody tr').first();
    await expect(row.getByRole('link', { name: '阿炳' })).toBeVisible();
    await expect(row.getByText('01000')).toBeVisible();
    await expect(row.getByText(/16\/10\/2024/)).toBeVisible();
    await expect(row.getByText('24/10/2024')).toBeVisible();
    await expect(row.getByText('8 ngày')).toBeVisible();
    await expect(row.getByText('Khu 1 Khoa Noi')).toBeVisible();
    await expect(row.getByText(/Giường 01/)).toBeVisible();
    await expect(row.getByText('Tu chi tra')).toBeVisible();
    await expect(row.getByText(/tên gốc — chưa dịch/)).toBeVisible();
    await expect(patients.getByText(/Tổng 1 bệnh nhân nội trú trong dữ liệu, 0 đang nằm, 1 đã ra viện/)).toBeVisible();
  });

  test('S — cuối trang: panel chặn thật (viết/nhắn bàn giao là ghi, chờ quyết #1; không AI)', async ({ page }) => {
    await page.goto('/ca-truc-hom-nay');
    const board = page.getByTestId('shift-handover-board');
    await expect(board).toBeVisible({ timeout: 120_000 });
    const blocked = page.getByTestId('handover-blocked');
    await expect(blocked.getByText(/Viết bàn giao và nhắn tin bàn giao là hành động ghi/)).toBeVisible();
    await expect(blocked.getByText(/Không có AI tóm tắt ca trực/)).toBeVisible();
    await expect(blocked.getByText(/không có nguồn dữ liệu \(không endpoint đánh giá\)/)).toBeVisible();
    const panel = blocked.getByTestId('blocked-panel');
    await expect(panel).toBeVisible();
    await expect(panel.getByText(/Viết bàn giao ca \/ nhắn tin bàn giao/)).toBeVisible();
    await expect(panel.getByText(/Chờ quyết #1 mở khóa ghi riêng/)).toBeVisible();
    // Không có ô nhập text bàn giao / nút ghi / nút nhắn tin nào trên trang.
    await expect(board.locator('textarea')).toHaveCount(0);
    await expect(board.getByRole('button', { name: /gửi bàn giao|nhắn tin|tóm tắt bằng AI/i })).toHaveCount(0);
  });

  test('bấm tên BN đã ra viện thì sang tóm tắt đợt nằm viện #7 và tự tra cứu', async ({ page }) => {
    await page.goto('/ca-truc-hom-nay');
    const outGroup = page.getByTestId('handover-discharged');
    await outGroup.locator('tbody tr').first().getByRole('link', { name: '阿炳' }).click();
    await expect(page).toHaveURL(/\/tom-tat-nam-vien\?zyh=01000/);
    await expect(page.getByLabel(/Số nội trú \(zyh\) hoặc số thẻ \(kh\)/)).toHaveValue('01000', {
      timeout: 120_000,
    });
  });
});
