import { describe, expect, it } from 'vitest';
import {
  compareVisits,
  distinctMzhs,
  mergeVisitTimeline,
  parseVisitDate,
  registrationCallsForMzhs,
  timelineRegRecordCalls,
  toggleCompareSelection,
  visitKeyOf,
  visitMissingLabels,
  visitTotalFee,
  type VisitTimelineEntry,
} from '@/lib/visit-timeline';

/**
 * Unit test logic thuần timeline lịch sử khám (lib/visit-timeline.ts).
 * Dữ liệu mẫu lấy đúng shape + giá trị probe live 2026-12-12 (kh=10000:
 * 4 dòng reg-record thật; q=2410120860003: 1 dòng registration thật).
 * Không gọi Sett.API thật, không gọi BFF.
 */

// 4 dòng reg-record thật kh=10000 (ghf/zlf/ghrq/mjzbz/brxz như probe).
const REG_RECORDS = [
  { mzh: '2410221740001', kh: '10000', xm: 'A Binh', blh: '11000', ghf: 0, zlf: 5, ghrq: '2024-10-22 17:33:16', brxz: '0', mjzbz: '12', ghzt: '1' },
  { mzh: '2410221410001', kh: '10000', xm: 'A Binh', blh: '11000', ghf: 0, zlf: 15, ghrq: '2024-10-22 11:25:35', brxz: '0', mjzbz: '1', ghzt: '1' },
  { mzh: '2410150920001', kh: '10000', xm: 'A Binh', blh: '11000', ghf: 0, zlf: 15, ghrq: '2024-10-15 16:38:49', brxz: '0', mjzbz: '1', ghzt: '1' },
  { mzh: '2410120860003', kh: '10000', xm: 'A Binh', blh: '11000', ghf: 0, zlf: 15, ghrq: '2024-10-12 17:08:11', brxz: '0', mjzbz: '1', ghzt: '1' },
];

// 1 dòng registration thật q=2410120860003 (Khoa Noi, queno 3, mjzbzValue thô).
// Field #37: giá trị thật đã đối chiếu qua BFF 2026-12-12 (sexValue "男",
// zjlxValue "身份证", maritalStatusValue "不详", statusValue "正常挂号";
// birth "2000-01-01", nlshow "25 tuoi", province "Thanh pho Thuong Hai",
// county/ADDRESS "Khu moi Pho Dong", sbbh "10000"; contPer*, city, ybjsh null).
const REGISTRATIONS = [
  {
    mzh: '2410120860003',
    blh: '11000',
    brxm: 'A Binh',
    ksmc: 'Khoa Noi',
    ysxm: null,
    ghsj: '2024-10-12 17:08:11',
    mjzbz: '1',
    mjzbzValue: '普通门诊',
    brxz: '0',
    brxzmc: 'Tu chi tra',
    queno: 3,
    sex: '1',
    sexValue: '男',
    birth: '2000-01-01',
    nlshow: '25 tuoi',
    province: 'Thanh pho Thuong Hai',
    city: null,
    county: 'Khu moi Pho Dong',
    ADDRESS: 'Khu moi Pho Dong',
    contPerName: null,
    contPerPhoneNum: null,
    contPerRel: null,
    contPerRelValue: null,
    zjlx: '01',
    zjlxValue: '身份证',
    zjh: '142726200001010001',
    maritalStatus: '9',
    maritalStatusValue: '不详',
    status: '1',
    statusValue: '正常挂号',
    ybjsh: null,
    sbbh: '10000',
  },
];

describe('timelineRegRecordCalls', () => {
  it('pha 1: 2 lần gọi reg-record đúng field gốc kh + mzh, không endpoint ghi', () => {
    const calls = timelineRegRecordCalls('10000');
    expect(calls).toHaveLength(2);
    expect(calls.map((c) => c.url)).toEqual(['/api/sett/reg-record?kh=10000', '/api/sett/reg-record?mzh=10000']);
    expect(calls.every((c) => c.section === 'reg-record')).toBe(true);
    expect(calls.some((c) => /pay|order-create|locker|booking/i.test(c.url))).toBe(false);
  });
  it('chuẩn hóa mã (cắt khoảng trắng) trước khi gọi', () => {
    expect(timelineRegRecordCalls(' 10000 ').map((c) => c.url)).toEqual([
      '/api/sett/reg-record?kh=10000',
      '/api/sett/reg-record?mzh=10000',
    ]);
  });
});

