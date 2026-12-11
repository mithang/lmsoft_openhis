import { describe, expect, it } from 'vitest';
import {
  distinctMzhs,
  mergeVisitTimeline,
  parseVisitDate,
  registrationCallsForMzhs,
  timelineRegRecordCalls,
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
      sources: ['reg-record'],
    };
    expect(visitTotalFee(base)).toBe(5);
    expect(visitTotalFee({ ...base, ghf: null, zlf: null })).toBeNull();
    expect(visitTotalFee({ ...base, ghf: 20000, zlf: 15000 })).toBe(35000);
  });
});
