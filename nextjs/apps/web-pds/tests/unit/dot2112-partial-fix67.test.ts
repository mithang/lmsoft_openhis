import { describe, expect, it } from 'vitest';
import { asArray, normalizeGrid } from '@/lib/pds-parity';
import { sysDictionaryCount, sysDictionaryPageState } from '@/components/SysDictionary';

// dot-2112 (partial-fix67): normalizeGrid typeof number trần +
// SysDictionary total trần còn sót mẫu or/mrms dot-2111/base-hosp
// dot-2107. Backend: Pagination.cs int, BFF paginateRows length.
describe('dot-2112 web-pds grid/dictionary guard (partial-fix67)', () => {
  it('normalizeGrid: hợp lệ giữ nguyên, hỏng lùi dòng thật/trang 1', () => {
    expect(normalizeGrid({ rows: [{ a: 1 }], total: 5, page: 2, records: 9 }))
      .toEqual({ rows: [{ a: 1 }], total: 5, page: 2, records: 9 });
    expect(normalizeGrid({ rows: [{}, {}], total: -5, page: 0, records: Number.POSITIVE_INFINITY }))
      .toEqual({ rows: [{}, {}], total: 2, page: 1, records: 2 });
    expect(normalizeGrid({ rows: [{}], total: 3.9, page: 2.5, records: 1e21 }))
      .toEqual({ rows: [{}], total: 1, page: 1, records: 1 });
    expect(normalizeGrid({ rows: [{}, {}, {}], total: 1, page: 1, records: 2 }).records).toBe(3);
    expect(normalizeGrid(null)).toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(normalizeGrid([{ total: 5 }])).toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });
  it('normalizeGrid: dòng null/chuỗi/số/mảng lồng bị lọc', () => {
    const rows = [{ a: 1 }, null, 'x', 5, [1], { b: 2 }];
    expect(normalizeGrid({ rows, total: 2, page: 1, records: 2 }).rows).toEqual([{ a: 1 }, { b: 2 }]);
    expect(asArray([1, 2])).toEqual([1, 2]);
    expect(asArray(null)).toEqual([]);
  });
  it('sysDictionaryPageState/Count: hợp lệ giữ, rác lùi dòng thật', () => {
    expect(sysDictionaryPageState([{ type: 'XT_A', itemCount: 3 }], 72, 99))
      .toMatchObject({ total: 72, totalPages: 5 });
    const bad = sysDictionaryPageState(
      [{ type: 'XT_A', itemCount: 3 }, null, { type: { x: 1 } }, { name: 'mục' }],
      Number.POSITIVE_INFINITY, -2,
    );
    expect(bad.rows).toHaveLength(2);
    expect(bad).toMatchObject({ total: 2, totalPages: 1 });
    expect(sysDictionaryPageState([{ type: 'XT_A' }], 2.5, 4).totalPages).toBe(4);
    expect(sysDictionaryCount(388)).toBe(388);
    for (const v of [-1, 1.5, 1e21, '3', Number.NaN, null]) {
      expect(sysDictionaryCount(v)).toBeUndefined();
    }
  });
});