describe('registrationCallsForMzhs', () => {
  it('1 lần gọi registration cho mỗi mzh riêng biệt, q=mzh', () => {
    const calls = registrationCallsForMzhs(['2410120860003', '2410150920001', '2410120860003']);
    expect(calls).toHaveLength(2);
    expect(calls[0].url).toBe('/api/sett/registration?q=2410120860003&rows=50&page=1');
    expect(calls[1].url).toBe('/api/sett/registration?q=2410150920001&rows=50&page=1');
  });
  it('bỏ mã rỗng, tối đa 50 mzh', () => {
    const many = Array.from({ length: 60 }, (_, i) => `M${i}`);
    expect(registrationCallsForMzhs(['', '  ', ...many])).toHaveLength(50);
  });
});

describe('distinctMzhs / visitKeyOf', () => {
  it('lấy mzh riêng biệt theo thứ tự xuất hiện', () => {
    expect(distinctMzhs(REG_RECORDS)).toEqual([
      '2410221740001',
      '2410221410001',
      '2410150920001',
      '2410120860003',
    ]);
  });
  it('khóa gộp là mzh; dòng không có mzh khóa riêng theo kh + ngày', () => {
    expect(visitKeyOf({ mzh: '2410120860003' })).toBe('mzh:2410120860003');
    expect(visitKeyOf({ kh: '10000', ghrq: '2024-10-12 17:08:11' })).toBe('nokey:10000|2024-10-12 17:08:11');
  });
});

describe('parseVisitDate', () => {
  it('chuỗi naive Sett.API hiểu là giờ Việt Nam, sắp xếp đúng thứ tự', () => {
    const a = parseVisitDate('2024-10-22 17:33:16');
    const b = parseVisitDate('2024-10-22 11:25:35');
    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    expect(a! > b!).toBe(true);
    // Cùng ngày giờ đó dạng ISO T cũng parse được, cùng mốc.
    expect(parseVisitDate('2024-10-22T17:33:16')).toBe(a);
  });
  it('chuỗi rỗng / không parse được -> null', () => {
    expect(parseVisitDate(null)).toBeNull();
    expect(parseVisitDate('')).toBeNull();
    expect(parseVisitDate('không phải ngày')).toBeNull();
  });
});

