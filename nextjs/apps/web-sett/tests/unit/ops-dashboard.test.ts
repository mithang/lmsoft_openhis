import { describe, expect, it } from 'vitest';
import {
  countBy,
  deptLabel,
  doctorLabel,
  isDischarged,
  parseSettDateTime,
  stayBucket,
  statusLabel,
  summarizeInHos,
  summarizeOpd,
  wardLabel,
} from '@/lib/ops-dashboard';

/**
 * Unit test logic thuần dashboard vận hành (lib/ops-dashboard.ts).
 * Dữ liệu mẫu lấy đúng shape + giá trị probe live 2026-12-12 qua BFF sau
 * login 1 lần đúng (Sett.API 7002, không cần JWT):
 * - registration không lọc: 1 dòng thật mzh 2410120860003 "A Binh",
 *   ksmc "Khoa Noi", ysxm null, ghsj "2024-10-12 17:08:11", mjzbz "1",
 *   mjzbzValue "普通门诊" thô, queno 3.
 * - in-hos-patients không lọc: 1 dòng thật zyh 01000, xm "阿炳" thô,
 *   bqmc "Khu 1 Khoa Noi", cw "01", ryrq "2024-10-16 16:28:56",
 *   cyrq "2024-10-24 00:00:00", zyts 8, zybz "3" (đã xuất viện).
 * Các dòng phụ thêm (2030, khoa/bác sĩ khác, zyts 2/5/null) chỉ dùng trong
 * test để chứng minh logic gom nhóm — không bịa vào production.
 * Không gọi Sett.API thật, không gọi BFF.
 */

const DEMO_OPD = {
  mzh: '2410120860003',
  brxm: 'A Binh',
  ksmc: 'Khoa Noi',
  ysxm: null,
  ghsj: '2024-10-12 17:08:11',
  mjzbz: '1',
  mjzbzValue: '普通门诊',
  queno: 3,
};

const DEMO_INHOS = {
  zyh: '01000',
  xm: '阿炳',
  bqmc: 'Khu 1 Khoa Noi',
  cw: '01',
  ryrq: '2024-10-16 16:28:56',
  cyrq: '2024-10-24 00:00:00',
  zyts: 8,
  zybz: '3',
};

describe('summarizeOpd — demo thật 1 ca chờ khám', () => {
  it('tổng 1, Khoa Noi 1, chưa phân bác sĩ 1, trạng thái giữ nhãn thô, sớm = muộn = 12/10/2024 17:08:11', () => {
    const s = summarizeOpd([DEMO_OPD]);
    expect(s.total).toBe(1);
    expect(s.byDept).toEqual([{ label: 'Khoa Noi', count: 1 }]);
    expect(s.byDoctor).toEqual([{ label: 'Chưa phân bác sĩ', count: 1 }]);
    expect(s.byStatus).toEqual([{ label: '普通门诊', count: 1 }]);
    expect(s.earliestGhsj).toBe('2024-10-12 17:08:11');
    expect(s.latestGhsj).toBe('2024-10-12 17:08:11');
    expect(s.unknownTimeCount).toBe(0);
  });

  it('rỗng thật -> tổng 0, không sớm/muộn, không nhóm nào', () => {
    const s = summarizeOpd([]);
    expect(s).toEqual({
      total: 0,
      byDept: [],
      byDoctor: [],
      byStatus: [],
      earliestGhsj: null,
      latestGhsj: null,
      unknownTimeCount: 0,
    });
  });

  it('gom nhóm nhiều ca: đếm theo khoa/bác sĩ/trạng thái, sớm/muộn đúng, ca không ngày không xếp', () => {
    const rows = [
      DEMO_OPD,
      { ...DEMO_OPD, mzh: '3000000000001', ksmc: 'Khoa Ngoai', ysxm: 'BS Tran', ghsj: '2030-01-15 08:30:00', mjzbz: '2', mjzbzValue: 'Khám chuyên khoa' },
      { ...DEMO_OPD, mzh: '3000000000002', ksmc: 'Khoa Noi', ysxm: 'BS Nguyen', ghsj: '2030-02-20 09:00:00', mjzbz: '1', mjzbzValue: '普通门诊' },
      { ...DEMO_OPD, mzh: '3000000000003', ksmc: null, ysxm: 'BS Nguyen', ghsj: null, mjzbz: null, mjzbzValue: null },
    ];
    const s = summarizeOpd(rows);
    expect(s.total).toBe(4);
    expect(s.byDept).toEqual([
      { label: 'Khoa Noi', count: 2 },
      { label: 'Chưa phân khoa', count: 1 },
      { label: 'Khoa Ngoai', count: 1 },
    ]);
    expect(s.byDoctor).toEqual([
      { label: 'BS Nguyen', count: 2 },
      { label: 'BS Tran', count: 1 },
      { label: 'Chưa phân bác sĩ', count: 1 },
    ]);
    expect(s.byStatus).toEqual([
      { label: '普通门诊', count: 2 },
      { label: 'Chưa rõ trạng thái', count: 1 },
      { label: 'Khám chuyên khoa', count: 1 },
    ]);
    expect(s.earliestGhsj).toBe('2024-10-12 17:08:11');
    expect(s.latestGhsj).toBe('2030-02-20 09:00:00');
    expect(s.unknownTimeCount).toBe(1);
  });
});

