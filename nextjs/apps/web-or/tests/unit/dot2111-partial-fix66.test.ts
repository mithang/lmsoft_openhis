import { describe, expect, it } from 'vitest';
import { asArray, normalizeGrid } from '@/lib/or-api';
import { normalizeOrGrid } from '@/components/OrParity';

// dot-2111 (partial-fix66): total/page/records typeof number trần ở
// normalizeGrid (lib) + normalize GridPanel — âm/lẻ/Infinity/1e21
// thành tổng/trang giả, records < số dòng thật thành tổng giả, dòng
// null/rác crash render/đếm ca giả. Backend int (Pagination.cs).
describe('dot-2111 web-or grid guard (partial-fix66)', () => {
  it('normalizeGrid: hợp lệ giữ nguyên, hỏng lùi dòng thật/trang 1', () => {
    expect(normalizeGrid({ rows: [{ a: 1 }], total: 9, page: 2, records: 9 })).toEqual({
      rows: [{ a: 1 }], total: 9, page: 2, records: 9,
    });
    expect(normalizeGrid({ rows: [{}, {}], total: -5, page: 0, records: Number.POSITIVE_INFINITY }))
      .toEqual({ rows: [{}, {}], total: 2, page: 1, records: 2 });
    expect(normalizeGrid({ rows: [{}], total: 3.9, page: 2.5, records: 1e21 }))
      .toEqual({ rows: [{}], total: 1, page: 1, records: 1 });
    // records thật nhỏ hơn số dòng hiện -> nâng bằng số dòng (dot-2108).
    expect(normalizeGrid({ rows: [{}, {}, {}], total: 1, page: 1, records: 2 }).records).toBe(3);
    // total/records 0 hợp lệ khi rỗng (Pagination.total=0).
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(normalizeGrid(null)).toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(normalizeGrid([{ a: 1 }])).toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });

  it('normalizeGrid/asArray: dòng null/chuỗi/số/mảng lồng bị lọc', () => {
    const rows = [{ a: 1 }, null, 'x', 5, [1], { b: 2 }];
    expect(normalizeGrid({ rows, total: 2, page: 1, records: 2 }).rows).toEqual([{ a: 1 }, { b: 2 }]);
    expect(asArray(rows)).toEqual([{ a: 1 }, { b: 2 }]);
    expect(asArray(null)).toEqual([]);
    expect(asArray({ rows })).toEqual([]);
  });

  it('normalizeOrGrid (GridPanel): cùng semantics, mảng trần lọc dòng rác', () => {
    expect(normalizeOrGrid([{ a: 1 }, null, 'x'])).toEqual({
      rows: [{ a: 1 }], total: 1, page: 1, records: 1,
    });
    expect(normalizeOrGrid({ rows: [{}, {}], total: Number.NaN, page: -1, records: 1 }))
      .toEqual({ rows: [{}, {}], total: 2, page: 1, records: 2 });
    expect(normalizeOrGrid({ rows: [{}], total: 4, page: 3, records: 40 }))
      .toEqual({ rows: [{}], total: 4, page: 3, records: 40 });
    expect(normalizeOrGrid('rác')).toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });
});
