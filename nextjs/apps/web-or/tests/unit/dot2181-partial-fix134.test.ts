import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeOrGrid } from '@/components/OrParity';

/**
 * dot-2181 partial-fix134 (web-or, verify174): OrParity
 * normalizeOrGrid bỏ lọc lặng/fallback/Math.max dot-2111,
 * fail-closed theo spec OR.API trực tiếp (BFF /api/or/parity trả
 * {ok:true,data} nguyên văn; caller GridPanel.load đã try/catch ->
 * error state):
 * - Mảng trần IList<VO>: ORPatient/ORPatList,
 *   SysChargeTemplate/GetDicChargeItems, BaseData/GetFloatStaffList.
 * - {rows,total,page,records}: ParityPaging.PageResult
 *   {rows,total:p.total,page,records:p.records} +
 *   Pagination.cs (records = 0 <=> total = 0), hoặc anonymous
 *   total=records=list.Count, page=1 (OpArrangement/GetGridList,
 *   OpApply/GetPatGridList, GetGridListOP).
 * Hỏng/thiếu/chuỗi/mâu thuẫn -> lỗi tường minh, không
 * tổng/trang/rỗng/thiếu giả; [] thật, rỗng 0/0 và trang vượt cuối
 * (rows rỗng, records > 0) giữ nguyên.
 */
describe('dot-2181 web-or normalizeOrGrid fail-closed', () => {
  it('hợp lệ giữ nguyên: mảng trần, PageResult, rỗng thật, trang vượt cuối', () => {
    expect(normalizeOrGrid([{ a: 1 }, { b: 2 }])).toEqual({
      rows: [{ a: 1 }, { b: 2 }], total: 2, page: 1, records: 2,
    });
    expect(normalizeOrGrid([])).toEqual({ rows: [], total: 0, page: 1, records: 0 });
    // Lưới phân trang hợp lệ (records > rows trang hiện) giữ nguyên.
    expect(normalizeOrGrid({ rows: [{ a: 1 }], total: 9, page: 2, records: 9 })).toEqual({
      rows: [{ a: 1 }], total: 9, page: 2, records: 9,
    });
    expect(normalizeOrGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    // Trang vượt cuối: rows rỗng nhưng records/total thật, page > total.
    expect(normalizeOrGrid({ rows: [], total: 2, page: 5, records: 41 }))
      .toEqual({ rows: [], total: 2, page: 5, records: 41 });
  });

  it('data/rows lạ -> lỗi, không lưới rỗng giả', () => {
    for (const bad of [null, undefined, 'x', 1, true]) {
      expect(() => normalizeOrGrid(bad)).toThrow('không đúng định dạng');
    }
    for (const badRows of [undefined, null, 'x', 1, {}, true]) {
      expect(() => normalizeOrGrid({ rows: badRows, total: 0, page: 1, records: 0 }))
        .toThrow('không đúng định dạng');
    }
  });

  it('dòng rác -> lỗi, không lọc thành thiếu/rỗng giả', () => {
    for (const badRow of [null, 'x', 1, true, [1]]) {
      expect(() => normalizeOrGrid([{ a: 1 }, badRow])).toThrow('không đúng định dạng');
      expect(() => normalizeOrGrid({ rows: [{ a: 1 }, badRow], total: 2, page: 1, records: 2 }))
        .toThrow('không đúng định dạng');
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
      expect(() => normalizeOrGrid({ ...base, ...patch })).toThrow('không đúng định dạng');
    }
    expect(() => normalizeOrGrid({ rows: [], total: 1, page: 1, records: 0 }))
      .toThrow('không đúng định dạng');
    expect(() => normalizeOrGrid({ rows: [], total: 0, page: 1, records: 5 }))
      .toThrow('không đúng định dạng');
  });

  it('source-lock: không còn Math.max/fallback/lọc lặng; GridPanel bắt lỗi -> error', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/OrParity.tsx'), 'utf8');
    expect(src).toContain("new Error('Dữ liệu lưới trả về không đúng định dạng')");
    expect(src).not.toContain('Math.max(count(d.records');
    expect(src).not.toContain('.filter((r) => !!r');
    expect(src).not.toContain('?? rows.length');
    expect(src).toContain('setGrid(normalizeOrGrid(data));');
    expect(src).toContain("setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));");
  });
});
