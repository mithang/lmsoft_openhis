import { describe, expect, it } from 'vitest';
import { parityListState } from '@/components/ParityPanel';

// dot-2107 (partial-fix62): ParityPanel records/total trần + dòng rác.
describe('dot-2107 pds parityListState (partial-fix62)', () => {
  it('grid: lọc dòng rác, records nguyên/chuỗi nguyên giữ', () => {
    const st = parityListState({ rows: [{ id: 1 }, null, 5, [{ id: 2 }]], records: 300 });
    expect(st.rows).toHaveLength(1);
    expect(st.total).toBe(300);
    expect(parityListState({ rows: [{ id: 1 }], records: '42' }).total).toBe(42);
    expect(parityListState({ rows: [{ id: 1 }, { id: 2 }], records: 1 }).total).toBe(2);
  });

  it('records hỏng thử total, cả hai hỏng lùi số dòng', () => {
    expect(parityListState({ rows: [{ id: 1 }], records: 'abc', total: 9 }).total).toBe(9);
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 2.5, '9'.repeat(400), 1e21, {}]) {
      expect(parityListState({ rows: [{ id: 1 }], records: bad, total: bad }).total).toBe(1);
    }
  });

  it('mảng: lọc dòng rác, total = số dòng thật; rác khác rỗng', () => {
    expect(parityListState([{ id: 1 }, null, 'x'])).toEqual({ rows: [{ id: 1 }], total: 1 });
    expect(parityListState(null)).toEqual({ rows: [], total: 0 });
    expect(parityListState({ rows: 'x', records: 5 })).toEqual({ rows: [], total: 5 });
  });
});
