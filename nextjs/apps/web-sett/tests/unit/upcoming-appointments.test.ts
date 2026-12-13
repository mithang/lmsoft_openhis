import { describe, expect, it } from 'vitest';
import {
  appointmentKeyOf,
  daysUntil,
  partitionAppointments,
  toUpcomingAppointment,
  upcomingMissingLabels,
  type UpcomingAppointment,
} from '@/lib/upcoming-appointments';

/**
 * Unit test logic thuần lịch khám sắp tới (lib/upcoming-appointments.ts).
 * Dữ liệu mẫu lấy đúng shape + giá trị probe live 2026-12-12 qua Sett.API
 * 7002 (q=2410120860003: 1 dòng registration thật "A Binh", Khoa Noi,
 * queno 3, ghsj 2024-10-12 17:08:11, mjzbzValue "普通门诊" thô; q=10000:
 * 0 dòng) + fixture ghsj tương lai 2030-01-15 (không bịa vào production —
 * chỉ dùng trong test để chứng minh logic lọc đúng).
 * Không gọi Sett.API thật, không gọi BFF.
 */

// 1 dòng registration thật q=2410120860003 (đã qua so với mọi "now" sau 2024).
const PAST_ROW = {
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
  kh: '10000',
  jiuzhenbz: '1',
  jiuzhenbzValue: '待就诊',
};

// Fixture tương lai: 2 lịch 2030 (15/01 sớm hơn 20/02) + 1 lịch 2031.
const FUTURE_ROWS = [
  {
    mzh: '3000000000002',
    brxm: 'Benh nhan B',
    ksmc: 'Khoa Ngoai',
    ysxm: 'BS Tran',
    ghsj: '2030-02-20 09:00:00',
    mjzbz: '1',
    mjzbzValue: '普通门诊',
    brxzmc: 'Tu chi tra',
    queno: 5,
    kh: '20000',
  },
  {
    mzh: '3000000000001',
    brxm: 'Benh nhan A',
    ksmc: 'Khoa Noi',
    ysxm: 'BS Nguyen',
    ghsj: '2030-01-15 08:30:00',
    mjzbz: '1',
    mjzbzValue: '普通门诊',
    brxzmc: 'Tu chi tra',
    queno: 2,
    kh: '20000',
  },
  {
    mzh: '3000000000003',
    brxm: 'Benh nhan C',
    ksmc: 'Khoa Nhi',
    ysxm: null,
    ghsj: '2031-05-01 10:00:00',
    mjzbz: '1',
    mjzbzValue: '普通门诊',
    brxzmc: 'Tu chi tra',
    queno: 1,
    kh: '20000',
  },
];

// "now" cố định giữa 2024 và 2030 để test không phụ thuộc ngày chạy.
const NOW = new Date('2026-12-12T05:00:00+07:00').getTime();

describe('toUpcomingAppointment', () => {
  it('chuẩn hóa đúng field dòng registration thật (giữ giá trị thô, không dịch)', () => {
    const a = toUpcomingAppointment(PAST_ROW);
    expect(a.mzh).toBe('2410120860003');
    expect(a.name).toBe('A Binh');
    expect(a.ksmc).toBe('Khoa Noi');
    expect(a.queno).toBe(3);
    expect(a.visitDate).toBe('2024-10-12 17:08:11');
    expect(a.visitMs).toBe(new Date('2024-10-12T17:08:11+07:00').getTime());
    expect(a.mjzbzValue).toBe('普通门诊');
    expect(a.brxzmc).toBe('Tu chi tra');
    expect(a.jiuzhenbz).toBe('1');
    expect(a.ysxm).toBeNull();
  });

  it('ghsj null / rỗng -> visitMs null (không đoán ngày)', () => {
    expect(toUpcomingAppointment({ mzh: 'X1', ghsj: null }).visitMs).toBeNull();
    expect(toUpcomingAppointment({ mzh: 'X2' }).visitMs).toBeNull();
    expect(toUpcomingAppointment({ mzh: 'X3', ghsj: '  ' }).visitMs).toBeNull();
  });
});

