/**
 * dot-1575 — residual chắc chắn còn lại sau dot-1561 (stacked eb35c91a3):
 * 1) Gốc money.ts chỉ chặn NaN: Infinity hiện "∞"/"∞ ₫" ở mọi caller chưa
 *    guard riêng, runtime bool/array/chuỗi bị Intl ép thành số giả
 *    (true -> 1, [] -> 0); formatDateTimeVi toàn khoảng trắng trả ô trống,
 *    runtime không phải chuỗi crash .trim; parseDecimalVi tràn Infinity.
 * 2) asString/asNumber/numOf các lib chỉ chặn NaN: "Infinity"/"NaN" thành
 *    mã/tên, queno/zyts/ghf/zlf/tổng phí Infinity (kể cả chuỗi
 *    "Infinity"/"1e999" qua numOf, presIdOf cfnm Infinity).
 * 3) Bản sao val/cell/text cũ (LisReportSearch, InHosSummary,
 *    ChargeItem/DepartmentCatalog, Users/UserDetail, OrderSearch,
 *    ShiftHandover, InHosPatient zyts, Upcoming BookId, SettParityPanel)
 *    hiện "[object Object]"/JSON/"true"/ô trống/"Infinity"; OrderAmt
 *    Number(v) ép true -> 1 ₫, [] -> 0 ₫ tiền giả.
 * 4) selectorPickValue String(v) ghi "[object Object]"/"true" vào field
 *    patId/bxCode; flagLabel/mzzybzLabel/zybzLabel/displayIdentityValue
 *    hiện "Mã    "/"Mã [object Object]"; comparator queno NaN/null-null
 *    hiệu NaN; visitTotalFee/sumRegRecordFees cộng Infinity thô;
 *    stayBucket ±Infinity thành <3/>7 ngày giả; label/date helper crash
 *    .trim khi runtime không phải chuỗi.
 * Nay fail-closed như dot-1531/1545/1561: 0 thật/chuỗi thật/số hữu hạn
 * giữ nguyên, còn lại -> '—'/null. Chỉ hiển thị + khóa chọn, không đổi
 * payload/amount/write, không endpoint mới.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sumRegRecordFees } from '@/lib/admin-ops-dashboard';
import { billItemsTotal, formatDateVi, presIdOf, unpaidTotal } from '@/lib/booking-esb';
import { buildCallAnnouncement } from '@/lib/call-number';
import { flagLabel } from '@/lib/catalog';
import { contactIdentityFromRow, displayIdentityValue, formatBirthDate } from '@/lib/contact-identity';
import { deptLabel as queueDeptLabel, compareQueueByQueno } from '@/lib/queue-board';
import { formatDischargeDate, toDischargeEntry } from '@/lib/discharge-list';
import { doctorLabel } from '@/lib/doctor-queue';
import { mergeInHosSummary, zybzLabel } from '@/lib/in-hos-summary';
import { mzzybzLabel } from '@/lib/manage-api';
import {
  formatCountVi,
  formatDateTimeVi,
  formatDecimalVi,
  formatVND,
  parseDecimalVi,
} from '@/lib/money';
import { isDischarged, stayBucket } from '@/lib/ops-dashboard';
import { feeByMzh } from '@/lib/payment-object-groups';
import { identityFromRows } from '@/lib/record-summary';
import {
  filterCommercialInsurance,
  selectorPickValue,
  selectorPickedLabel,
} from '@/lib/sett-selector';
import { toUpcomingAppointment } from '@/lib/upcoming-appointments';
import { mergeVisitTimeline, visitTotalFee, type VisitTimelineEntry } from '@/lib/visit-timeline';

const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');
const BAD_NUM = [Infinity, -Infinity, NaN, null, undefined, true, false, [], [5], {}, '15', 'abc'] as never[];

describe('dot-1575 money.ts gốc fail-closed', () => {
  it('Infinity/NaN/runtime không phải số -> —, không ∞/số giả; 0 thật giữ nguyên', () => {
    for (const v of BAD_NUM) {
      expect(formatDecimalVi(v)).toBe('—');
      expect(formatVND(v)).toBe('—');
      expect(formatCountVi(v)).toBe('—');
    }
    expect(formatDecimalVi(37.5)).toBe('37,50');
    expect(formatDecimalVi(0)).toBe('0,00');
    expect(formatVND(0).replace(/\s/g, ' ')).toContain('0 ₫');
    expect(formatVND(15000)).toContain('15.000');
    expect(formatCountVi(0)).toBe('0');
    expect(formatCountVi(1234567)).toBe('1.234.567');
    // fractionDigits runtime lạ không ném RangeError.
    expect(formatDecimalVi(37.5, NaN as never)).toBe('37,50');
    expect(formatDecimalVi(37.5, Infinity as never)).toBe('37,50');
  });

  it('formatDateTimeVi toàn khoảng trắng/runtime lạ -> —, ngày thật + chuỗi lạ giữ nguyên', () => {
    for (const v of ['', '   ', null, undefined, 20241012, {}, [], true] as never[]) {
      expect(formatDateTimeVi(v)).toBe('—');
    }
    expect(formatDateTimeVi('2024-10-12 17:08:11')).toContain('12/10/2024');
    expect(formatDateTimeVi('khong-phai-ngay')).toBe('khong-phai-ngay');
  });

  it('parseDecimalVi runtime lạ/tràn Infinity -> null, chuỗi vi-VN thật giữ nguyên', () => {
    for (const v of [null, undefined, 37.5, {}, [], '9'.repeat(400), `-${'9'.repeat(400)}`] as never[]) {
      expect(parseDecimalVi(v)).toBeNull();
    }
    expect(parseDecimalVi('37,5')).toBe(37.5);
    expect(parseDecimalVi('15.000')).toBe(15000);
    expect(parseDecimalVi('0')).toBe(0);
  });
});

describe('dot-1575 asString/asNumber/numOf không lọt Infinity/NaN', () => {
  it('entry queno/zyts/ghf/zlf Infinity -> null, mã/tên Infinity/NaN -> null, 0 thật giữ', () => {
    const discharge = toDischargeEntry({ zyh: Infinity, xm: NaN, zyts: Infinity, cw: 0 });
    expect(discharge.zyh).toBeNull();
    expect(discharge.xm).toBeNull();
    expect(discharge.zyts).toBeNull();
    expect(discharge.cw).toBe('0');
    expect(toDischargeEntry({ zyts: 0 }).zyts).toBe(0);

    const inHos = mergeInHosSummary([{ zyh: '01000', zyts: -Infinity, xm: Infinity }]);
    expect(inHos?.zyts).toBeNull();
    expect(inHos?.xm).toBeNull();

    const upcoming = toUpcomingAppointment({ mzh: Infinity, queno: Infinity });
    expect(upcoming.mzh).toBeNull();
    expect(upcoming.queno).toBeNull();
    expect(toUpcomingAppointment({ queno: 0 }).queno).toBe(0);

    const identity = contactIdentityFromRow({ sex: Infinity, zjh: NaN, contPerPhoneNum: 0 });
    expect(identity.sex).toBeNull();
    expect(identity.zjh).toBeNull();
    expect(identity.contPerPhone).toBe('0');

    const summaryIdentity = identityFromRows([{ xm: Infinity, kh: NaN, mzh: '2410120860003' }], []);
    expect(summaryIdentity?.name).toBeNull();
    expect(summaryIdentity?.kh).toBeNull();
    expect(summaryIdentity?.mzh).toBe('2410120860003');

    const visits = mergeVisitTimeline(
      [{ mzh: '2410120860003', ghf: Infinity, zlf: NaN }],
      [{ mzh: '2410120860003', queno: Infinity, ksmc: NaN }],
    );
    expect(visits[0].ghf).toBeNull();
    expect(visits[0].zlf).toBeNull();
    expect(visits[0].queno).toBeNull();
    expect(visits[0].ksmc).toBeNull();

    const fees = feeByMzh([{ mzh: '2410120860003', ghf: Infinity, zlf: 15 }]);
    expect(fees.totalByMzh.get('2410120860003')).toBe(15);
  });

  it('numOf/presIdOf: chuỗi Infinity/1e999 và số Infinity không vào tổng/mã đơn', () => {
    expect(unpaidTotal([{ zje: Infinity }, { zje: 'Infinity' }, { zje: '1e999' }, { zje: 15 }])).toBe(15);
    expect(billItemsTotal([{ je: -Infinity }, { je: '6.50' }])).toBeCloseTo(6.5);
    expect(presIdOf({ cfnm: Infinity })).toBeNull();
    expect(presIdOf({ cfnm: NaN })).toBeNull();
    expect(presIdOf({ cfnm: 100000 })).toBe('100000');
    expect(presIdOf({ cfnm: 0 })).toBe('0');
  });

  it('tổng phí một phía Infinity -> null/0 đóng góp, không tổng Infinity/thiếu', () => {
    const entry = { ghf: 15, zlf: Infinity } as unknown as VisitTimelineEntry;
    expect(visitTotalFee(entry)).toBeNull();
    expect(visitTotalFee({ ghf: 0, zlf: 15 } as unknown as VisitTimelineEntry)).toBe(15);
    expect(visitTotalFee({ ghf: null, zlf: null } as unknown as VisitTimelineEntry)).toBeNull();
    expect(
      sumRegRecordFees([
        { ghf: Infinity, zlf: 10 },
        { ghf: 5, zlf: NaN },
      ]),
    ).toEqual({ visits: 2, totalFee: 15 });
  });
});

describe('dot-1575 nhãn/ngày/selector fail-closed', () => {
  it('flagLabel/mzzybzLabel/zybzLabel/displayIdentityValue không Mã trống/object', () => {
    for (const v of [{}, [], '   ', Infinity, NaN, null, undefined]) {
      expect(flagLabel(v)).toBe('—');
    }
    expect(flagLabel('2')).toBe('Mã 2');
    expect(flagLabel(2)).toBe('Mã 2');
    expect(flagLabel('1')).toBe('Có');
    expect(flagLabel(0)).toBe('Không');

    for (const v of ['   ', {}, [], 1, true] as never[]) {
      expect(mzzybzLabel(v)).toBe('Chưa có dữ liệu');
    }
    expect(mzzybzLabel('1')).toBe('Ngoại trú');
    expect(mzzybzLabel('9')).toContain('Mã 9');

    for (const v of ['   ', {}, [], 3, null] as never[]) {
      expect(zybzLabel(v)).toBe('—');
    }
    expect(zybzLabel('3')).toBe('Đã xuất viện (mã 3)');
    expect(zybzLabel('1')).toBe('Mã 1 (chưa rõ nghĩa)');

    expect(displayIdentityValue('   ', '12')).toBe('Mã 12');
    expect(displayIdentityValue({} as never, '12')).toBe('Mã 12');
    expect(displayIdentityValue('   ', '  ')).toBe('—');
    expect(displayIdentityValue('Nam', '1')).toBe('Nam');
    expect(displayIdentityValue(null, '12')).toBe('Mã 12');
  });

  it('formatDateVi/formatBirthDate/formatDischargeDate runtime lạ -> —, ngày thật giữ', () => {
    for (const v of ['   ', 20241012, {}, []] as never[]) {
      expect(formatDateVi(v)).toBe('—');
      expect(formatBirthDate(v)).toBe('—');
      expect(formatDischargeDate(v)).toBe('—');
    }
    expect(formatDateVi('2024-10-12')).toBe('12/10/2024');
    expect(formatBirthDate('1999-06-15')).toBe('15/06/1999');
    expect(formatDischargeDate('2024-10-24')).toBe('24/10/2024');
  });

  it('selectorPickValue chỉ khóa thật, nhãn/lọc không object thô', () => {
    for (const v of [{}, [], [5], true, false, Infinity, NaN, '   ', null, undefined]) {
      expect(selectorPickValue({ patid: v }, 'patid')).toBeNull();
    }
    expect(selectorPickValue({ patid: ' 123 ' }, 'patid')).toBe('123');
    expect(selectorPickValue({ patid: 0 }, 'patid')).toBe('0');
    expect(selectorPickedLabel({ blh: {}, xm: 'A Binh', nlshow: Infinity }, ['blh', 'xm', 'nlshow'])).toBe(
      'A Binh',
    );
    const rows = [{ bxCode: {}, Name: 'Cong ty A' }, { bxCode: 'BX01', Name: 'Cong ty B' }];
    expect(filterCommercialInsurance(rows, 'object')).toEqual([]);
    expect(filterCommercialInsurance(rows, 'bx01')).toHaveLength(1);
  });

  it('label/sort/stay/call runtime lạ không crash, queno NaN/null xếp cuối ổn định', () => {
    expect(doctorLabel({} as never)).toBe('Chưa phân bác sĩ');
    expect(doctorLabel('Nguyen Van A')).toBe('Nguyen Van A');
    expect(queueDeptLabel([] as never)).toBe('Chưa phân khoa');
    expect(isDischarged(3)).toBe(true); // dot-1901 fix-forward verify-1888: dot-1888 mo rong nhan so 3, assertion cu false mau thuan dot1888
    expect(isDischarged('3')).toBe(true);
    expect(stayBucket(Infinity)).toBe('Chưa rõ số ngày');
    expect(stayBucket(-Infinity)).toBe('Chưa rõ số ngày');
    expect(stayBucket(0)).toBe('<3 ngày');
    expect(stayBucket(8)).toBe('>7 ngày');

    const rows = [{ queno: NaN }, { queno: 3 }, { queno: null }, { queno: 0 }, { queno: Infinity }];
    const sorted = [...rows].sort(compareQueueByQueno).map((r) => r.queno);
    expect(sorted.slice(0, 2)).toEqual([0, 3]);
    expect(compareQueueByQueno({ queno: null }, { queno: null })).toBe(0);
    expect(compareQueueByQueno({ queno: NaN }, { queno: Infinity })).toBe(0);

    expect(buildCallAnnouncement({ queno: 3, brxm: {} as never, ksmc: [] as never })).toBe('Mời số 3');
    expect(buildCallAnnouncement({ queno: 0, brxm: 'A Binh', ksmc: 'Khoa Noi' })).toContain('Mời số 0');
  });
});

describe('dot-1575 bản sao val/cell/text ở component', () => {
  it('LisReport/InHosPatient dùng helper chung, OrderAmt không tiền giả từ bool/array', () => {
    const lis = src('components/LisReportSearch.tsx');
    expect(lis).toContain('formatStatementValue(v)');
    expect(lis).not.toContain('return String(v)');

    const inHosPatient = src('components/InHosPatientSearch.tsx');
    expect(inHosPatient).toContain('formatCountValue(r.zyts)');
    expect(inHosPatient).not.toContain('(r.zyts ??');

    const order = src('components/OrderSearch.tsx');
    // dot-1985: OrderAmt qua decimalValueOf (dot-1664) thay guard chuỗi cũ.
    expect(order).toContain('const n = decimalValueOf(v);');
    expect(order).toContain("if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();");
    // dot-1985: 'Number(v)' chỉ còn trong comment giải thích dot-1575.
    expect(order).not.toContain('= Number(v)');
    expect(order).not.toContain('return Number(v)');
    expect(order).not.toContain('return String(v)');
  });

  it('cell/text/InHosSummary/Shift/BookId/SettParity chặn object/trống/Infinity', () => {
    for (const rel of [
      'components/ChargeItemCatalog.tsx',
      'components/DepartmentCatalog.tsx',
      'app/nguoi-dung/UsersClient.tsx',
      'app/nguoi-dung/[account]/UserDetailClient.tsx',
    ]) {
      const t = src(rel);
      expect(t).toContain("typeof v === 'number') return Number.isFinite(v) ? String(v) : '—'");
      expect(t).not.toContain('return String(v);\n}');
    }
    const summary = src('components/InHosSummary.tsx');
    expect(summary).toContain('if (!Number.isFinite(v)) return');
    expect(summary).toContain("typeof v !== 'string' || v.trim() === ''");
    expect(src('components/ShiftHandoverBoard.tsx')).toContain(
      "typeof v === 'number' && Number.isFinite(v)",
    );
    const upcoming = src('components/UpcomingAppointments.tsx');
    expect(upcoming).toContain('Number.isFinite(r.BookId)');
    expect(upcoming).not.toContain('String(r.BookId).trim()');
    const parity = src('components/SettParityPanel.tsx');
    expect(parity).toContain("if (typeof v === 'object') return '—';");
    expect(parity).toContain("if (typeof v === 'number' && !Number.isFinite(v)) return '—';");
  });
});