describe('mergeVisitTimeline', () => {
  it('gộp 4 reg-record + 1 registration thành 4 lần khám, mới nhất lên đầu', () => {
    const timeline = mergeVisitTimeline(REG_RECORDS, REGISTRATIONS);
    expect(timeline).toHaveLength(4);
    expect(timeline.map((e) => e.mzh)).toEqual([
      '2410221740001',
      '2410221410001',
      '2410150920001',
      '2410120860003',
    ]);
  });
  it('lần khám 2410120860003 được bổ sung khoa/số thứ tự/đối tượng từ registration', () => {
    const timeline = mergeVisitTimeline(REG_RECORDS, REGISTRATIONS);
    const last = timeline.find((e) => e.mzh === '2410120860003')!;
    expect(last.ksmc).toBe('Khoa Noi');
    expect(last.queno).toBe(3);
    expect(last.brxzmc).toBe('Tu chi tra');
    expect(last.mjzbzValue).toBe('普通门诊');
    expect(last.sources).toEqual(['reg-record', 'registration']);
    expect(last.ghf).toBe(0);
    expect(last.zlf).toBe(15);
  });
  it('#37: lần khám 2410120860003 giữ đủ field liên hệ/nhân thân từ registration, null giữ null', () => {
    const timeline = mergeVisitTimeline(REG_RECORDS, REGISTRATIONS);
    const last = timeline.find((e) => e.mzh === '2410120860003')!;
    expect(last.sex).toBe('1');
    expect(last.sexValue).toBe('男');
    expect(last.birth).toBe('2000-01-01');
    expect(last.nlshow).toBe('25 tuoi');
    expect(last.province).toBe('Thanh pho Thuong Hai');
    expect(last.city).toBeNull();
    expect(last.county).toBe('Khu moi Pho Dong');
    expect(last.address).toBe('Khu moi Pho Dong');
    expect(last.contPerName).toBeNull();
    expect(last.contPerPhone).toBeNull();
    expect(last.contPerRel).toBeNull();
    expect(last.contPerRelValue).toBeNull();
    expect(last.contactNum).toBeNull();
    expect(last.zjlx).toBe('01');
    expect(last.zjlxValue).toBe('身份证');
    expect(last.zjh).toBe('142726200001010001');
    expect(last.maritalStatus).toBe('9');
    expect(last.maritalStatusValue).toBe('不详');
    expect(last.status).toBe('1');
    expect(last.statusValue).toBe('正常挂号');
    expect(last.ybjsh).toBeNull();
    expect(last.sbbh).toBe('10000');
  });
  it('#37: lần khám chỉ có reg-record thì field liên hệ/nhân thân null hết (reg-record không trả)', () => {
    const timeline = mergeVisitTimeline(REG_RECORDS, REGISTRATIONS);
    const first = timeline.find((e) => e.mzh === '2410221740001')!;
    expect(first.sex).toBeNull();
    expect(first.sexValue).toBeNull();
    expect(first.birth).toBeNull();
    expect(first.nlshow).toBeNull();
    expect(first.province).toBeNull();
    expect(first.city).toBeNull();
    expect(first.county).toBeNull();
    expect(first.address).toBeNull();
    expect(first.contPerName).toBeNull();
    expect(first.contPerPhone).toBeNull();
    expect(first.contPerRel).toBeNull();
    expect(first.contPerRelValue).toBeNull();
    expect(first.contactNum).toBeNull();
    expect(first.zjlx).toBeNull();
    expect(first.zjlxValue).toBeNull();
    expect(first.zjh).toBeNull();
    expect(first.maritalStatus).toBeNull();
    expect(first.maritalStatusValue).toBeNull();
    expect(first.status).toBeNull();
    expect(first.statusValue).toBeNull();
    expect(first.ybjsh).toBeNull();
    expect(first.sbbh).toBeNull();
  });
  it('lần khám chỉ có reg-record thì field đăng ký để trống, ghi rõ nguồn', () => {
    const timeline = mergeVisitTimeline(REG_RECORDS, REGISTRATIONS);
    const first = timeline.find((e) => e.mzh === '2410221740001')!;
    expect(first.ksmc).toBeNull();
    expect(first.ysxm).toBeNull();
    expect(first.queno).toBeNull();
    expect(first.sources).toEqual(['reg-record']);
    expect(visitMissingLabels(first)).toContain('khoa');
    expect(visitMissingLabels(first)).toContain('bác sĩ');
    expect(visitMissingLabels(first)).toContain('số thứ tự');
  });
  it('lần khám chỉ có registration vẫn hiển thị (không mất dòng)', () => {
    const timeline = mergeVisitTimeline([], REGISTRATIONS);
    expect(timeline).toHaveLength(1);
    expect(timeline[0].sources).toEqual(['registration']);
    expect(timeline[0].visitDate).toBe('2024-10-12 17:08:11');
    expect(timeline[0].ghf).toBeNull();
    expect(visitMissingLabels(timeline[0])).toContain('phí khám đã trả');
  });
  it('dòng trùng (gọi kh và mzh cùng trả) không nhân đôi lần khám', () => {
    const timeline = mergeVisitTimeline([...REG_RECORDS, { ...REG_RECORDS[0] }], REGISTRATIONS);
    expect(timeline).toHaveLength(4);
  });
  it('không có dòng nào -> timeline rỗng (không bịa lần khám)', () => {
    expect(mergeVisitTimeline([], [])).toEqual([]);
  });
  it('lần khám không có ngày xếp cuối, không vỡ sắp xếp', () => {
    const timeline = mergeVisitTimeline(
      [{ mzh: 'X1', kh: '10000', xm: 'A Binh' }, ...REG_RECORDS],
      REGISTRATIONS,
    );
    expect(timeline).toHaveLength(5);
    expect(timeline[4].mzh).toBe('X1');
  });
});

describe('visitTotalFee', () => {
  it('ghf + zlf; chỉ có 1 trong 2 thì cộng phần có', () => {
    const base: VisitTimelineEntry = {
      mzh: '1',
      kh: '10000',
      name: 'A Binh',
      blh: null,
      visitDate: null,
      ksmc: null,
      ysxm: null,
      queno: null,
      ghf: 0,
      zlf: 5,
      brxz: null,
      brxzmc: null,
      mjzbz: null,
      mjzbzValue: null,
      ghzt: null,
      sex: null,
      sexValue: null,
      birth: null,
      nlshow: null,
      province: null,
      city: null,
      county: null,
      address: null,
      contPerName: null,
      contPerPhone: null,
      contPerRel: null,
      contPerRelValue: null,
      contactNum: null,
      zjlx: null,
      zjlxValue: null,
      zjh: null,
      maritalStatus: null,
      maritalStatusValue: null,
      status: null,
      statusValue: null,
      ybjsh: null,
      sbbh: null,
      sources: ['reg-record'],
    };
    expect(visitTotalFee(base)).toBe(5);
    expect(visitTotalFee({ ...base, ghf: null, zlf: null })).toBeNull();
    expect(visitTotalFee({ ...base, ghf: 20000, zlf: 15000 })).toBe(35000);
  });
});

