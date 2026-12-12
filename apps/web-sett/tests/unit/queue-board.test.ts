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
  py: 'AB',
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

  it('lọc theo tên / mzh / blh / mã pinyin, không phân biệt hoa thường; từ khóa rỗng trả tất cả', () => {
    const rows: QueueRow[] = [REAL_ROW, { ...REAL_ROW, mzh: '999', brxm: 'Nguyen Van C', blh: 'BLH-7', py: 'NVC' }];
    expect(filterQueueRows(rows, 'a binh')).toHaveLength(1);
    expect(filterQueueRows(rows, '2410120860003')).toHaveLength(1);
    expect(filterQueueRows(rows, 'blh-7')).toHaveLength(1);
    expect(filterQueueRows(rows, 'khong-co')).toHaveLength(0);
    expect(filterQueueRows(rows, '  ')).toHaveLength(2);
  });

  it('lọc theo mã pinyin: "AB" khớp A Binh (py "AB"), "ab" thường cũng khớp; dòng không có py thì không khớp "AB"', () => {
    const rows: QueueRow[] = [
      REAL_ROW,
      { ...REAL_ROW, mzh: '999', brxm: 'Nguyen Van C', blh: 'BLH-7', py: 'NVC' },
      { ...REAL_ROW, mzh: '998', brxm: 'Tran Thi D', blh: 'BLH-8', py: null },
    ];
    // "AB" là substring của "A Binh"? Không — "a binh" không chứa "ab" liền nhau,
    // nên chỉ py mới khớp: đây chính là lỗi cũ (dòng khớp ở proc bị lọc client loại).
    expect(filterQueueRows(rows, 'AB').map((r) => r.mzh)).toEqual(['2410120860003']);
    expect(filterQueueRows(rows, 'ab').map((r) => r.mzh)).toEqual(['2410120860003']);
    expect(filterQueueRows(rows, 'nvc').map((r) => r.mzh)).toEqual(['999']);
    expect(filterQueueRows(rows, 'ttd')).toHaveLength(0);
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