describe('summarizeInHos — demo thật 1 BN đã xuất viện', () => {
  it('tổng 1, đang nằm 0, đã xuất viện 1, khu trống (BN đã ra không chiếm khu), zyts 8 -> >7 ngày: 1', () => {
    const s = summarizeInHos([DEMO_INHOS]);
    expect(s.total).toBe(1);
    expect(s.currentlyIn).toBe(0);
    expect(s.discharged).toBe(1);
    expect(s.byWard).toEqual([]);
    expect(s.stayDistribution).toEqual([{ label: '>7 ngày', count: 1 }]);
  });

  it('rỗng thật -> tổng 0, không nhóm nào', () => {
    const s = summarizeInHos([]);
    expect(s).toEqual({ total: 0, currentlyIn: 0, discharged: 0, byWard: [], stayDistribution: [] });
  });

  it('phân bố zyts <3 / 3–7 / >7 / chưa rõ + khu chỉ tính BN đang nằm', () => {
    const rows = [
      DEMO_INHOS,
      { ...DEMO_INHOS, zyh: '01001', bqmc: 'Khu 1 Khoa Noi', zyts: 2, zybz: '1' },
      { ...DEMO_INHOS, zyh: '01002', bqmc: 'Khu 2 Khoa Ngoai', zyts: 5, zybz: null },
      { ...DEMO_INHOS, zyh: '01003', bqmc: null, zyts: null, zybz: '2' },
    ];
    const s = summarizeInHos(rows);
    expect(s.total).toBe(4);
    expect(s.currentlyIn).toBe(3);
    expect(s.discharged).toBe(1);
    expect(s.byWard).toEqual([
      { label: 'Chưa phân khu', count: 1 },
      { label: 'Khu 1 Khoa Noi', count: 1 },
      { label: 'Khu 2 Khoa Ngoai', count: 1 },
    ]);
    expect(s.stayDistribution).toEqual([
      { label: '<3 ngày', count: 1 },
      { label: '3–7 ngày', count: 1 },
      { label: '>7 ngày', count: 1 },
      { label: 'Chưa rõ số ngày', count: 1 },
    ]);
  });
});

describe('helper lẻ', () => {
  it('stayBucket: biên 3 và 7 thuộc nhóm 3–7; null -> chưa rõ', () => {
    expect(stayBucket(0)).toBe('<3 ngày');
    expect(stayBucket(2)).toBe('<3 ngày');
    expect(stayBucket(3)).toBe('3–7 ngày');
    expect(stayBucket(7)).toBe('3–7 ngày');
    expect(stayBucket(8)).toBe('>7 ngày');
    expect(stayBucket(null)).toBe('Chưa rõ số ngày');
    expect(stayBucket(undefined)).toBe('Chưa rõ số ngày');
  });

  it('isDischarged: chỉ "3" là đã xuất viện, mã khác/null không đoán', () => {
    expect(isDischarged('3')).toBe(true);
    expect(isDischarged('1')).toBe(false);
    expect(isDischarged(null)).toBe(false);
    expect(isDischarged(undefined)).toBe(false);
  });

  it('parseSettDateTime: "2024-10-12 17:08:11" đọc được, chuỗi rác -> null', () => {
    expect(parseSettDateTime('2024-10-12 17:08:11')).not.toBeNull();
    expect(parseSettDateTime('không phải ngày')).toBeNull();
    expect(parseSettDateTime(null)).toBeNull();
    expect(parseSettDateTime('')).toBeNull();
  });

  it('nhãn fallback: khoa/bác sĩ/khu/trạng thái trống -> nhóm riêng, không bịa tên', () => {
    expect(deptLabel(null)).toBe('Chưa phân khoa');
    expect(deptLabel('  ')).toBe('Chưa phân khoa');
    expect(doctorLabel(undefined)).toBe('Chưa phân bác sĩ');
    expect(wardLabel('')).toBe('Chưa phân khu');
    expect(statusLabel(null, null)).toBe('Chưa rõ trạng thái');
    expect(statusLabel(null, '9')).toBe('Mã 9');
    expect(statusLabel('普通门诊', '1')).toBe('普通门诊');
  });

  it('countBy: xếp theo số lượng giảm dần rồi tên vi-VN', () => {
    expect(countBy([{ k: 'B' }, { k: 'A' }, { k: 'B' }], (r) => r.k)).toEqual([
      { label: 'B', count: 2 },
      { label: 'A', count: 1 },
    ]);
  });
});
