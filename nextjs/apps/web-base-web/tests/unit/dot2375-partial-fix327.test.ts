import { describe, expect, it } from 'vitest';
import {
  BasePagedSchema,
  BaseRowsSchema,
  SurgeryFormSchema,
  baseRowSchemaForAction,
  parseBaseEnvelope,
} from '@/lib/base-api';
import { BASE_READ_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2375 (partial-fix327, verify367 residual 2): port fail-closed
 * paged/rows của web-base-hosp dot-2182 sang web-base-web (cùng
 * HOSP.API BaseController; mọi action base-web là tập con hosp,
 * kind trùng trừ SurgeryUp). Spec trực tiếp .NET:
 * - Paged()/EmptyPaged() (BaseController.cs:422/433) luôn trả đủ
 *   {rows,total,page,records}; Page() page nguyên >= 1;
 *   Pagination.total (Lib.Base) = 0 khi records = 0, > 0 khi
 *   records > 0; records = tổng bản ghi nên >= rows.length trang.
 * - Nhánh mảng trần: action 'paged'/'rows' còn lại trả
 *   IList<entity>/List<Node> object nguyên danh sách.
 * - SysDiagnosis_SurgeryUpGetGridJson (BaseController.Catalog.cs:332)
 *   trả FindEntity(keyInt) SurgeryEntity hoặc null — KHÔNG phải
 *   paged (khai 'paged' cũ khiến entity thật luôn BAD_SCHEMA);
 *   nay kind 'row' typed như hosp dot-2365: id/ssjb int, zt bool
 *   non-nullable, string còn lại null/trắng thật, passthrough.
 * Trước sửa: dòng rác bị lọc lặng, total/page/records hỏng lùi
 * fallback + Math.max nâng tổng/trang giả (dot-2076/2112/2114).
 */
describe('dot-2375 base-web paged/rows fail-closed + SurgeryUp row', () => {
  it('paged hợp lệ giữ nguyên: đủ 4 trường, rỗng 0/0, trang vượt cuối, mảng trần, [] thật', () => {
    expect(BasePagedSchema.parse({ rows: [{ a: 1 }], total: 5, page: 2, records: 41 }))
      .toEqual({ rows: [{ a: 1 }], total: 5, page: 2, records: 41 });
    expect(BasePagedSchema.parse({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(BasePagedSchema.parse({ rows: [], total: 3, page: 9, records: 41 }))
      .toEqual({ rows: [], total: 3, page: 9, records: 41 });
    expect(BasePagedSchema.parse([{ a: 1 }, { b: 2 }]))
      .toEqual({ rows: [{ a: 1 }, { b: 2 }], total: 2, page: 1, records: 2 });
    expect(BasePagedSchema.parse([]))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });

  it('paged lệch spec fail-closed thay lọc lặng/fallback/Math.max', () => {
    for (const bad of [
      { rows: [{ a: 1 }, null], total: 1, page: 1, records: 1 },
      { rows: ['x'], total: 1, page: 1, records: 1 },
      { rows: [[1]], total: 1, page: 1, records: 1 },
      [null, { a: 1 }],
      { rows: [{ a: 1 }], total: 5 }, // thiếu page/records
      { rows: [{ a: 1 }], total: Infinity, page: 1, records: 1 },
      { rows: [{ a: 1 }], total: 1, page: NaN, records: 1 },
      { rows: [{ a: 1 }], total: 1, page: 1, records: '9' },
      { rows: [{ a: 1 }], total: 1e21, page: 2.5, records: -3 },
      { rows: [{ a: 1 }], total: 1, page: 0, records: 1 },
      { rows: [{}, {}, {}], total: 1, page: 1, records: 2 }, // records < rows.length
      { rows: [{ a: 1 }], total: 0, page: 1, records: 1 }, // total 0 cạnh records > 0
      { rows: [], total: 2, page: 1, records: 0 }, // records 0 cạnh total > 0
    ]) {
      expect(BasePagedSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('rows: [] thật + dòng object giữ nguyên (zt 0 passthrough), dòng rác fail-closed', () => {
    expect(BaseRowsSchema.parse([])).toEqual([]);
    expect(BaseRowsSchema.parse([{ id: '1', zt: '0' }])).toEqual([{ id: '1', zt: '0' }]);
    for (const bad of [
      [{ a: 1 }, null], [5], ['x'], [[1]], [true], null, {}, 'x', 5,
    ]) {
      expect(BaseRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('SurgeryUp khai row typed theo SurgeryEntity, không còn paged', () => {
    expect(BASE_READ_ACTIONS['SysDiagnosis_SurgeryUpGetGridJson']).toBe('row');
    const good = {
      id: 7, ssm: 'SS01', ssmc: 'Phẫu thuật', ssjb: 2, sslx: '3',
      sslxmc: null, pym: 'SS', zt: false, ssm_yb: null, ssmc_yb: ' ',
      extra: 'passthrough',
    };
    expect(SurgeryFormSchema.parse(good)).toEqual(good);
    expect(baseRowSchemaForAction('SysDiagnosis_SurgeryUpGetGridJson').parse(good))
      .toEqual(good);
    for (const bad of [
      {}, { ...good, id: '7' }, { ...good, ssjb: 1.5 },
      { ...good, zt: '1' }, { ...good, zt: 1 }, { ...good, ssm: 1 },
      { rows: [good], total: 1, page: 1, records: 1 },
    ]) {
      expect(SurgeryFormSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('envelope: data lệch spec BAD_SCHEMA tường minh, null/40004 sub_msg giữ nguyên', () => {
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { rows: [null], total: 1, page: 1, records: 1 } },
        BasePagedSchema,
      ),
    ).toThrowError(expect.objectContaining({ code: 'BAD_SCHEMA' }));
    expect(parseBaseEnvelope({ code: 10000, data: null }, SurgeryFormSchema)).toBeNull();
    expect(() =>
      parseBaseEnvelope(
        { code: 40004, sub_code: 'FAIL', sub_msg: 'Không tìm thấy phẫu thuật', data: null },
        SurgeryFormSchema,
      ),
    ).toThrowError(expect.objectContaining({
      code: 40004, message: 'Không tìm thấy phẫu thuật',
    }));
  });
});
