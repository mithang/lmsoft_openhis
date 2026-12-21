import { describe, expect, it } from 'vitest';
import { parityListState } from '@/components/ParityPanel';

// dot-2107 (partial-fix62) -> dot-2180 (partial-fix133): parityListState
// fail-closed thay lọc lặng/fallback/Math.max; spec PageResult/IList<VO>.
describe('dot-2107/2180 pds parityListState', () => {
  it('grid hợp lệ giữ nguyên; rỗng thật/trang vượt cuối giữ', () => {
    expect(parityListState({ rows: [{ id: 1 }], records: 300, total: 20, page: 1 }))
      .toEqual({ rows: [{ id: 1 }], total: 300 });
    expect(parityListState({ rows: [], records: 0, total: 0, page: 1 }))
      .toEqual({ rows: [], total: 0 });
    expect(parityListState({ rows: [], records: 30, total: 2, page: 99 }))
      .toEqual({ rows: [], total: 30 });
    expect(parityListState([{ id: 1 }, { id: 2 }])).toEqual({ rows: [{ id: 1 }, { id: 2 }], total: 2 });
    expect(parityListState([])).toEqual({ rows: [], total: 0 });
  });

  it('lệch spec ném lỗi, không lọc/lùi/nâng tổng giả', () => {
    const bad: unknown[] = [
      null, undefined, 'x', 5,
      [{ id: 1 }, null], [{ id: 1 }, 'x'], [[{ id: 1 }]],
      { rows: [{ id: 1 }, null, 5, [{ id: 2 }]], records: 300, total: 20 },
      { rows: [{ id: 1 }], records: '42', total: 3 },
      { rows: [{ id: 1 }, { id: 2 }], records: 1, total: 1 },
      { rows: [{ id: 1 }], records: 'abc', total: 9 },
      { rows: [{ id: 1 }], total: 9 },
      { rows: [{ id: 1 }], records: 9 },
      { rows: 'x', records: 5, total: 1 },
      { records: 5, total: 1 },
      { rows: [], records: 0, total: 1 },
      { rows: [], records: 5, total: 0 },
    ];
    for (const v of [Number.POSITIVE_INFINITY, Number.NaN, -1, 2.5, '9'.repeat(400), 1e21, {}]) {
      bad.push({ rows: [{ id: 1 }], records: v, total: 1 });
      bad.push({ rows: [{ id: 1 }], records: 1, total: v });
    }
    for (const data of bad) {
      expect(() => parityListState(data)).toThrow('Dữ liệu lưới trả về không đúng định dạng');
    }
  });
});
