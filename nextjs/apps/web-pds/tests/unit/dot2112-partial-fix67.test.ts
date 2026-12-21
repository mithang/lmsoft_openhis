import { describe, expect, it } from 'vitest';
import { asArray, normalizeGrid } from '@/lib/pds-parity';
import { sysDictionaryCount, sysDictionaryPageState } from '@/components/SysDictionary';

// dot-2112 (partial-fix67) -> dot-2180 (partial-fix133): normalizeGrid/
// asArray fail-closed thay fallback/lọc lặng. Backend: ParityPaging.
// PageResult + Pagination.cs int. SysDictionary giữ nguyên vòng này.
describe('dot-2112/2180 web-pds grid/dictionary guard', () => {
  it('normalizeGrid: hợp lệ/rỗng thật/trang vượt cuối giữ nguyên', () => {
    expect(normalizeGrid({ rows: [{ a: 1 }], total: 5, page: 2, records: 9 }))
      .toEqual({ rows: [{ a: 1 }], total: 5, page: 2, records: 9 });
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(normalizeGrid({ rows: [], total: 2, page: 99, records: 30 }))
      .toEqual({ rows: [], total: 2, page: 99, records: 30 });
    expect(asArray([{ a: 1 }])).toEqual([{ a: 1 }]);
    expect(asArray([])).toEqual([]);
  });
  it('normalizeGrid/asArray: lệch spec ném lỗi, không lọc/lùi/Math.max', () => {
    const bad: unknown[] = [
      null, undefined, 'x', [{ total: 5 }],
      { rows: [{}, {}], total: -5, page: 0, records: Number.POSITIVE_INFINITY },
      { rows: [{}], total: 3.9, page: 2.5, records: 1e21 },
      { rows: [{}, {}, {}], total: 1, page: 1, records: 2 },
      { rows: [{ a: 1 }, null, 'x', 5, [1], { b: 2 }], total: 2, page: 1, records: 2 },
      { rows: [{ a: 1 }], records: 9, page: 2 },
      { rows: [], total: 1, page: 1, records: 0 },
      { rows: [], total: 0, page: 1, records: 5 },
      { rows: 'x', total: 1, page: 1, records: 5 },
    ];
    for (const data of bad) {
      expect(() => normalizeGrid(data)).toThrow('Dữ liệu lưới trả về không đúng định dạng');
    }
    for (const data of [null, undefined, 'x', [1, 2], [{ a: 1 }, null], { rows: [] }]) {
      expect(() => asArray(data)).toThrow('Dữ liệu lưới trả về không đúng định dạng');
    }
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
