import { expect, test } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * E2E dot-30 — #37 hồ sơ bệnh nhân mở rộng: liên hệ + nhân thân + địa chỉ
 * (bổ sung cho #2 /tra-cuu-benh-nhan và #6 /lich-su-kham), web-sett.
 *
 * Dữ liệu thật đã biết (nghiên cứu #37 + đối chiếu BFF 2026-12-12,
 * q=2410120860003 -> 1 dòng registration thật "A Binh", Khoa Noi, queno 3):
 * sex "1"/sexValue "男", birth "2000-01-01", nlshow "25 tuoi" (đã tiếng
 * Việt), province "Thanh pho Thuong Hai", city null, county "Khu moi Pho
 * Dong", ADDRESS "Khu moi Pho Dong" (trùng county), zjlx "1 "/zjlxValue
 * "身份证", zjh = idCardNo "142726200001010001", maritalStatus "2"/
 * maritalStatusValue "不详", status "1"/statusValue "正常挂号", ybjsh null,
 * sbbh "10000"; contPerName/contPerPhoneNum/contPerRel/contPerRelValue/
 * ContactNum đều null trên demo (key thật là contPerPhoneNum, không phải
 * contPerPhone như brief; key ContactNum CÓ trong response nhưng null).
 * - q=10000 -> registration 0 dòng (keyword không khớp kh — xem
 *   lib/visit-timeline.ts) nên khối #2 KHÔNG hiện khi tra kh=10000; khối #6
 *   vẫn hiện vì #6 tra registration theo từng mzh (pha 2).
 * - kh=10000 -> reg-record 4 dòng thật, tổng phí 50 ₫.
 *
 * CHỈ 1 LẦN LOGIN cho cả describe: beforeAll login 1 lần qua form UI rồi
 * lưu storageState (test-results/dot30-auth.json — đã gitignore, không
 * commit), các test dùng chung phiên đó (mẫu dot-29). Script chụp ảnh tái
 * dùng đúng file auth này — KHÔNG login thêm.
 * Không test sai mật khẩu (lệnh cấm tích lũy).
 */

const DEMO_USER = '000000';
const AUTH_STATE = 'test-results/dot30-auth.json';

/** Gương logic hiển thị của lib/contact-identity.ts, để đối chiếu BFF -> trang. */
function hasCjk(s: string): boolean {
  return /[\u3400-\u9FFF\uF900-\uFAFF]/.test(s);
}
function disp(value: unknown, code: unknown): string {
  const v =
    typeof value === 'string' && value.trim()
      ? value.trim()
      : typeof code === 'string' && code.trim()
        ? `Mã ${code.trim()}`
        : typeof code === 'number'
          ? `Mã ${code}`
          : null;
  if (!v) return '—';
  return hasCjk(v) ? `${v} (chưa dịch)` : v;
}
function birthVi(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return '—';
  const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : value.trim();
}
function addressVi(row: Record<string, unknown>): string {
  const parts = [row.province, row.city, row.county, row.ADDRESS]
    .filter((p): p is string => typeof p === 'string' && p.trim().length > 0);
  return parts.length > 0 ? parts.join(', ') : '—';
}
function contactPhoneOf(row: Record<string, unknown>): unknown {
  return row.contPerPhoneNum ?? row.contPerPhone;
}
function hasContactPerson(row: Record<string, unknown>): boolean {
  return ['contPerName', 'contPerPhone', 'contPerPhoneNum', 'contPerRel', 'contPerRelValue', 'ContactNum']
    .some((k) => row[k] !== null && row[k] !== undefined && String(row[k]).trim() !== '');
}

test.describe.serial('Sett dot-30 — #37 liên hệ & nhân thân (#2 + #6)', () => {
  test.use({ storageState: AUTH_STATE });

  test.beforeAll(async ({ browser }) => {
    fs.mkdirSync('test-results', { recursive: true });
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
    await page.goto('/login');
    await page.getByLabel('Tên đăng nhập').fill(DEMO_USER);
    await page.getByLabel('Mật khẩu').fill(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Tổng quan — Kế toán viện phí/i })).toBeVisible();
    await ctx.storageState({ path: AUTH_STATE });
    await ctx.close();
  });

  test('chưa đăng nhập vào #2 / #6 thì bị đưa về /login', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: undefined });
    const page = await ctx.newPage();
    await page.goto('/tra-cuu-benh-nhan');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await page.goto('/lich-su-kham');
    await expect(page.getByRole('heading', { name: /Sett — Kế toán viện phí/i })).toBeVisible();
    await ctx.close();
  });

  test('#2 mzh=2410120860003: khối liên hệ hiện đúng field BFF, tiếng Trung thô + chưa dịch, null là "—"', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tra-cuu-benh-nhan');
    await expect(page.getByRole('heading', { name: /Tra cứu bệnh nhân/ })).toBeVisible();
    await page.getByLabel('Mã tra cứu (kh / mzh / zyh)').fill('2410120860003');
    await page.getByRole('button', { name: 'Tra cứu bệnh nhân', exact: true }).click();
    const result = page.getByTestId('patient-lookup-result');
    await expect(result).toBeVisible();
    await expect(page.getByTestId('section-registration')).toContainText('A Binh');

    // Đối chiếu dữ liệu thật qua BFF (fetch trong page.evaluate để gắn cookie
    // phiên đã login — mẫu sett.spec.ts): khối mới phải khớp đúng dòng
    // registration đầu tiên BFF trả về.
    const bff = await page.evaluate(async () => {
      const res = await fetch('/api/sett/registration?q=2410120860003&rows=10&page=1');
      const body = (await res.json()) as {
        ok: boolean;
        data?: { list?: Record<string, unknown>[] };
      };
      return { ok: body.ok, rows: body.data?.list ?? [] };
    });
    expect(bff.ok).toBe(true);
    expect(bff.rows).toHaveLength(1);
    const row = bff.rows[0];
    expect(row.mzh).toBe('2410120860003');
    // Kiểm tra thực tế key ContactNum có trong response không (nghiên cứu nói
    // có thể không có) — ghi rõ vào kết quả test, không đoán.
    const contactNumKeyPresent = Object.keys(row).some((k) => k.toLowerCase() === 'contactnum');

    const block = page.getByTestId('contact-identity-block');
    await expect(block).toBeVisible();
    await expect(block).toHaveAttribute('data-mzh', '2410120860003');
    await expect(block).toContainText('Thông tin liên hệ & nhân thân');
    // Từng field đối chiếu đúng giá trị BFF (null -> "—", tiếng Trung -> thô +
    // "(chưa dịch)").
    await expect(page.getByTestId('contact-identity-sex')).toHaveText(disp(row.sexValue, row.sex));
    await expect(page.getByTestId('contact-identity-birth')).toHaveText(birthVi(row.birth));
    await expect(page.getByTestId('contact-identity-age')).toHaveText(
      typeof row.nlshow === 'string' && row.nlshow.trim() ? row.nlshow.trim() : '—',
    );
    await expect(page.getByTestId('contact-identity-zjh')).toHaveText(
      typeof row.zjh === 'string' && row.zjh.trim() ? row.zjh.trim() : '—',
    );
    await expect(page.getByTestId('contact-identity-zjlx')).toHaveText(disp(row.zjlxValue, row.zjlx));
    await expect(page.getByTestId('contact-identity-marital')).toHaveText(
      disp(row.maritalStatusValue, row.maritalStatus),
    );
    await expect(page.getByTestId('contact-identity-status')).toHaveText(disp(row.statusValue, row.status));
    await expect(page.getByTestId('contact-identity-address')).toHaveText(addressVi(row));
    await expect(page.getByTestId('contact-identity-contact-name')).toHaveText(
      typeof row.contPerName === 'string' && row.contPerName.trim() ? row.contPerName.trim() : '—',
    );
    const phone = contactPhoneOf(row);
    await expect(page.getByTestId('contact-identity-contact-phone')).toHaveText(
      typeof phone === 'string' && phone.trim() ? phone.trim() : '—',
    );
    await expect(page.getByTestId('contact-identity-contact-rel')).toHaveText(
      disp(row.contPerRelValue, row.contPerRel),
    );
    await expect(page.getByTestId('contact-identity-ybjsh')).toHaveText(
      typeof row.ybjsh === 'string' && row.ybjsh.trim() ? row.ybjsh.trim() : '—',
    );
    await expect(page.getByTestId('contact-identity-sbbh')).toHaveText(
      typeof row.sbbh === 'string' && row.sbbh.trim() ? row.sbbh.trim() : '—',
    );
    // ContactNum: chỉ hiện dòng riêng khi proc trả giá trị khác null.
    if (contactNumKeyPresent && typeof row.ContactNum === 'string' && row.ContactNum.trim()) {
      await expect(page.getByTestId('contact-identity-contact-num')).toHaveText(row.ContactNum.trim());
    } else {
      await expect(page.getByTestId('contact-identity-contact-num')).toHaveCount(0);
    }
    // Ghi chú trống thật hiện khi nhóm người liên hệ (tên + SĐT + quan hệ)
    // đều trống trong dữ liệu trả về (trên demo: trống hoàn toàn).
    if (!hasContactPerson(row)) {
      await expect(page.getByTestId('contact-identity-empty-note')).toContainText(
        'Chưa có thông tin người liên hệ trong dữ liệu trả về',
      );
    } else {
      await expect(page.getByTestId('contact-identity-empty-note')).toHaveCount(0);
    }
    // idCardNo trùng zjh nên không hiện riêng: khối chỉ có 1 dòng số giấy tờ.
    await expect(block).toContainText('Số giấy tờ (zjh)');
    await expect(block).not.toContainText('idCardNo');
    // Ghi chú quyền riêng tư: bản nội bộ.
    await expect(block).toContainText('Chỉ hiển thị cho nhân viên đã đăng nhập');

    // Hồi quy #2: đủ 6 khối cũ + chặn thanh toán/đặt lịch (không phá trang cũ).
    for (const section of [
      'section-registration',
      'section-reg-record',
      'section-orders',
      'section-in-hos',
      'section-in-hos-bill',
      'section-lis-report',
    ]) {
      await expect(page.getByTestId(section)).toBeVisible();
    }
    await expect(result.getByTestId('blocked-panel').first()).toHaveAttribute('data-block-kind', 'BLOCKED-NO-API');
  });

  test('#2 kh=10000: registration 0 dòng nên khối không hiện (đúng thiết kế), reg-record vẫn đủ 4 dòng', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tra-cuu-benh-nhan');
    await page.getByLabel('Mã tra cứu (kh / mzh / zyh)').fill('10000');
    await page.getByRole('button', { name: 'Tra cứu bệnh nhân', exact: true }).click();
    const result = page.getByTestId('patient-lookup-result');
    await expect(result).toBeVisible();
    await expect(page.getByTestId('section-reg-record')).toContainText('2410221740001');
    await expect(page.getByTestId('section-registration')).toContainText('Không có ca chờ khám khớp mã này');
    await expect(page.getByTestId('contact-identity-block')).toHaveCount(0);
  });

  test('#2 mã không có: 0 dòng registration nên khối không hiện', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tra-cuu-benh-nhan');
    await page.getByLabel('Mã tra cứu (kh / mzh / zyh)').fill('999999999');
    await page.getByRole('button', { name: 'Tra cứu bệnh nhân', exact: true }).click();
    await expect(page.getByTestId('patient-lookup-result')).toBeVisible();
    await expect(page.getByTestId('contact-identity-block')).toHaveCount(0);
  });

  test('#6 kh=10000: MỘT khối ở đầu kết quả, lấy từ lần khám mới nhất có dữ liệu (mzh 2410120860003)', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/lich-su-kham');
    await expect(page.getByRole('heading', { name: /Lịch sử khám ngoại trú/ })).toBeVisible();
    await page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)').fill('10000');
    await page.getByRole('button', { name: 'Xem lịch sử khám', exact: true }).click();
    const result = page.getByTestId('visit-timeline-result');
    await expect(result).toBeVisible();
    await expect(result).toContainText('4 lần khám');
    await expect(result).toContainText('50 ₫');

    // Đối chiếu BFF: khối #6 phải khớp đúng dòng registration của mzh
    // 2410120860003 (lần khám duy nhất có registration).
    const bff = await page.evaluate(async () => {
      const res = await fetch('/api/sett/registration?q=2410120860003&rows=10&page=1');
      const body = (await res.json()) as {
        ok: boolean;
        data?: { list?: Record<string, unknown>[] };
      };
      return { ok: body.ok, rows: body.data?.list ?? [] };
    });
    expect(bff.ok).toBe(true);
    expect(bff.rows).toHaveLength(1);
    const row = bff.rows[0];

    const blocks = page.getByTestId('contact-identity-block');
    await expect(blocks).toHaveCount(1);
    await expect(blocks.first()).toHaveAttribute('data-mzh', '2410120860003');
    await expect(blocks.first()).toContainText('Thông tin liên hệ & nhân thân');
    await expect(page.getByTestId('contact-identity-sex')).toHaveText(disp(row.sexValue, row.sex));
    await expect(page.getByTestId('contact-identity-zjlx')).toHaveText(disp(row.zjlxValue, row.zjlx));
    await expect(page.getByTestId('contact-identity-marital')).toHaveText(
      disp(row.maritalStatusValue, row.maritalStatus),
    );
    await expect(page.getByTestId('contact-identity-status')).toHaveText(disp(row.statusValue, row.status));
    await expect(page.getByTestId('contact-identity-address')).toHaveText(addressVi(row));
    if (!hasContactPerson(row)) {
      await expect(page.getByTestId('contact-identity-empty-note')).toContainText(
        'Chưa có thông tin người liên hệ trong dữ liệu trả về',
      );
    }

    // Hồi quy #6: đủ 4 lần khám, mới nhất lên đầu, so sánh #33 còn nguyên.
    const items = result.getByTestId('visit-timeline-item');
    await expect(items).toHaveCount(4);
    await expect(items.nth(0)).toHaveAttribute('data-mzh', '2410221740001');
    await expect(items.nth(3)).toHaveAttribute('data-mzh', '2410120860003');
    await expect(items.nth(3)).toContainText('Khoa Noi');
    await expect(page.getByTestId('visit-compare-section')).toBeVisible();
    await expect(page.getByTestId('visit-compare-hint')).toContainText('Đã chọn 0/2 lần khám');
  });

  test('#6 mã không có: timeline rỗng thật, khối không hiện', async ({ page }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/lich-su-kham');
    await page.getByLabel('Số thẻ (kh) hoặc số khám bệnh (mzh)').fill('99999999');
    await page.getByRole('button', { name: 'Xem lịch sử khám', exact: true }).click();
    await expect(page.getByTestId('visit-timeline-result')).toContainText('Không tìm thấy lần khám ngoại trú nào');
    await expect(page.getByTestId('visit-timeline-item')).toHaveCount(0);
    await expect(page.getByTestId('contact-identity-block')).toHaveCount(0);
  });

  test('hồi quy #35 /tom-tat-ho-so kh=10000: đủ 4 khối + tổng phí 50 ₫ (dùng chung BFF/lib, cùng phiên)', async ({
    page,
  }) => {
    test.skip(!process.env.SETT_E2E_PASSWORD, 'Thiếu env SETT_E2E_PASSWORD — bỏ qua test login đúng');
    await page.goto('/tom-tat-ho-so');
    await expect(page.getByRole('heading', { name: /Tóm tắt hồ sơ của tôi/i })).toBeVisible();
    await page.getByLabel('Mã tra cứu (kh / mzh / zyh)').fill('10000');
    await page.getByRole('button', { name: 'Xem tóm tắt hồ sơ', exact: true }).click();
    const result = page.getByTestId('record-summary-result');
    await expect(result).toBeVisible();
    await expect(page.getByTestId('record-summary-visit-item')).toHaveCount(4);
    await expect(page.getByTestId('record-summary-fees')).toContainText('50 ₫');
    await expect(page.getByTestId('record-summary-identity')).toContainText('A Binh');
  });
});
