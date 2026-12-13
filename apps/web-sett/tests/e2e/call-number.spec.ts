import { expect, test } from '@playwright/test';

/**
 * E2E #23 — Gọi số bằng giọng nói tiếng Việt trên bảng hàng đợi (dot-27).
 *
 * LOGIN — ĐÚNG 1 LẦN CHO CẢ FILE (quy tắc cứng sau 3 lần khóa tài khoản):
 * file-level beforeAll login 1 lần qua form UI, lưu storageState vào
 * test-results/dot27-auth.json (gitignore); các describe đã login dùng
 * test.use({ storageState }) — KHÔNG gọi login() trong từng test.
 * Mật khẩu từ env SETT_E2E_PASSWORD (đọc lúc chạy, không ghi vào file/test).
 * Nguồn mật khẩu DUY NHẤT là read-only Sys_UserLogOn.UserPwdPlaintext —
 * KHÔNG lấy từ README (chỉ là placeholder, đã khóa tài khoản 3 lần).
 * KHÔNG test sai mật khẩu. Gặp 1 lần login thất bại thì dừng, không retry.
 * File này KHÔNG có test đăng xuất nên session dùng chung không bị hủy.
 *
 * TTS thật trong Firefox headless có thể không phát tiếng: test chỉ assert
 * trạng thái/UI + gọi speechSynthesis không throw — KHÔNG assert âm thanh
 * thật phát ra. Dữ liệu thật: 1 ca chờ (mzh 2410120860003, queno 3,
 * "A Binh", Khoa Noi) qua BFF /api/sett/registration đã wire cho #3.
 */

const DEMO_USER = '000000';
const AUTH_FILE = 'test-results/dot27-auth.json';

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

test.describe('Sett — #23 gọi số bằng giọng nói (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  test('luồng chính: bật âm thanh → gọi số ca thật → bảng lớn + vừa gọi + gọi lại', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/hang-doi-kham');
    await expect(page.getByTestId('queue-board')).toBeVisible();
    await expect(page.getByTestId('queue-row').first()).toBeVisible();

    const panel = page.getByTestId('call-number-panel');
    await expect(panel).toBeVisible();
    // Chưa gọi ca nào: bảng lớn ở trạng thái trống, nút bật âm thanh còn hiện.
    await expect(page.getByTestId('now-calling-empty')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Bật âm thanh' })).toBeVisible();
    await expect(panel).toContainText('Trình duyệt chặn tự phát tiếng');

    // 1 lần chạm mở khóa âm thanh (trình duyệt chặn autoplay).
    await panel.getByRole('button', { name: 'Bật âm thanh' }).click();
    await expect(panel).toContainText('Đã bật âm thanh');

    // Gọi số trên ca thật (queno 3, A Binh, Khoa Noi).
    await page
      .getByRole('button', { name: 'Gọi số 3 bệnh nhân A Binh', exact: true })
      .click();
    const display = page.getByTestId('call-display');
    await expect(display).toBeVisible();
    await expect(display).toContainText('3');
    await expect(display).toContainText('A Binh');
    await expect(display).toContainText('Khoa Noi');
    await expect(display).toContainText('Mời số');
    // Huy hiệu "Đã gọi" xuất hiện trên dòng ca vừa gọi.
    await expect(page.getByTestId('queue-row').first()).toContainText('Đã gọi');

    // Danh sách "Vừa gọi" có đúng 1 dòng, đúng số/tên/khoa.
    const recent = page.getByTestId('recent-calls');
    await expect(recent).toBeVisible();
    await expect(recent.getByTestId('recent-call')).toHaveCount(1);
    await expect(recent).toContainText('A Binh');
    await expect(recent).toContainText('Khoa Noi');

    // Gọi lại ca đang hiển thị: vẫn hiện đúng số/tên/khoa, vẫn 1 dòng (dồn).
    await panel.getByRole('button', { name: 'Gọi lại', exact: true }).first().click();
    await expect(display).toContainText('3');
    await expect(display).toContainText('A Binh');
    await expect(display).toContainText('Khoa Noi');
    await expect(recent.getByTestId('recent-call')).toHaveCount(1);
  });

  test('tắt tiếng: vẫn hiện bảng gọi, không crash; bật lại tiếng được', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/hang-doi-kham');
    await expect(page.getByTestId('queue-row').first()).toBeVisible();
    const panel = page.getByTestId('call-number-panel');

    await panel.getByRole('button', { name: 'Bật âm thanh' }).click();
    await panel.getByRole('button', { name: 'Tắt tiếng', exact: true }).click();
    await expect(panel.getByRole('button', { name: 'Bật tiếng', exact: true })).toBeVisible();

    await page
      .getByRole('button', { name: 'Gọi số 3 bệnh nhân A Binh', exact: true })
      .click();
    const display = page.getByTestId('call-display');
    await expect(display).toContainText('A Binh');
    await expect(display).toContainText('Khoa Noi');
    // Đang tắt tiếng: ghi chú nêu rõ lý do không đọc.
    await expect(panel).toContainText('Đang tắt tiếng');

    await panel.getByRole('button', { name: 'Bật tiếng', exact: true }).click();
    await expect(panel.getByRole('button', { name: 'Tắt tiếng', exact: true })).toBeVisible();
  });

  test('giới hạn thật ghi rõ trên trang (local state, không ghi DB, giọng TTS)', async ({
    page,
  }) => {
    await page.goto('/hang-doi-kham');
    const panel = page.getByTestId('call-number-panel');
    await expect(panel).toContainText('không ghi vào cơ sở dữ liệu');
    await expect(panel).toContainText('tải lại trang là mất');
    await expect(panel).toContainText('không đồng bộ với màn hình chờ khác');
    await expect(panel).toContainText('Giọng đọc tiếng Việt phụ thuộc trình duyệt/máy');
  });
});

