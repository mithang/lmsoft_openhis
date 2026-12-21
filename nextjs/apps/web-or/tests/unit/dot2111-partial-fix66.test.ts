import { describe, expect, it } from 'vitest';
import { asArray, normalizeGrid } from '@/lib/or-api';
import { normalizeOrGrid } from '@/components/OrParity';

// dot-2111 (partial-fix66): total/page/records typeof number trần ở
// normalizeGrid (lib) + normalize GridPanel — âm/lẻ/Infinity/1e21
// thành tổng/trang giả, records < số dòng thật thành tổng giả, dòng
// null/rác crash render/đếm ca giả. Backend int (Pagination.cs).
// dot-2179 (partial-fix132): normalizeGrid/asArray (lib) đổi
// fail-closed theo spec OR.API GetGridList/ORPatList — hỏng/lọc lặng
// thành lỗi tường minh, không fallback/Math.max. Chi tiết ở
// dot2179-partial-fix132.test.ts.
// dot-2181 (partial-fix134): normalizeOrGrid (component) đổi
// fail-closed cùng semantics. Chi tiết ở
// dot2181-partial-fix134.test.ts.
describe('dot-2111 web-or grid guard (partial-fix66)', () => {
  it('normalizeGrid: hợp lệ giữ nguyên, hỏng -> lỗi (dot-2179 fail-closed)', () => {
    expect(normalizeGrid({ rows: [{ a: 1 }], total: 9, page: 2, records: 9 })).toEqual({
      rows: [{ a: 1 }], total: 9, page: 2, records: 9,
    });
    expect(() => normalizeGrid({ rows: [{}, {}], total: -5, page: 0, records: Number.POSITIVE_INFINITY }))
      .toThrow('không đúng định dạng');
    expect(() => normalizeGrid({ rows: [{}], total: 3.9, page: 2.5, records: 1e21 }))
      .toThrow('không đúng định dạng');
    // records nhỏ hơn số dòng thật -> lỗi, không Math.max nâng tổng giả.
    expect(() => normalizeGrid({ rows: [{}, {}, {}], total: 1, page: 1, records: 2 }))
      .toThrow('không đúng định dạng');
    // total/records 0 hợp lệ khi rỗng (Pagination.total=0).
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(() => normalizeGrid(null)).toThrow('không đúng định dạng');
    expect(() => normalizeGrid([{ a: 1 }])).toThrow('không đúng định dạng');
  });

  it('normalizeGrid/asArray: dòng null/chuỗi/số/mảng lồng -> lỗi, không lọc lặng', () => {
    const rows = [{ a: 1 }, null, 'x', 5, [1], { b: 2 }];
    expect(() => normalizeGrid({ rows, total: 2, page: 1, records: 2 }))
      .toThrow('không đúng định dạng');
    expect(() => asArray(rows)).toThrow('không đúng định dạng');
    expect(asArray([{ a: 1 }, { b: 2 }])).toEqual([{ a: 1 }, { b: 2 }]);
    expect(asArray([])).toEqual([]);
    expect(() => asArray(null)).toThrow('không đúng định dạng');
    expect(() => asArray({ rows })).toThrow('không đúng định dạng');
  });

  it('normalizeOrGrid (GridPanel): cùng semantics fail-closed (dot-2181)', () => {
    expect(normalizeOrGrid([{ a: 1 }, { b: 2 }])).toEqual({
      rows: [{ a: 1 }, { b: 2 }], total: 2, page: 1, records: 2,
    });
    expect(() => normalizeOrGrid([{ a: 1 }, null, 'x'])).toThrow('không đúng định dạng');
    expect(() => normalizeOrGrid({ rows: [{}, {}], total: Number.NaN, page: -1, records: 1 }))
      .toThrow('không đúng định dạng');
    expect(normalizeOrGrid({ rows: [{}], total: 4, page: 3, records: 40 }))
      .toEqual({ rows: [{}], total: 4, page: 3, records: 40 });
    expect(() => normalizeOrGrid('rác')).toThrow('không đúng định dạng');
  });
});
