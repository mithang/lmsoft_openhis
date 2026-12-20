import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  HERP_TIME_ZONE,
  herpVietnamFirstOfMonth,
  herpVietnamParts,
  herpVietnamTimestamp,
  herpVietnamToday,
  herpVietnamTodayPlusYears,
} from '@/lib/herp-date';
import { herpReceiptSearchToday } from '@/lib/chung-tu';
import { herpApplyOutStockSearchDates } from '@/lib/kho-grid';
import { herpPurchaseSearchDates } from '@/lib/mua-hang';
import { defaultYyValues } from '@/lib/mua-hang-yy';
import { formatHerpTimestamp } from '@/lib/herp-api';

/**
 * dot-1693 (xếp chồng dot-1686): residual TZ còn lại qua nhiều
 * verify — ngày mặc định tính theo TZ tiến trình Next, server
 * UTC thì 00:00-07:00 ICT lệch một ngày so với DateTime.Now gốc
 * (server bệnh viện giờ Việt Nam). Nay mọi đường mặc định +
 * Timestamp envelope qua lib/herp-date Asia/Ho_Chi_Minh tường
 * minh. Không đụng kho/tra-ve DeliveryOfReturn, productCode,
 * Shell/HO71, backend .NET.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');

// 2026-12-19T18:30Z = 2026-12-20 01:30 giờ VN (UTC còn 19/12).
const EARLY_ICT = new Date(Date.UTC(2026, 11, 19, 18, 30, 0));
// 2026-12-31T17:00Z = 2027-01-01 00:00 giờ VN (qua năm/tháng).
const NEW_YEAR_ICT = new Date(Date.UTC(2026, 11, 31, 17, 0, 0));

describe('dot-1693 Herp residual ngày/giờ Việt Nam', () => {
  it('gốc: DateTime.Now + AddYears(1), backend chỉ bắt buộc Timestamp', () => {
    const form = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/LicenceManage/Views/Licence/Form.cshtml',
    );
    expect(form).toContain('@DateTime.Now.ToString("dd/MM/yyyy")');
    expect(form).toContain('@DateTime.Now.AddYears(1).ToString("dd/MM/yyyy")');
    const request = readRepo(
      'Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Interface/Request.cs',
    );
    expect(request).toContain('request.Timestamp = DateTime.Now;');
    const base = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/ApiControllerBase.cs',
    );
    expect(base).toContain('request.Timestamp == null');
    expect(base).toContain('TIMESTAMP_IS_REQUIRED');
  });

  it('helper: rạng sáng ICT không lùi ngày, qua năm đúng, nửa đêm 00', () => {
    expect(HERP_TIME_ZONE).toBe('Asia/Ho_Chi_Minh');
    expect(herpVietnamToday(EARLY_ICT)).toBe('2026-12-20');
    expect(herpVietnamFirstOfMonth(EARLY_ICT)).toBe('2026-12-01');
    expect(herpVietnamTimestamp(EARLY_ICT)).toBe('2026-12-20T01:30:00');
    expect(herpVietnamToday(NEW_YEAR_ICT)).toBe('2027-01-01');
    expect(herpVietnamFirstOfMonth(NEW_YEAR_ICT)).toBe('2027-01-01');
    expect(herpVietnamParts(NEW_YEAR_ICT)).toEqual({
      year: 2027, month: 1, day: 1, hour: 0, minute: 0, second: 0,
    });
    // Trước nửa đêm ICT 1 giây vẫn 31/12.
    expect(herpVietnamToday(new Date(Date.UTC(2026, 11, 31, 16, 59, 59))))
      .toBe('2026-12-31');
  });

  it('AddYears kẹp 29/02 -> 28/02 như gốc, không tràn 01/03', () => {
    // 2028-02-29 12:00 ICT.
    const leap = new Date(Date.UTC(2028, 1, 29, 5, 0, 0));
    expect(herpVietnamToday(leap)).toBe('2028-02-29');
    expect(herpVietnamTodayPlusYears(1, leap)).toBe('2029-02-28');
    expect(herpVietnamTodayPlusYears(4, leap)).toBe('2032-02-29');
    expect(herpVietnamTodayPlusYears(1, EARLY_ICT)).toBe('2027-12-20');
  });

  it('helper nghiệp vụ cũ giữ contract, nay theo giờ VN', () => {
    expect(herpReceiptSearchToday(EARLY_ICT)).toBe('2026-12-20');
    expect(herpApplyOutStockSearchDates(EARLY_ICT)).toEqual({
      oneMonthAgo: '2026-11-20', today: '2026-12-20',
    });
    expect(herpPurchaseSearchDates(EARLY_ICT)).toEqual({
      firstOfMonth: '2026-12-01',
      today: '2026-12-20',
      sixMonthsAgo: '2026-06-20',
    });
    expect(defaultYyValues('154', EARLY_ICT)).toEqual({
      QSRQ: '2026-12-01', JZRQ: '2026-12-20',
    });
    expect(formatHerpTimestamp(EARLY_ICT)).toBe('2026-12-20T01:30:00');
    // Kẹp cuối tháng giữ nguyên ở instant rạng sáng ICT 31/03.
    const mar31 = new Date(Date.UTC(2026, 2, 30, 18, 0, 0)); // 31/03 01:00 ICT
    expect(herpApplyOutStockSearchDates(mar31).oneMonthAgo).toBe('2026-02-28');
    expect(herpPurchaseSearchDates(
      new Date(Date.UTC(2026, 7, 30, 18, 0, 0)), // 31/08 01:00 ICT
    ).sixMonthsAgo).toBe('2026-02-28');
  });

  it('wiring: trang inline cũ qua helper, src không còn getter TZ tiến trình', () => {
    for (const p of [
      'src/app/chung-tu/page.tsx',
      'src/app/chung-tu/duyet/page.tsx',
      'src/app/chung-tu/tam-luu/page.tsx',
    ]) {
      expect(read(p)).toContain('const today = herpReceiptSearchToday();');
    }
    for (const p of [
      'src/app/lai-lo/page.tsx',
      'src/app/mua-hang/thanh-toan/page.tsx',
    ]) {
      const src = read(p);
      expect(src).toContain('const today = herpVietnamToday();');
      expect(src).toContain('const firstOfMonth = herpVietnamFirstOfMonth();');
    }
    const giayPhep = read('src/app/nha-cung-cap/giay-phep/page.tsx');
    expect(giayPhep).toContain('const qxrqDefault = herpVietnamToday();');
    expect(giayPhep).toContain(
      'const sxrqDefault = herpVietnamTodayPlusYears(1);',
    );
    expect(giayPhep).not.toContain('toLocaleString('); // chỉ còn nhắc trong comment
    // Không trang/lib nào còn tự tính ngày theo TZ tiến trình.
    const hits = execSync(
      "grep -rnE 'getFullYear|getMonth\\(\\)|getDate\\(\\)|getHours' src --include='*.ts' --include='*.tsx' || true",
      { cwd: process.cwd(), encoding: 'utf8' },
    ).split('\n').filter((l) => l && !l.includes('src/lib/herp-date.ts'));
    expect(hits).toEqual([]);
  });
});
