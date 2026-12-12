import { describe, expect, it } from 'vitest';
import { filterQueueRowsByDept, groupDeptWaiting, parseGhsj } from '@/lib/dept-waiting';
import type { QueueRow } from '@/lib/queue-board';

/** Dòng thật đã probe live (Sett.API 7002, mzh 2410120860003, queno 3). */
const REAL_ROW: QueueRow = {
  mzh: '2410120860003',
  blh: '11000',
  brxm: 'A Binh',
  ksmc: 'Khoa Noi',
  ysxm: null,
  ghsj: '2024-10-12 17:08:11',
  mjzbz: '1',
  mjzbzValue: '普通门诊',
  brxzmc: 'Tu chi tra',
  queno: 3,
  py: 'AB',
};

describe('dept-waiting.ts — gom khoa đang khám + giờ đăng ký sớm nhất (tính năng #34)', () => {
  it('groupDeptWaiting: gom đúng số ca + giờ sớm nhất; khoa xếp vi-VN; ksmc rỗng -> "Chưa phân khoa"; ghsj không parse được -> null', () => {
    const rows: QueueRow[] = [
      { ...REAL_ROW, queno: 5, brxm: 'B Binh', ghsj: '2024-10-12 17:30:00' },
      REAL_ROW,
      { ...REAL_ROW, mzh: '2410120860004', brxm: 'C Binh', ksmc: 'Khoa Ngoai', queno: 1, ghsj: '2024-10-12 16:00:00' },
      { ...REAL_ROW, mzh: '2410120860005', brxm: 'D Binh', ksmc: null, queno: 2, ghsj: '2024-10-12 18:00:00' },
      { ...REAL_ROW, mzh: '2410120860006', brxm: 'E Binh', ksmc: 'Khoa Mat', queno: 4, ghsj: 'khong-phai-gio' },
    ];
    const depts = groupDeptWaiting(rows);
    expect(depts.map((d) => d.dept)).toEqual(['Chưa phân khoa', 'Khoa Mat', 'Khoa Ngoai', 'Khoa Noi']);
    const noi = depts.find((d) => d.dept === 'Khoa Noi')!;
    expect(noi.waitingCount).toBe(2);
    expect(noi.earliestGhsj).toBe('2024-10-12 17:08:11');
    expect(depts.find((d) => d.dept === 'Khoa Ngoai')?.waitingCount).toBe(1);
    expect(depts.find((d) => d.dept === 'Khoa Ngoai')?.earliestGhsj).toBe('2024-10-12 16:00:00');
    expect(depts.find((d) => d.dept === 'Chưa phân khoa')?.earliestGhsj).toBe('2024-10-12 18:00:00');
    // Khoa chỉ có ghsj rác -> earliestGhsj null (vẫn đếm ca).
    expect(depts.find((d) => d.dept === 'Khoa Mat')?.waitingCount).toBe(1);
    expect(depts.find((d) => d.dept === 'Khoa Mat')?.earliestGhsj).toBeNull();
  });

  it('groupDeptWaiting: danh sách rỗng -> không khoa nào', () => {
    expect(groupDeptWaiting([])).toEqual([]);
  });

  it('parseGhsj: định dạng "2024-10-12 17:08:11" và ISO đều parse được, cùng mốc giờ (giờ địa phương +07:00)', () => {
    const a = parseGhsj('2024-10-12 17:08:11');
    const b = parseGhsj('2024-10-12T17:08:11');
    const c = parseGhsj('2024-10-12T17:08:11.000');
    expect(a).not.toBeNull();
    expect(a).toBe(b);
    expect(a).toBe(c);
    expect(new Date(a!).getUTCHours()).toBe(10); // 17:08 +07:00 = 10:08 UTC
  });

  it('parseGhsj: chuỗi rác / rỗng / null -> null', () => {
    expect(parseGhsj('khong-phai-gio')).toBeNull();
    expect(parseGhsj('')).toBeNull();
    expect(parseGhsj(null)).toBeNull();
    expect(parseGhsj(undefined)).toBeNull();
  });

  it('filterQueueRowsByDept: khớp không phân biệt hoa/thường, bỏ khoảng trắng thừa; ksmc rỗng khớp "Chưa phân khoa"', () => {
    const rows: QueueRow[] = [
      REAL_ROW,
      { ...REAL_ROW, mzh: '2410120860004', brxm: 'C Binh', ksmc: 'Khoa Ngoai', queno: 1 },
      { ...REAL_ROW, mzh: '2410120860005', brxm: 'D Binh', ksmc: null, queno: 2 },
    ];
    expect(filterQueueRowsByDept(rows, 'khoa noi').map((r) => r.mzh)).toEqual(['2410120860003']);
    expect(filterQueueRowsByDept(rows, '  KHOA NOI  ').map((r) => r.mzh)).toEqual(['2410120860003']);
    expect(filterQueueRowsByDept(rows, 'Chưa phân khoa').map((r) => r.mzh)).toEqual(['2410120860005']);
    expect(filterQueueRowsByDept(rows, 'Khoa Ngoai').map((r) => r.mzh)).toEqual(['2410120860004']);
  });

  it('filterQueueRowsByDept: khoa rỗng -> nguyên danh sách; khoa không có -> rỗng', () => {
    const rows: QueueRow[] = [REAL_ROW, { ...REAL_ROW, mzh: '2410120860004', brxm: 'C Binh', ksmc: 'Khoa Ngoai' }];
    expect(filterQueueRowsByDept(rows, '')).toHaveLength(2);
    expect(filterQueueRowsByDept(rows, '   ')).toHaveLength(2);
    expect(filterQueueRowsByDept(rows, 'Khoa Khong Co')).toHaveLength(0);
  });
});
