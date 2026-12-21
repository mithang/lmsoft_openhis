import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { emrRecordData, emrRecordRows } from '@/lib/emr-record-payload';
import { totalOf } from '@/components/EmrUi';

/**
 * dot-2228 partial-fix180: đóng residual EmrRecordViews 5 chỗ
 * `Array.isArray(res?.data) ? res.data : []` (+ trang bìa fallback
 * null) và totalOf lấy số trang làm mẫu số.
 * Spec đối chiếu trực tiếp:
 * - .NET Manage MedicalBlController List<...>/MedicalHomeVO +
 *   BFF /api/benh-an/* (dot-2156): list data mảng row, trang bìa
 *   object|null thật. Accessor ok:true lệch shape ném lỗi, không
 *   rỗng/trắng giả; null/ok:false (loading/lỗi qua State) -> []/null.
 * - Pagination.cs: records = tổng số bản ghi, total = tổng số
 *   trang (getter ceil(records/rows)); Paged() EMR.API
 *   EmrController.cs xuất {rows,total,page,records}, records gán
 *   count/list.Count/rows.Count ở các endpoint paged. Mẫu số
 *   "rows.length / X" của 5 chỗ gọi totalOf (chẩn đoán/ngoại trú/
 *   phiếu/bệnh nhân/dòng) phải là records.
 * - res.total của TemplatesView là BFF mau total=all.length (đếm
 *   dòng thật) — không phải Pagination.total, giữ nguyên.
 */
describe('dot-2228 web-emr EmrRecordViews/totalOf fail-closed (partial-fix180)', () => {
  it('emrRecordRows: rỗng thật/row nullable giữ, loading/lỗi -> [], ok lệch -> ném', () => {
    expect(emrRecordRows(null)).toEqual([]);
    expect(emrRecordRows({ ok: false, error: 'lỗi thật' })).toEqual([]);
    expect(emrRecordRows({ ok: true, data: [] })).toEqual([]);
    const rows = [{ Zyh: '01000', Cyrq: null }, { Zyh: '01001' }];
    expect(emrRecordRows({ ok: true, data: rows })).toEqual(rows);
    for (const data of [null, undefined, {}, { Zyh: '01000' }, 'x', 1, [null], ['x'], [[{ Zyh: '1' }]]]) {
      expect(
        () => emrRecordRows({ ok: true, data } as never),
        JSON.stringify(data),
      ).toThrow('không đúng định dạng');
    }
  });

  it('emrRecordData: null thật/object thật giữ, loading/lỗi -> null, ok lệch -> ném', () => {
    expect(emrRecordData(null)).toBeNull();
    expect(emrRecordData({ ok: false, error: 'lỗi thật' })).toBeNull();
    expect(emrRecordData({ ok: true, data: null })).toBeNull();
    expect(emrRecordData({ ok: true, data: { Zyh: '01000', Cyrq: null } }))
      .toEqual({ Zyh: '01000', Cyrq: null });
    for (const data of [[], [{ Zyh: '01000' }], 'x', 1, {}, undefined]) {
      expect(
        () => emrRecordData({ ok: true, data } as never),
        JSON.stringify(data),
      ).toThrow('không đúng định dạng');
    }
  });

  it('totalOf: mẫu số là records (tổng bản ghi), không phải total (số trang)', () => {
    // 15 dòng/trang, 41 bản ghi -> 3 trang: hiện 15/41, không 15/3.
    const pageRows = Array.from({ length: 15 }, (_, i) => ({ id: i }));
    expect(totalOf({
      ok: true, data: { rows: pageRows, total: 3, page: 1, records: 41 },
    })).toBe(41);
    // Rỗng thật + records chưa gán (0 cạnh dòng thật, dot-2220) giữ.
    expect(totalOf({
      ok: true, data: { rows: [], total: 0, page: 1, records: 0 },
    })).toBe(0);
    expect(totalOf({
      ok: true, data: { rows: [{ a: 1 }], total: 0, page: 1, records: 0 },
    })).toBe(0);
    // Mảng thuần/object đơn/chưa tải/lỗi: không mẫu số như cũ.
    expect(totalOf({ ok: true, data: [{ a: 1 }] })).toBeUndefined();
    expect(totalOf({ ok: true, data: { main: null } })).toBeUndefined();
    expect(totalOf(null)).toBeUndefined();
    expect(totalOf({ ok: false, error: 'lỗi thật' })).toBeUndefined();
  });

  it('totalOf: total/records rác hoặc records<trang hiện tại -> ném, không tổng giả', () => {
    for (const bad of [-1, 2.5, Number.POSITIVE_INFINITY, 1e21, '41', null, undefined]) {
      expect(() => totalOf({
        ok: true, data: { rows: [], total: 1, page: 1, records: bad },
      }), `records=${String(bad)}`).toThrow('không đúng định dạng');
      expect(() => totalOf({
        ok: true, data: { rows: [], total: bad, page: 1, records: 0 },
      }), `total=${String(bad)}`).toThrow('không đúng định dạng');
    }
    expect(() => totalOf({
      ok: true,
      data: { rows: [{ a: 1 }, { a: 2 }], total: 1, page: 1, records: 1 },
    })).toThrow('không đúng định dạng');
  });

  it('source: 5 list + 1 record qua accessor, không còn fallback Array.isArray ? : []', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/components/EmrRecordViews.tsx'), 'utf8',
    );
    expect(src).not.toContain('Array.isArray(res?.data) ? res.data : []');
    expect(src).not.toContain('!Array.isArray(res.data) ? res.data : null');
    expect(src.match(/emrRecordRows\(res\)/g)).toHaveLength(5);
    expect(src.match(/emrRecordData\(res\)/g)).toHaveLength(1);
    const ui = readFileSync(join(process.cwd(), 'src/components/EmrUi.tsx'), 'utf8');
    expect(ui).toContain('return d.records;');
    expect(ui).not.toContain('return d.total;');
  });
});