test.describe('Sett — #23 dot-32: recall giữ dòng bác sĩ + fallback TTS 20s (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  test('gọi lại từ "Vừa gọi" giữ nguyên dòng bác sĩ trên bảng lớn', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/hang-doi-kham');
    await expect(page.getByTestId('queue-row').first()).toBeVisible();
    const panel = page.getByTestId('call-number-panel');
    await panel.getByRole('button', { name: 'Bật âm thanh' }).click();

    await page
      .getByRole('button', { name: 'Gọi số 3 bệnh nhân A Binh', exact: true })
      .click();
    const display = page.getByTestId('call-display');
    await expect(display).toContainText('A Binh');
    await expect(display).toContainText('Khoa Noi');

    // Dòng bác sĩ TRƯỚC khi gọi lại (phần "· BS …" trong dòng "Đã gọi lúc …").
    // LƯU Ý — KHÔNG assert cứng "BS …" xuất hiện: ca thật duy nhất (queno 3,
    // A Binh) có ysxm null — ảnh dot-27
    // shots/dot-27/desktop/02-hang-doi-kham-sau-goi.png hiện "Chưa phân bác
    // sĩ" — nên dòng BS vắng là dữ liệu thật đúng, không phải lỗi. Chỉ assert
    // BẢO TOÀN trạng thái dòng bác sĩ qua recall (null vẫn null, có tên thì
    // giữ đúng tên); unit test dot-32 chứng minh ysxm chảy qua recall khi có.
    const doctorOf = async (): Promise<string | null> => {
      const line = await display.locator('p', { hasText: 'Đã gọi lúc' }).innerText();
      const m = line.match(/· BS (.+)$/);
      return m ? m[1]!.trim() : null;
    };
    const before = await doctorOf();

    await page
      .getByTestId('recent-calls')
      .getByRole('button', { name: 'Gọi lại', exact: true })
      .first()
      .click();
    await expect(display).toContainText('3');
    await expect(display).toContainText('A Binh');
    await expect(display).toContainText('Khoa Noi');
    expect(await doctorOf()).toBe(before);
    // Vẫn dồn 1 dòng trong "Vừa gọi".
    await expect(page.getByTestId('recent-calls').getByTestId('recent-call')).toHaveCount(1);
  });

  test('fallback TTS 20s: "Đang đọc…" tự biến mất khi trình duyệt không báo kết thúc đọc', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/hang-doi-kham');
    await expect(page.getByTestId('queue-row').first()).toBeVisible();
    const panel = page.getByTestId('call-number-panel');
    await panel.getByRole('button', { name: 'Bật âm thanh' }).click();

    await page
      .getByRole('button', { name: 'Gọi số 3 bệnh nhân A Binh', exact: true })
      .click();
    await expect(page.getByTestId('call-display')).toContainText('A Binh');
    // Firefox headless không có giọng vi-VN nên onend không chạy — đúng hiện
    // tượng dot-27 đã thấy. Chỉ báo phải xuất hiện, rồi fallback 20s tự tắt
    // (chờ tối đa ~35s; test chạy ~20s+ là bình thường).
    await expect(panel.getByText('Đang đọc…')).toBeVisible();
    await expect(panel.getByText('Đang đọc…')).toBeHidden({ timeout: 35_000 });
    await expect(panel).toContainText('Không nhận được tín hiệu kết thúc đọc');
  });
});

test.describe('Sett — #23 chụp ảnh dot-27 (đã login)', () => {
  test.use({ storageState: AUTH_FILE });

  for (const viewport of [
    { label: 'desktop', width: 1440, height: 900 },
    { label: 'mobile', width: 390, height: 844 },
  ]) {
    test(`ảnh ${viewport.label}: trước + sau khi gọi số, tràn ngang 0px`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/hang-doi-kham');
      await expect(page.getByTestId('queue-board')).toBeVisible();
      await expect(page.getByTestId('queue-row').first()).toBeVisible();
      const overflowOf = () =>
        page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );

      await expect(await overflowOf()).toBe(0);
      await page.screenshot({
        path: `shots/dot-27/${viewport.label}/01-hang-doi-kham-truoc-goi.png`,
        fullPage: true,
      });

      const panel = page.getByTestId('call-number-panel');
      await panel.getByRole('button', { name: 'Bật âm thanh' }).click();
      await page
        .getByRole('button', { name: 'Gọi số 3 bệnh nhân A Binh', exact: true })
        .click();
      await expect(page.getByTestId('call-display')).toContainText('A Binh');
      await expect(await overflowOf()).toBe(0);
      await page.screenshot({
        path: `shots/dot-27/${viewport.label}/02-hang-doi-kham-sau-goi.png`,
        fullPage: true,
      });
    });
  }
});