describe('compareVisits — so sánh 2 lần khám #33 (chỉ hành chính + phí)', () => {
  const timeline = mergeVisitTimeline(REG_RECORDS, REGISTRATIONS);
  const newest = timeline.find((e) => e.mzh === '2410221740001')!;
  const withDept = timeline.find((e) => e.mzh === '2410120860003')!;

  it('đủ 9 field hành chính + phí, không field lâm sàng nào (chẩn đoán/vitals/đơn thuốc)', () => {
    const rows = compareVisits(newest, withDept);
    expect(rows.map((r) => r.key)).toEqual([
      'visitDate',
      'ksmc',
      'ysxm',
      'queno',
      'ghf',
      'zlf',
      'totalFee',
      'brxzmc',
      'status',
    ]);
    expect(rows.map((r) => r.label).join(' ')).not.toMatch(/vitals|đơn thuốc|chẩn đoán lâm sàng/i);
  });

  it('ô khác nhau -> different=true (ngày, khoa, số thứ tự, phí, đối tượng, trạng thái); ô giống -> false', () => {
    const rows = compareVisits(newest, withDept);
    const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
    // 22/10 17:33 vs 12/10 17:08 — khác ngày.
    expect(byKey.visitDate.different).toBe(true);
    expect(byKey.visitDate.a).toContain('22/10/2024');
    expect(byKey.visitDate.b).toContain('12/10/2024');
    // Khoa: lần mới chỉ có reg-record (null) vs Khoa Noi.
    expect(byKey.ksmc.a).toBe('—');
    expect(byKey.ksmc.b).toBe('Khoa Noi');
    expect(byKey.ksmc.different).toBe(true);
    // Số thứ tự: null vs 3.
    expect(byKey.queno.a).toBe('—');
    expect(byKey.queno.b).toBe('3');
    expect(byKey.queno.different).toBe(true);
    // ghf 0 = 0 giống nhau; zlf 5 vs 15 khác nhau; tổng 5 ₫ vs 15 ₫ khác nhau.
    expect(byKey.ghf.a).toBe(byKey.ghf.b);
    expect(byKey.ghf.different).toBe(false);
    expect(byKey.zlf.different).toBe(true);
    // formatVND dùng NBSP (U+00A0) trước ₫ theo Intl vi-VN — chuẩn hóa khoảng trắng khi assert.
    expect(byKey.totalFee.a.replace(/\s/g, ' ')).toContain('5 ₫');
    expect(byKey.totalFee.b.replace(/\s/g, ' ')).toContain('15 ₫');
    expect(byKey.totalFee.different).toBe(true);
    // Đối tượng: lần mới chỉ có mã brxz "0" vs "Tu chi tra".
    expect(byKey.brxzmc.b).toBe('Tu chi tra');
    expect(byKey.brxzmc.different).toBe(true);
    // Trạng thái: lần mới mjzbz 12 (chưa có giá trị) vs "普通门诊" thô — giữ nguyên, không dịch.
    expect(byKey.status.b).toBe('普通门诊');
    expect(byKey.status.different).toBe(true);
  });

  it('hai lần khám giống hệt nhau -> không ô nào khác; thiếu phí cả hai -> "—" và không khác', () => {
    const same = compareVisits(newest, { ...newest });
    expect(same.every((r) => r.different === false)).toBe(true);
    const noFeeA: VisitTimelineEntry = { ...newest, ghf: null, zlf: null };
    const noFeeB: VisitTimelineEntry = { ...withDept, ghf: null, zlf: null };
    const rows = compareVisits(noFeeA, noFeeB);
    const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
    expect(byKey.ghf.a).toBe('—');
    expect(byKey.ghf.b).toBe('—');
    expect(byKey.ghf.different).toBe(false);
    expect(byKey.totalFee.a).toBe('—');
    expect(byKey.totalFee.different).toBe(false);
    // Thiếu phí một bên thì khác nhau (null vs 15).
    const oneMissing = compareVisits(noFeeA, withDept);
    expect(oneMissing.find((r) => r.key === 'zlf')!.different).toBe(true);
    expect(oneMissing.find((r) => r.key === 'totalFee')!.different).toBe(true);
  });

  it('toggleCompareSelection: tối đa 2, bấm lại để bỏ chọn', () => {
    expect(toggleCompareSelection([], 'A')).toEqual(['A']);
    expect(toggleCompareSelection(['A'], 'B')).toEqual(['A', 'B']);
    expect(toggleCompareSelection(['A', 'B'], 'C')).toEqual(['A', 'B']);
    expect(toggleCompareSelection(['A', 'B'], 'A')).toEqual(['B']);
    expect(toggleCompareSelection(['A'], 'A')).toEqual([]);
  });
});
