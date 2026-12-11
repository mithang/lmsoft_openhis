import { describe, expect, it } from 'vitest';
import { deptLabel, filterQueueRows, groupQueueByDept, queueRowKey } from '@/lib/queue-board';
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
};

describe('queue-board.ts — nhóm theo khoa + sắp xếp + lọc (tính năng #3)', () => {
  it('nhóm theo ksmc, dòng trong khoa xếp theo queno tăng dần', () => {
    const rows: QueueRow[] = [
      { ...REAL_ROW, queno: 5, brxm: 'B Binh' },
      REAL_ROW,
      { ...REAL_ROW, mzh: '2410120860004', brxm: 'C Binh', ksmc: 'Khoa Ngoai', queno: 1 },
      { ...REAL_ROW, mzh: '2410120860005', brxm: 'D Binh', ksmc: null, queno: 2 },
    ];
    const groups = groupQueueByDept(rows);
    expect(groups.map((g) => g.dept)).toEqual(['Chưa phân khoa', 'Khoa Ngoai', 'Khoa Noi']);
    const noi = groups.find((g) => g.dept === 'Khoa Noi')!;
    expect(noi.rows.map((r) => r.queno)).toEqual([3, 5]);
    expect(noi.rows[0]?.brxm).toBe('A Binh');
  });

  it('queno null xuống cuối, không làm vỡ sắp xếp', () => {
    const groups = groupQueueByDept([
      { ...REAL_ROW, queno: null },
      { ...REAL_ROW, mzh: 'x', queno: 1 },
    ]);
    expect(groups[0]?.rows.map((r) => r.queno)).toEqual([1, null]);
  });

  it('lọc theo tên / mzh / blh, không phân biệt hoa thường; từ khóa rỗng trả tất cả', () => {
    const rows: QueueRow[] = [REAL_ROW, { ...REAL_ROW, mzh: '999', brxm: 'Nguyen Van C', blh: 'BLH-7' }];
    expect(filterQueueRows(rows, 'a binh')).toHaveLength(1);
    expect(filterQueueRows(rows, '2410120860003')).toHaveLength(1);
    expect(filterQueueRows(rows, 'blh-7')).toHaveLength(1);
    expect(filterQueueRows(rows, 'khong-co')).toHaveLength(0);
    expect(filterQueueRows(rows, '  ')).toHaveLength(2);
  });

  it('danh sách rỗng -> không nhóm nào; deptLabel giữ nguyên chữ Trung mjzbzValue', () => {
    expect(groupQueueByDept([])).toEqual([]);
    expect(deptLabel('')).toBe('Chưa phân khoa');
    expect(deptLabel(null)).toBe('Chưa phân khoa');
    expect(REAL_ROW.mjzbzValue).toBe('普通门诊');
  });

  it('queueRowKey ưu tiên mzh, fallback tên + queno khi thiếu mzh', () => {
    expect(queueRowKey(REAL_ROW)).toBe('2410120860003');
    expect(queueRowKey({ brxm: 'A Binh', queno: 3 })).toBe('A Binh|3');
  });
});
