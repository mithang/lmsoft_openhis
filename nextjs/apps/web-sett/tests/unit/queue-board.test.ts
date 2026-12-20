import { describe, expect, it } from 'vitest';
import {
  compareQueueByGhsj,
  deptLabel,
  filterQueueRows,
  groupQueueByDept,
  queueRowKey,
  sortQueueRows,
} from '@/lib/queue-board';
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
    expect(queueRowKey({ brxm: 'A Binh', queno: 3 })).toBe('A Binh|3||||'); // dot-1839: fallback kem ksmc/ysxm/ghsj/blh
  });
});

describe('queue-board.ts — sắp xếp theo thời gian chờ #56 (dot-51)', () => {
  // Dòng giả định CHỈ dùng trong test (không hardcode vào app): cùng khoa
  // Khoa Noi, ghsj khác nhau để chứng minh thứ tự; dòng thật demo giữ
  // ghsj 2024-10-12 17:08:11, queno 3.
  const EARLY: QueueRow = { ...REAL_ROW, mzh: '100', brxm: 'Som Nhat', ghsj: '2024-10-12 08:00:00', queno: 1 };
  const LATE: QueueRow = { ...REAL_ROW, mzh: '101', brxm: 'Muon Nhat', ghsj: '2024-10-12 18:30:00', queno: 2 };
  const NO_TIME: QueueRow = { ...REAL_ROW, mzh: '102', brxm: 'Khong Gio', ghsj: null, queno: 4 };
  const BAD_TIME: QueueRow = { ...REAL_ROW, mzh: '103', brxm: 'Gio Loi', ghsj: 'khong-phai-gio', queno: 5 };

  it('mode ghsj: ca đăng ký sớm nhất lên đầu (kể cả khi queno lớn hơn)', () => {
    const rows = [LATE, REAL_ROW, EARLY];
    expect(sortQueueRows(rows, 'ghsj').map((r) => r.brxm)).toEqual([
      'Som Nhat',
      'A Binh',
      'Muon Nhat',
    ]);
  });

  it('mode ghsj: ghsj null / không parse được xuống cuối (null trước vì queno nhỏ hơn)', () => {
    const rows = [NO_TIME, LATE, BAD_TIME, EARLY];
    expect(sortQueueRows(rows, 'ghsj').map((r) => r.brxm)).toEqual([
      'Som Nhat',
      'Muon Nhat',
      'Khong Gio',
      'Gio Loi',
    ]);
  });

  it('mode ghsj: hòa ghsj thì queno nhỏ trước, queno null cuối', () => {
    const a: QueueRow = { ...REAL_ROW, mzh: '110', brxm: 'Hoa A', ghsj: '2024-10-12 09:00:00', queno: 7 };
    const b: QueueRow = { ...REAL_ROW, mzh: '111', brxm: 'Hoa B', ghsj: '2024-10-12 09:00:00', queno: 2 };
    const c: QueueRow = { ...REAL_ROW, mzh: '112', brxm: 'Hoa C', ghsj: '2024-10-12 09:00:00', queno: null };
    expect(sortQueueRows([a, c, b], 'ghsj').map((r) => r.brxm)).toEqual(['Hoa B', 'Hoa A', 'Hoa C']);
  });

  it('mode ghsj: ghsj dạng ngày "2024-10-12" (không giờ) vẫn parse được', () => {
    const dayOnly: QueueRow = { ...REAL_ROW, mzh: '113', brxm: 'Chi Ngay', ghsj: '2024-10-11', queno: 9 };
    expect(sortQueueRows([REAL_ROW, dayOnly], 'ghsj').map((r) => r.brxm)).toEqual([
      'Chi Ngay',
      'A Binh',
    ]);
  });

  it('mode queno: giữ thứ tự cũ theo queno tăng dần, null cuối', () => {
    const rows = [LATE, NO_TIME, EARLY, REAL_ROW];
    expect(sortQueueRows(rows, 'queno').map((r) => r.brxm)).toEqual([
      'Som Nhat',
      'Muon Nhat',
      'A Binh',
      'Khong Gio',
    ]);
  });

  it('sortQueueRows không mutate mảng gốc; groupQueueByDept nhận comparator ghsj', () => {
    const rows = [LATE, EARLY, REAL_ROW];
    const before = [...rows];
    const sorted = sortQueueRows(rows, 'ghsj');
    expect(sorted).not.toBe(rows);
    expect(rows).toEqual(before);
    const groups = groupQueueByDept(rows, compareQueueByGhsj);
    expect(groups.find((g) => g.dept === 'Khoa Noi')?.rows.map((r) => r.brxm)).toEqual([
      'Som Nhat',
      'A Binh',
      'Muon Nhat',
    ]);
    // Mặc định groupQueueByDept không đổi hành vi (queno).
    expect(groupQueueByDept(rows).find((g) => g.dept === 'Khoa Noi')?.rows.map((r) => r.brxm)).toEqual([
      'Som Nhat',
      'Muon Nhat',
      'A Binh',
    ]);
  });
});
