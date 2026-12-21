import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { kiemKeDateRowsOf, kiemKePagedOf } from '@/lib/kiem-ke-payload';

/**
 * dot-2157 partial-fix111 (verify151): KiemKeClient set trần
 * Array.isArray(data/d.rows) nuốt payload lạ thành "Chưa có đợt
 * kiểm kê"/lưới rỗng giả. Spec: .NET InventoryDates
 * List<VInventoryDateDropDownEntity>, InventoryQuery* Paged{rows};
 * BFF kind rows/paged. Nay kiem-ke-payload fail-closed; [] thật giữ.
 */
describe('dot-2157 KiemKeClient payload fail-closed', () => {
  it('dates: [] thật và mảng row thật giữ nguyên', () => {
    expect(kiemKeDateRowsOf([])).toEqual([]);
    const rows = [{ pdId: 5, pdsj: '2026-12-20' }];
    expect(kiemKeDateRowsOf(rows)).toEqual(rows);
  });

  it('dates: data lạ (null/object/chuỗi/số/row rác) -> lỗi tường minh', () => {
    for (const data of [null, undefined, {}, { pdId: 5 }, 'x', 5, true, [null], ['x'], [[{ pdId: 5 }]]]) {
      expect(() => kiemKeDateRowsOf(data), JSON.stringify(data)).toThrow('đợt kiểm kê');
    }
  });

  it('paged: {rows: []} thật + records/total giữ nguyên cho gridTotalOf', () => {
    expect(kiemKePagedOf({ rows: [], records: 0, total: 0 }))
      .toEqual({ rows: [], records: 0, total: 0 });
    const rows = [{ wzmc: 'Bông' }];
    expect(kiemKePagedOf({ rows, records: 21, total: 2, page: 1 }))
      .toEqual({ rows, records: 21, total: 2 });
  });

  it('paged: data/rows lạ -> lỗi tường minh, không lưới rỗng giả', () => {
    for (const data of [
      null, undefined, [], [{ wzmc: 'x' }], 'x', 5, true, {},
      { rows: null }, { rows: {} }, { rows: 'x' },
      { rows: [null] }, { rows: ['x'] }, { rows: [[{ wzmc: 'x' }]] },
    ]) {
      expect(() => kiemKePagedOf(data), JSON.stringify(data)).toThrow('chi tiết kiểm kê');
    }
  });

  it('component nối helper 2 site chính, bỏ set trần cũ', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/KiemKeClient.tsx'), 'utf8');
    expect(src).toContain('const d = kiemKePagedOf(data);');
    expect(src).toContain('kiemKeDateRowsOf(data)');
    expect(src).not.toContain('Array.isArray(d.rows)');
    expect(src).not.toContain('(Array.isArray(data) ? data : [])\n        .map((r) => ({ pdId:');
  });
});
