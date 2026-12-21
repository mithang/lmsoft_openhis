import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { asArray, normalizeGrid } from '@/lib/mrms-api';

/**
 * dot-2178 partial-fix131 (web-mrms, verify171): mrms-api
 * normalizeGrid/asArray bỏ lọc lặng/fallback/Math.max dot-2111,
 * fail-closed theo spec MRMS.API ParityDtos.ParityPaging +
 * Pagination.cs; BFF /api/mrms/parity chỉ passthrough data
 * (stripSensitive) nên int giữ nguyên JSON number, UI ParityGrid
 * luôn gửi page >= 1, rows 20.
 * - PageResult: records int tổng bản ghi, total int số trang
 *   (0 khi records 0), records >= rows.length. Hỏng/thiếu/chuỗi/
 *   mâu thuẫn -> lỗi, không tổng/trang/rỗng giả.
 * - Grid1 {rows,page:1,records:1,total:1}: placeholder, tổng thật
 *   = dòng đã tải (dot-2176), rỗng thật 0/0.
 * - asArray mảng trần: dòng rác/không phải mảng -> lỗi, [] giữ.
 */
describe('dot-2178 web-mrms mrms-api normalizeGrid fail-closed', () => {
  it('PageResult hợp lệ giữ nguyên, rỗng thật/trang vượt cuối không lỗi', () => {
    expect(normalizeGrid({ rows: [{ a: 1 }], total: 5, page: 2, records: 9 })).toEqual({
      rows: [{ a: 1 }], total: 5, page: 2, records: 9,
    });
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    // Trang vượt cuối: rows rỗng nhưng records/total thật, page > total.
    expect(normalizeGrid({ rows: [], total: 2, page: 5, records: 41 }))
      .toEqual({ rows: [], total: 2, page: 5, records: 41 });
  });

  it('Grid1 placeholder: records = dòng thật, rỗng thật 0 (không tổng giả 1)', () => {
    expect(normalizeGrid({ rows: [{}, {}, {}], total: 1, page: 1, records: 1 }))
      .toEqual({ rows: [{}, {}, {}], total: 1, page: 1, records: 3 });
    expect(normalizeGrid({ rows: [], total: 1, page: 1, records: 1 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    // Trùng PageResult 1 bản ghi: kết quả như nhau.
    expect(normalizeGrid({ rows: [{ a: 1 }], total: 1, page: 1, records: 1 }))
      .toEqual({ rows: [{ a: 1 }], total: 1, page: 1, records: 1 });
  });

  it('data/rows lạ -> lỗi, không lưới rỗng giả', () => {
    for (const bad of [null, undefined, 'x', 1, true, []]) {
      expect(() => normalizeGrid(bad)).toThrow('không đúng định dạng');
    }
    for (const badRows of [undefined, null, 'x', 1, {}, true]) {
      expect(() => normalizeGrid({ rows: badRows, total: 0, page: 1, records: 0 }))
        .toThrow('không đúng định dạng');
    }
  });

  it('dòng rác -> lỗi, không lọc thành thiếu/rỗng giả', () => {
    for (const badRow of [null, 'x', 1, true, [1]]) {
      expect(() => normalizeGrid({ rows: [{ a: 1 }, badRow], total: 1, page: 1, records: 2 }))
        .toThrow('không đúng định dạng');
      expect(() => asArray([{ a: 1 }, badRow])).toThrow('không đúng định dạng');
    }
  });

  it('total/page/records hỏng hoặc mâu thuẫn -> lỗi, không fallback/Math.max', () => {
    const base = { rows: [{ a: 1 }, { b: 2 }], total: 3, page: 2, records: 41 };
    for (const patch of [
      { total: undefined }, { total: null }, { total: '3' }, { total: -1 },
      { total: 1.5 }, { total: Number.POSITIVE_INFINITY }, { total: 1e21 },
      { total: 0 }, // records 41 mà total 0
      { page: undefined }, { page: null }, { page: 0 }, { page: -1 },
      { page: 2.5 }, { page: '2' }, { page: Number.NaN },
      { records: undefined }, { records: null }, { records: -1 },
      { records: 0.5 }, { records: '41' }, { records: Number.POSITIVE_INFINITY },
      { records: 1 }, // records < rows.length, không phải chữ ký Grid1
      { records: 0 }, // records 0 mà total 3 + có dòng
    ]) {
      expect(() => normalizeGrid({ ...base, ...patch })).toThrow('không đúng định dạng');
    }
    expect(() => normalizeGrid({ rows: [], total: 1, page: 1, records: 0 }))
      .toThrow('không đúng định dạng');
    expect(() => normalizeGrid({ rows: [{}, {}, {}], total: 2, page: 1, records: 2 }))
      .toThrow('không đúng định dạng');
  });

  it('asArray: mảng object hợp lệ/[] thật giữ, lạ -> lỗi', () => {
    expect(asArray([{ a: 1 }, { b: 2 }])).toEqual([{ a: 1 }, { b: 2 }]);
    expect(asArray([])).toEqual([]);
    for (const bad of [null, undefined, 'x', 1, { rows: [] }]) {
      expect(() => asArray(bad)).toThrow('không đúng định dạng');
    }
  });

  it('source-lock: không còn Math.max/fallback/lọc lặng trong mrms-api', () => {
    const lib = readFileSync(join(process.cwd(), 'src/lib/mrms-api.ts'), 'utf8');
    expect(lib).toContain("new Error('Dữ liệu lưới trả về không đúng định dạng')");
    expect(lib).not.toContain('Math.max(gridCount');
    expect(lib).not.toContain('.filter((r) => !!r');
    expect(lib).not.toContain('?? rows.length');
  });
});
