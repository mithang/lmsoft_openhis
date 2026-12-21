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
  it('rowsOf/totalOf fail-closed (dot-2220 đảo lọc lặng dot-2112)', () => {
    expect(rowsOf({ ok: true, data: [{ a: 1 }, { b: 2, c: null }] }))
      .toEqual([{ a: 1 }, { b: 2, c: null }]);
    expect(rowsOf({
      ok: true, data: { rows: [{ a: 1 }], total: 9, page: 1, records: 9 },
    })).toEqual([{ a: 1 }]);
    expect(rowsOf(null)).toEqual([]);
    expect(rowsOf({ ok: false, error: 'lỗi thật' })).toEqual([]);
    for (const bad of [
      [{ a: 1 }, null], ['x'], [[1]], [true],
      { rows: [null, { a: 1 }], total: 9, page: 1, records: 9 },
      { rows: [{ a: 1 }], total: 9 },
      null, 'x', 5, {},
    ]) {
      expect(() => rowsOf({ ok: true, data: bad }), JSON.stringify(bad))
        .toThrow('không đúng định dạng');
    }
    expect(totalOf({
      ok: true, data: { rows: [], total: 9, page: 1, records: 9 },
    })).toBe(9);
    expect(totalOf({ ok: true, data: [] })).toBeUndefined();
    expect(totalOf(null)).toBeUndefined();
    for (const bad of [-5, 2.5, Number.POSITIVE_INFINITY, 1e21, '9', null]) {
      expect(() => totalOf({
        ok: true, data: { rows: [], total: bad, page: 1, records: 0 },
      })).toThrow('không đúng định dạng');
    }
  });
});
