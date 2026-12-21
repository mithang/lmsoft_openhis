import { describe, expect, it } from 'vitest';
import { normalizeGrid } from '@/lib/sso-admin';
import { rowsOf, totalOf } from '@/components/EmrUi';

// dot-2112 (partial-fix67): sso-admin normalizeGrid finite trần +
// EmrUi rowsOf/totalOf trần. Backend: Pagination.cs int.
describe('dot-2112 web-emr grid guard (partial-fix67)', () => {
  it('normalizeGrid: hợp lệ giữ, âm/lẻ/1e21/records<dòng -> lỗi (dot-2164)', () => {
    const id = (r: unknown) => r;
    expect(normalizeGrid({ rows: [{ id: 1 }], total: 3, page: 2, records: 41 }, id))
      .toMatchObject({ total: 3, page: 2, records: 41 });
    expect(() => normalizeGrid({ rows: [{}, {}], total: -2, page: 2.5, records: 1 }, id))
      .toThrow('không đúng định dạng');
    expect(() => normalizeGrid({ rows: [{}], total: 1e21, page: 0, records: -5 }, id))
      .toThrow('không đúng định dạng');
    expect(() => normalizeGrid(null, id)).toThrow('không đúng định dạng');
    expect(() => normalizeGrid([{ total: 5 }], id)).toThrow('không đúng định dạng');
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }, id))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });
  it('rowsOf lọc dòng rác, totalOf chỉ safe-integer >=0', () => {
    expect(rowsOf({ ok: true, data: [{ a: 1 }, null, 'x', [1], { b: 2 }] }))
      .toEqual([{ a: 1 }, { b: 2 }]);
    expect(rowsOf({ ok: true, data: { rows: [null, { a: 1 }], total: 9 } })).toEqual([{ a: 1 }]);
    expect(rowsOf(null)).toEqual([]);
    expect(totalOf({ ok: true, data: { rows: [], total: 9 } })).toBe(9);
    expect(totalOf({ ok: true, data: { total: 0 } })).toBe(0);
    for (const bad of [-5, 2.5, Number.POSITIVE_INFINITY, 1e21, '9', null]) {
      expect(totalOf({ ok: true, data: { total: bad } })).toBeUndefined();
    }
  });
});
