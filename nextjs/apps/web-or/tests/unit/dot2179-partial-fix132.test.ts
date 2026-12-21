import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { asArray, normalizeGrid } from '@/lib/or-api';

/**
 * dot-2179 partial-fix132 (web-or, verify172): or-api
 * normalizeGrid/asArray bỏ lọc lặng/fallback/Math.max dot-2111,
 * fail-closed theo spec OR.API trực tiếp (callParity chỉ
 * stripSensitive; caller thật duy nhất dashboard src/app/page.tsx):
 * - OpArrangement/GetGridList: {rows: IList<ArrangeListVO>,
 *   total: list.Count, page: 1, records: list.Count}.
 * - ORPatient/ORPatList: IList<RegistrationListVO> mảng trần.
 * Hỏng/thiếu/chuỗi/mâu thuẫn -> lỗi tường minh (dashboard bắt ->
 * ErrorState), không tổng/trang/rỗng/đếm-thiếu giả; rỗng thật và
 * trang vượt cuối (rows rỗng, records > 0) giữ nguyên.
 */
describe('dot-2179 web-or or-api normalizeGrid/asArray fail-closed', () => {
  it('GetGridList hợp lệ giữ nguyên, rỗng thật/trang vượt cuối không lỗi', () => {
    expect(normalizeGrid({ rows: [{ a: 1 }, { b: 2 }], total: 2, page: 1, records: 2 })).toEqual({
      rows: [{ a: 1 }, { b: 2 }], total: 2, page: 1, records: 2,
    });
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    // Trang vượt cuối: rows rỗng nhưng records/total thật, page > total.
    expect(normalizeGrid({ rows: [], total: 2, page: 5, records: 41 }))
      .toEqual({ rows: [], total: 2, page: 5, records: 41 });
    // Lưới phân trang hợp lệ (records > rows trang hiện) giữ nguyên.
    expect(normalizeGrid({ rows: [{ a: 1 }], total: 9, page: 2, records: 9 })).toEqual({
      rows: [{ a: 1 }], total: 9, page: 2, records: 9,
    });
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
      expect(() => normalizeGrid({ rows: [{ a: 1 }, badRow], total: 2, page: 1, records: 2 }))
        .toThrow('không đúng định dạng');
      expect(() => asArray([{ a: 1 }, badRow])).toThrow('không đúng định dạng');
    }
  });

  it('total/page/records hỏng hoặc mâu thuẫn -> lỗi, không fallback/Math.max', () => {
    const base = { rows: [{ a: 1 }, { b: 2 }], total: 2, page: 1, records: 2 };
    for (const patch of [
      { total: undefined }, { total: null }, { total: '2' }, { total: -1 },
      { total: 1.5 }, { total: Number.POSITIVE_INFINITY }, { total: 1e21 },
      { total: 0 }, // records 2 mà total 0
      { page: undefined }, { page: null }, { page: 0 }, { page: -1 },
      { page: 1.5 }, { page: '1' }, { page: Number.NaN },
      { records: undefined }, { records: null }, { records: -1 },
      { records: 0.5 }, { records: '2' }, { records: Number.POSITIVE_INFINITY },
      { records: 1 }, // records < rows.length
      { records: 0 }, // records 0 mà total 2 + có dòng
    ]) {
      expect(() => normalizeGrid({ ...base, ...patch })).toThrow('không đúng định dạng');
    }
    expect(() => normalizeGrid({ rows: [], total: 1, page: 1, records: 0 }))
      .toThrow('không đúng định dạng');
  });

  it('asArray (ORPatList): mảng object hợp lệ/[] thật giữ, lạ -> lỗi', () => {
    expect(asArray([{ a: 1 }, { b: 2 }])).toEqual([{ a: 1 }, { b: 2 }]);
    expect(asArray([])).toEqual([]);
    for (const bad of [null, undefined, 'x', 1, { rows: [] }]) {
      expect(() => asArray(bad)).toThrow('không đúng định dạng');
    }
  });

  it('source-lock: không còn Math.max/fallback/lọc lặng; dashboard bắt lỗi -> ErrorState', () => {
    const lib = readFileSync(join(process.cwd(), 'src/lib/or-api.ts'), 'utf8');
    expect(lib).toContain("new Error('Dữ liệu lưới trả về không đúng định dạng')");
    expect(lib).not.toContain('Math.max(gridCount');
    expect(lib).not.toContain('.filter((r) => !!r');
    expect(lib).not.toContain('?? rows.length');
    const page = readFileSync(join(process.cwd(), 'src/app/page.tsx'), 'utf8');
    expect(page).toContain('try { todayPats = asArray(patRes.value); } catch (e) { todayPatsError = e; }');
    expect(page).toContain('try { arrangeGrid = normalizeGrid(arrangeRes.value); } catch (e) { arrangeError = e; }');
    expect(page).toContain('friendlyErrorMessage(todayPatsError');
    expect(page).toContain('friendlyErrorMessage(arrangeError');
  });
});