describe('partitionAppointments', () => {
  it('dòng demo 2024-10-12 thật bị lọc ra khỏi sắp tới (rỗng thật trên demo)', () => {
    const p = partitionAppointments([PAST_ROW], NOW);
    expect(p.upcoming).toHaveLength(0);
    expect(p.past).toHaveLength(1);
    expect(p.past[0].mzh).toBe('2410120860003');
    expect(p.unknown).toHaveLength(0);
  });

  it('fixture ghsj tương lai 2030-01-15 lọt qua lọc + sắp xếp gần nhất lên đầu', () => {
    const p = partitionAppointments([...FUTURE_ROWS, PAST_ROW], NOW);
    expect(p.upcoming.map((a) => a.mzh)).toEqual(['3000000000001', '3000000000002', '3000000000003']);
    expect(p.upcoming[0].visitDate).toBe('2030-01-15 08:30:00');
    expect(p.past.map((a) => a.mzh)).toEqual(['2410120860003']);
  });

  it('ghsj không parse được xếp riêng unknown, không lọt vào sắp tới hay đã qua', () => {
    const p = partitionAppointments(
      [{ mzh: 'U1', ghsj: 'khong-phai-ngay' }, { mzh: 'U2', ghsj: '32/13/2030' }, ...FUTURE_ROWS.slice(0, 1)],
      NOW,
    );
    expect(p.upcoming).toHaveLength(1);
    expect(p.past).toHaveLength(0);
    expect(p.unknown.map((a) => a.mzh)).toEqual(['U1', 'U2']);
  });

  it('ghsj null xếp unknown, không bị coi là sắp tới', () => {
    const p = partitionAppointments([{ mzh: 'N1', ghsj: null }], NOW);
    expect(p.upcoming).toHaveLength(0);
    expect(p.unknown).toHaveLength(1);
  });

  it('dedupe theo mzh, giữ lần có ghsj sớm nhất', () => {
    const late = { ...FUTURE_ROWS[1], ghsj: '2030-06-01 08:30:00', queno: 9 };
    const p = partitionAppointments([late, FUTURE_ROWS[1]], NOW);
    expect(p.upcoming).toHaveLength(1);
    expect(p.upcoming[0].visitDate).toBe('2030-01-15 08:30:00');
    expect(p.upcoming[0].queno).toBe(2);
  });

  it('danh sách rỗng -> cả 3 mục rỗng (không bịa lịch)', () => {
    expect(partitionAppointments([], NOW)).toEqual({ upcoming: [], past: [], unknown: [] });
  });

  it('ghsj đúng bằng now -> đã qua (không tính là sắp tới)', () => {
    const nowStr = '2026-12-12 05:00:00';
    const p = partitionAppointments([{ mzh: 'E1', ghsj: nowStr }], NOW);
    expect(p.upcoming).toHaveLength(0);
    expect(p.past).toHaveLength(1);
  });
});

describe('daysUntil', () => {
  it('2030-01-15 cách 2026-12-12 đúng số ngày', () => {
    const visit = new Date('2030-01-15T08:30:00+07:00').getTime();
    expect(daysUntil(visit, NOW)).toBe(1130);
  });
  it('trong hôm nay -> 0; đã qua -> 0 (không âm)', () => {
    expect(daysUntil(NOW + 3_600_000, NOW)).toBe(0);
    expect(daysUntil(NOW - 1_000, NOW)).toBe(0);
  });
});

describe('appointmentKeyOf / upcomingMissingLabels', () => {
  it('khóa dedupe ưu tiên mzh, dòng không mzh khóa theo kh + ngày', () => {
    expect(appointmentKeyOf(PAST_ROW)).toBe('mzh:2410120860003');
    expect(appointmentKeyOf({ kh: '10000', ghsj: '2024-10-12 17:08:11' })).toBe('nokey:10000|2024-10-12 17:08:11');
  });

  it('ghi rõ field chưa có: bác sĩ null ở dòng thật -> thiếu bác sĩ', () => {
    const a = toUpcomingAppointment(PAST_ROW);
    expect(upcomingMissingLabels(a)).toEqual(['bác sĩ']);
    const full: UpcomingAppointment = {
      ...a,
      ysxm: 'BS Nguyen',
      ksmc: 'Khoa Noi',
      queno: 3,
      mjzbzValue: '普通门诊',
      brxzmc: 'Tu chi tra',
    };
    expect(upcomingMissingLabels(full)).toEqual([]);
  });
});
