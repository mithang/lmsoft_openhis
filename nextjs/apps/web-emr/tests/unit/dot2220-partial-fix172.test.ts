import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EmrPagedSchema, EmrRowsSchema } from '@/lib/emr-api';
import { bffListError, rowsOf, totalOf } from '@/components/EmrUi';

/**
 * dot-2220 partial-fix172: đóng residual EmrUi rowsOf/objectRows
 * lọc lặng đa-shape + tầng BFF nuôi nó (pagedRows dot-2108/2114).
 * Spec .NET trực tiếp EMR.API EmrController (+Admin/Clinical):
 * - paged() 12 endpoint luôn Paged()={rows,total,page,records};
 *   Pagination ctor rows=15/page=1/records=0, Page() chỉ ghi >0,
 *   total getter int>=0 — mảng thuần/thiếu khóa/số hỏng là lệch.
 * - rows() 20 endpoint List/IList<entity|VO> ToList/FindList
 *   (rỗng thật []), phần tử luôn object.
 * - GetHomeDiag/GetHomeOp {rows,page=1,records=Count,total=1}:
 *   BFF chuyển rows()->paged() đúng shape (trước luôn 502 zod).
 * - Client: mau/mrqc-score/sys-staff data mảng object; object đơn
 *   (main/settlement/fee/basy…) không bị bffListError chặn.
 * Field nullable hợp lệ trong dòng giữ nguyên (không siết field).
 */
describe('dot-2220 web-emr rowsOf/paged fail-closed (partial-fix172)', () => {
  it('BFF paged: hợp lệ/rỗng thật giữ, lệch shape fail-closed', () => {
    expect(EmrPagedSchema.parse({
      rows: [{ zyh: '01000', xm: null }], total: 1, page: 1, records: 1,
    })).toEqual({ rows: [{ zyh: '01000', xm: null }], total: 1, page: 1, records: 1 });
    expect(EmrPagedSchema.parse({ rows: [], total: 0, page: 1, records: 0 }).rows)
      .toEqual([]);
    // HomeDiag/HomeOp shape gốc.
    expect(EmrPagedSchema.parse({
      rows: [{ JBDM: 'A00' }], page: 1, records: 1, total: 1,
    }).records).toBe(1);
    for (const bad of [
      [{ a: 1 }],
      null,
      { rows: [{ a: 1 }, null], total: 1, page: 1, records: 2 },
      { rows: 'x', total: 1, page: 1, records: 1 },
      { rows: [], total: -1, page: 1, records: 0 },
      { rows: [], total: 0, page: 0, records: 0 },
      { rows: [], total: 0, page: 1, records: 2.5 },
      { rows: [], total: null, page: 1, records: 0 },
      { rows: [], page: 1, records: 0 },
    ]) {
      expect(EmrPagedSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('BFF rows: mảng object/rỗng giữ, dòng rác fail-closed', () => {
    expect(EmrRowsSchema.parse([{ Id: '1', parentId: null }]))
      .toEqual([{ Id: '1', parentId: null }]);
    expect(EmrRowsSchema.parse([])).toEqual([]);
    for (const badRow of [null, 5, 'x', [1], true]) {
      expect(EmrRowsSchema.safeParse([{ a: 1 }, badRow]).success).toBe(false);
    }
    expect(EmrRowsSchema.safeParse({ rows: [] }).success).toBe(false);
  });

  it('client rowsOf/totalOf/bffListError: lỗi tường minh, object đơn giữ', () => {
    expect(rowsOf({ ok: true, data: [] })).toEqual([]);
    expect(rowsOf({
      ok: true, data: { rows: [], total: 0, page: 1, records: 0 },
    })).toEqual([]);
    expect(() => rowsOf({ ok: true, data: [{ a: 1 }, null] }))
      .toThrow('không đúng định dạng');
    expect(() => rowsOf({ ok: true, data: { main: {} } }))
      .toThrow('không đúng định dạng');
    expect(totalOf({
      ok: true, data: { rows: [{ a: 1 }], total: 1, page: 1, records: 1 },
    })).toBe(1);

    // useBff chặn list lệch thành ok:false; object đơn/fee/basy qua.
    expect(bffListError({ ok: true, data: [{ a: 1 }, 'x'] }))
      .toContain('không đúng định dạng');
    expect(bffListError({
      ok: true, data: { rows: [], total: '0', page: 1, records: 0 },
    })).toContain('không đúng định dạng');
    expect(bffListError({ ok: true, data: [{ a: 1 }] })).toBeNull();
    expect(bffListError({
      ok: true, data: { rows: [], total: 0, page: 1, records: 0 },
    })).toBeNull();
    expect(bffListError({ ok: true, data: { main: null, diag: [], op: [] } }))
      .toBeNull();
    expect(bffListError({ ok: true, data: { fee: { ZFY: null } } })).toBeNull();
    expect(bffListError({ ok: true, data: null })).toBeNull();
    expect(bffListError({ ok: false, error: 'lỗi thật' })).toBeNull();
    expect(bffListError(null)).toBeNull();
  });

  it('source: không còn lọc lặng/nâng tổng, HomeDiag/Op qua paged()', () => {
    const api = readFileSync(join(process.cwd(), 'src/lib/emr-api.ts'), 'utf8');
    expect(api).not.toContain('rows.filter(');
    expect(api).not.toContain('Math.max(v.total');
    expect(api).toContain("paged('GetHomeDiag'");
    expect(api).toContain("paged('GetHomeOp'");
    expect(api).not.toContain("rows('GetHomeDiag'");
    const ui = readFileSync(join(process.cwd(), 'src/components/EmrUi.tsx'), 'utf8');
    expect(ui).not.toContain('const objectRows');
    expect(ui).toContain('bffListError(json)');
  });
});
