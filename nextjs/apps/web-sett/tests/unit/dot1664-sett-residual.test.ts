import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decimalValueOf, formatDateTimeVi, hasNonexistentIsoDate, parseSettDateTimeMs } from '@/lib/money';
import { parseGhsj } from '@/lib/dept-waiting';
import { parseSettDateTime } from '@/lib/ops-dashboard';
import { parseVisitDate } from '@/lib/visit-timeline';
import { compareQueueByGhsj } from '@/lib/queue-board';
import {
  billItemsTotal,
  formatBookingMoney,
  formatCountValue,
  formatDateVi,
  isUpcomingBookRecord,
  outDateOf,
  partitionBookRecords,
  unpaidTotal,
} from '@/lib/booking-esb';
import { formatBirthDate } from '@/lib/contact-identity';
import { formatDischargeDate } from '@/lib/discharge-list';
import { formatSnapshotTimeVi, loadOfflineSnapshot } from '@/lib/offline-snapshot';
import { isRecentLookup, maskLookupCode as maskRecent, nameFromRows } from '@/lib/recent-lookups';
import { maskLookupCode as maskKiosk } from '@/lib/kiosk';
import { filterByOrg } from '@/lib/catalog';
import { dynamicColumnKeys, isDeniedDynamicColumn, stripDeniedDynamicColumns } from '@/lib/dynamic-columns';
import { selectorPickedLabel } from '@/lib/sett-selector';
import { billItemsToSection, buildCsvDocument, genericRowsToSection } from '@/lib/csv-export';
import { redisPassword } from '@/lib/env';

