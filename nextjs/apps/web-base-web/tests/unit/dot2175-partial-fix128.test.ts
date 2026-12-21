import { describe, expect, it } from 'vitest';
import { extractCatalogRows } from '@/lib/drug-dictionary';

// dot-2175 (verify168 partial-fix128): extractCatalogRows fail-closed.
// Spec đối chiếu trực tiếp trong code:
// - /api/danh-muc/*: fetchCatalog zod-parse baseApiTypedRows(rowSchema)
//   rồi catalogOk(data: unknown[]) -> {ok:true, data:[object...], total}.
// - /api/drug-usage: getMediUsageList DrugUsageRowsSchema, BFF slice
//   -> {ok:true, data:{rows:[object...], total, page, records:total}},
//   total = filtered.length >= rows.length.
// - /api/drug-formulations: getDrugFormulationUsageList
//   DrugFormulationUsageRowsSchema rồi map object -> {ok:true, data:[...]}.
// CatalogClient đã throw 'máy chủ trả dữ liệu không phải danh sách.'
// khi extractCatalogRows trả null; trước dot-2175 phần tử rác bị lọc
// lặng (dot-2054) thành thiếu/rỗng giả.
describe('dot-2175 extractCatalogRows fail-closed', () => {
  it('dạng thật giữ nguyên, [] thật là []', () => {
    expect(extractCatalogRows({ ok: true, data: [{ a: 1 }, { a: 2 }] })).toEqual([{ a: 1 }, { a: 2 }]);
    expect(extractCatalogRows({ ok: true, data: [] })).toEqual([]);
    expect(
      extractCatalogRows({ ok: true, pagedByBff: true, data: { rows: [{ a: 1 }], total: 43, page: 1, records: 43 } }),
    ).toEqual([{ a: 1 }]);
    expect(extractCatalogRows({ ok: true, data: { rows: [], total: 0, page: 1, records: 0 } })).toEqual([]);
    expect(extractCatalogRows({ data: [{ a: 1 }] })).toEqual([{ a: 1 }]);
  });

  it('dòng rác trong mảng/rows -> null, không lọc lặng', () => {
    for (const bad of [null, 'x', 5, true, ['y'], undefined]) {
      expect(extractCatalogRows({ ok: true, data: [{ a: 1 }, bad] })).toBeNull();
      expect(extractCatalogRows({ ok: true, data: { rows: [bad], total: 1, records: 1 } })).toBeNull();
    }
    // Toàn rác không thành rỗng giả.
    expect(extractCatalogRows({ ok: true, data: [null, 'x'] })).toBeNull();
  });

  it('total/records hỏng hoặc nhỏ hơn số dòng thật -> null', () => {
    for (const total of ['43', true, null, 1.5, -1, NaN, Infinity]) {
      expect(extractCatalogRows({ ok: true, data: { rows: [{ a: 1 }], total } })).toBeNull();
      expect(extractCatalogRows({ ok: true, data: { rows: [{ a: 1 }], records: total } })).toBeNull();
    }
    expect(extractCatalogRows({ ok: true, data: { rows: [{ a: 1 }, { a: 2 }], total: 1, records: 1 } })).toBeNull();
  });

  it('body lệch shape -> null', () => {
    expect(extractCatalogRows({ ok: false, data: [{ a: 1 }] })).toBeNull();
    expect(extractCatalogRows({ ok: true, data: { total: 0 } })).toBeNull();
    expect(extractCatalogRows({ ok: true, data: { rows: 'x' } })).toBeNull();
    expect(extractCatalogRows({ ok: true })).toBeNull();
    expect(extractCatalogRows([{ a: 1 }])).toBeNull();
    expect(extractCatalogRows(null)).toBeNull();
    expect(extractCatalogRows('chuoi')).toBeNull();
  });
});