/**
 * dot-1664 Sett residual (stacked dot-1651 1736ff677, base V2.2 544f734ca):
 * 1) Ngày không tồn tại (31/02, tháng 13) JS Date lăn sang tháng sau thành
 *    ngày vào/ra viện/đăng ký/sinh/snapshot giả; queue parse naive theo múi
 *    giờ máy lệch khi trộn chuỗi Z.
 * 2) Chuỗi tiền/số "0x10"/"1e3" qua Number() thành tiền/tổng/số đếm giả.
 * 3) filterByOrg org " org1 "/"   " loại dòng khoa thật; key cột cấm
 *    " zjh " lách denylist; nameFromRows lấy tên theo thứ tự key JSON thay
 *    ưu tiên brxm; mask tách surrogate pair; selector label crash/trùng.
 * 4) CSV tiêu đề chứa CR/LF (presId gõ tay) chèn dòng/công thức giả.
 * 5) Login username khoảng trắng quanh gửi xuống CheckPwd thành sai mật
 *    khẩu; NEXT_PUBLIC_SSO_URL trắng làm link SSO hỏng; REDIS_PASSWORD
 *    toàn khoảng trắng thử auth bằng "   ".
 * 6) Race auto-refresh 4 board: load cũ chậm ghi đè bản mới.
 * 7) Steer verify dot-1651 CONDITIONAL: assertion Max-Age=1800 flaky khi
 *    1ms trôi — đã sửa trong test dot-1651 (1799|1800), clamp không đổi.
 * Không đổi payload tiền/ghi: giá trị thật giữ nguyên.
 * Residual chỉ ghi: schema allowlist, manual selector existence/readonly,
 * formatCellValue package, svcOrganizeId fallback org demo (verify 1651).
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1664 ngày không tồn tại không lăn tháng', () => {
  it('hasNonexistentIsoDate: lịch thật + năm nhuận, chuỗi khác không đụng', () => {
    expect(hasNonexistentIsoDate('2026-02-31')).toBe(true);
    expect(hasNonexistentIsoDate('2026-13-01T10:00:00')).toBe(true);
    expect(hasNonexistentIsoDate('2026-04-31 10:00')).toBe(true);
    expect(hasNonexistentIsoDate('2024-02-29')).toBe(false);
    expect(hasNonexistentIsoDate('2026-02-29')).toBe(true);
    expect(hasNonexistentIsoDate('2026-10-12')).toBe(false);
    expect(hasNonexistentIsoDate('12/10/2026')).toBe(false);
    expect(hasNonexistentIsoDate('2026-02-311')).toBe(false);
  });
  it('format/parse mọi parser Sett: hỏng giữ thô/null, thật giữ nguyên', () => {
    expect(formatDateTimeVi('2026-02-31 10:00:00')).toBe('2026-02-31 10:00:00');
    expect(formatDateTimeVi('2024-10-12 17:08:11')).toContain('12/10/2024');
    for (const parse of [parseSettDateTimeMs, parseGhsj, parseSettDateTime, parseVisitDate]) {
      expect(parse('2026-02-31 10:00:00')).toBeNull();
      expect(parse('2024-10-12 17:08:11')).toBe(Date.parse('2024-10-12T17:08:11+07:00'));
    }
    // queue: naive +07 như Z tương đương, không lệch múi giờ máy
    expect(compareQueueByGhsj({ ghsj: '2024-10-12 17:08:11' }, { ghsj: '2024-10-12T10:08:11Z' })).toBe(0);
    expect(compareQueueByGhsj({ ghsj: '2026-02-31 10:00:00', queno: 1 }, { ghsj: '2024-10-12 10:00:00', queno: 9 })).toBeGreaterThan(0);
  });
  it('booking/birth/discharge/snapshot/recent cùng chuẩn', () => {
    expect(outDateOf({ OutDate: '2026-13-40' })).toBeNull();
    expect(outDateOf({ OutDate: '2026-01-011' })).toBeNull();
    expect(outDateOf({ OutDate: '2030-01-15T08:00:00' })).toBe('2030-01-15');
    expect(formatDateVi('2026-02-31')).toBe('2026-02-31');
    expect(formatDateVi('2024-10-12')).toBe('12/10/2024');
    expect(isUpcomingBookRecord({ OutDate: '2026-13-40' }, '2026-12-20')).toBe(false);
    expect(isUpcomingBookRecord({ OutDate: '2030-01-15' }, '2026-02-31')).toBe(false);
    expect(isUpcomingBookRecord({ OutDate: '2030-01-15' }, '2026-12-20')).toBe(true);
    expect(partitionBookRecords(null as never, '2026-12-20')).toEqual({ upcoming: [], past: [] });
    expect(formatBirthDate('2000-02-31')).toBe('2000-02-31');
    expect(formatBirthDate('2000-01-01')).toBe('01/01/2000');
    expect(formatDischargeDate('2024-02-31')).toBe('2024-02-31');
    expect(formatDischargeDate('2024-10-24')).toBe('24/10/2024');
    expect(formatSnapshotTimeVi('2026-02-31T10:00:00.000Z')).toBe('2026-02-31T10:00:00.000Z');
    expect(isRecentLookup({ code: '10000', name: null, at: '2026-02-31T10:00:00.000Z' })).toBe(false);
    expect(isRecentLookup({ code: '10000', name: null, at: '2026-12-20T10:00:00.000Z' })).toBe(true);
    const storage = {
      getItem: () => JSON.stringify({ savedAt: '2026-02-31T10:00:00.000Z', data: { rows: [], total: 0 } }),
      setItem: () => undefined,
      removeItem: () => undefined,
    };
    expect(loadOfflineSnapshot('k', (d): d is { rows: never[]; total: number } => typeof d === 'object' && d !== null, storage)).toBeNull();
  });
});

describe('dot-1664 chuỗi số hex/exponent không thành tiền/tổng giả', () => {
  it('decimalValueOf chỉ thập phân thuần, 0 thật giữ', () => {
    expect(decimalValueOf('0x10')).toBeNull();
    expect(decimalValueOf('1e3')).toBeNull();
    expect(decimalValueOf('0b101')).toBeNull();
    expect(decimalValueOf(' 25.5 ')).toBe(25.5);
    expect(decimalValueOf('0')).toBe(0);
    expect(decimalValueOf(-3)).toBe(-3);
    expect(decimalValueOf(true)).toBeNull();
  });
  it('money/count/tổng fail-closed, giá trị thật nguyên', () => {
    expect(formatBookingMoney('0x10')).toBe('—');
    expect(formatBookingMoney('25.5')).toBe('25,50 ₫');
    expect(formatCountValue('1e3')).toBe('—');
    expect(formatCountValue('1000')).toBe('1.000');
    expect(unpaidTotal([{ zje: '0x10' }, { zje: '10.25' }])).toBeCloseTo(10.25);
    expect(billItemsTotal([{ je: '1e3' }, { je: 6.5 }])).toBeCloseTo(6.5);
    expect(src('src/components/OrderSearch.tsx')).toContain('decimalValueOf(v)');
    expect(src('src/lib/visit-timeline.ts')).toContain('return decimalValueOf(v)');
  });
});

describe('dot-1664 catalog/dynamic/name/mask/selector', () => {
  it('filterByOrg trim org, trắng = không thông tin', () => {
    const rows = [
      { code: 'A', organizeId: ' org1 ' },
      { code: 'B', organizeId: '   ' },
      { code: 'C', organizeId: 'org2' },
      { code: 'D', topOrganizeId: 'ORG1' },
    ];
    expect(filterByOrg(rows, 'org1').map((r) => r.code)).toEqual(['A', 'B', 'D']);
  });
  it('key cột cấm khoảng trắng quanh vẫn bị chặn/strip', () => {
    expect(isDeniedDynamicColumn(' zjh ')).toBe(true);
    expect(isDeniedDynamicColumn(' Token ')).toBe(true);
    expect(isDeniedDynamicColumn('mzh')).toBe(false);
    expect(dynamicColumnKeys([{ ' zjh ': 'x', mzh: '1' }])).toEqual(['mzh']);
    expect(stripDeniedDynamicColumns({ ' zjh ': 'x', mzh: '1' })).toEqual({ mzh: '1' });
  });
  it('nameFromRows ưu tiên brxm bất kể thứ tự key JSON', () => {
    expect(nameFromRows([{ xm: 'Ten XM', brxm: 'Ten BRXM' }])).toBe('Ten BRXM');
    expect(nameFromRows([{ xm: 'Ten XM' }])).toBe('Ten XM');
  });
  it('mask theo code point, không ký tự hỏng', () => {
    expect(maskRecent('😀abcde')).toBe('••bcde');
    // dot-1985: '\ude00' là nửa sau của chính 😀 (cặp surrogate hợp lệ)
    // nên assert cũ luôn đỏ; khóa giá trị đúng + không ký tự thay thế.
    expect(maskRecent('ab😀cd')).toBe('•b😀cd');
    expect(maskRecent('ab😀cd')).not.toContain('\ufffd');
    expect(maskKiosk('ab😀cd')).toBe('ab**d');
    expect(maskKiosk('10000')).toBe('10**0');
  });
  it('selectorPickedLabel runtime lạ/trùng key', () => {
    expect(selectorPickedLabel({ a: '1', b: '2' }, ['a', 'a', 'b'])).toBe('1 — 2');
    expect(selectorPickedLabel({ a: '1' }, null as never)).toBe('');
  });
});

describe('dot-1664 CSV tiêu đề không chèn dòng giả', () => {
  it('presId/source/title CR-LF gộp một dòng', () => {
    const doc = buildCsvDocument({
      source: 'Trang\r\n=cmd,1',
      sections: [billItemsToSection([{ yp: '00001899' }], 'X\r\n=cmd,1')],
    });
    expect(doc).not.toContain('\r\n=cmd');
    expect(doc).toContain('đơn X =cmd,1');
    const generic = genericRowsToSection('T', [{ ghsj: '2026-02-31 10:00:00', mzh: '1' }]);
    expect(generic.rows[0]).toContain('2026-02-31 10:00:00');
  });
});

describe('dot-1664 login/env/race source-assert', () => {
  it('username trim, mật khẩu nguyên; SSO URL trắng về mặc định', () => {
    expect(src('src/app/api/auth/login/route.ts')).toContain('username: z.string().trim().min(1)');
    expect(src('src/app/api/auth/login/route.ts')).toContain('password: z.string().min(1)');
    expect(src('src/components/LoginForm.tsx')).toContain('username: username.trim()');
    // dot-1985: SSO_URL IIFE (dot-1675) trim + validate scheme/host,
    // trắng/sai vẫn về mặc định như cũ.
    expect(src('src/components/LoginForm.tsx')).toContain('process.env.NEXT_PUBLIC_SSO_URL?.trim()');
    expect(src('src/components/LoginForm.tsx')).toContain("return 'http://127.0.0.1:5208';");
  });
  it('redisPassword toàn khoảng trắng = chưa cấu hình, thật giữ nguyên', () => {
    const old = process.env.REDIS_PASSWORD;
    try {
      process.env.REDIS_PASSWORD = '   ';
      expect(redisPassword()).toBe('');
      process.env.REDIS_PASSWORD = ' mat-khau-that ';
      expect(redisPassword()).toBe(' mat-khau-that ');
    } finally {
      if (old === undefined) delete process.env.REDIS_PASSWORD;
      else process.env.REDIS_PASSWORD = old;
    }
  });
  it('4 board auto-refresh có seq guard', () => {
    for (const f of ['DeptWaitingBoard', 'CashierDesk', 'QueueBoard', 'OpsDashboard']) {
      const s = src(`src/components/${f}.tsx`);
      expect(s, f).toContain('const seq = ++seqRef.current;');
      expect(s, f).toContain('if (seq !== seqRef.current) return;');
      // dot-1985: OpsDashboard finally block { setLoading(false); ... }
      // (dot-1675) thay dạng 1 dòng; 3 board còn lại giữ dạng cũ.
      expect(s, f).toContain(
        f === 'OpsDashboard'
          ? 'if (seq === seqRef.current) {'
          : 'if (seq === seqRef.current) setLoading(false);',
      );
    }
  });
  it('assertion Max-Age dot-1651 hết flaky (steer verify CONDITIONAL)', () => {
    expect(src('tests/unit/dot1651-sett-residual.test.ts')).toContain('Max-Age=(1799|1800)');
  });
});
