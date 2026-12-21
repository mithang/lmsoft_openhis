import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { supplierPageState } from '@/components/SupplierSearch';
import { medicinePageState } from '@/components/MedicineSearch';
import { materialPageState } from '@/components/MaterialSearch';

// dot-2219 (partial-fix171): Supplier/Medicine/MaterialSearch pageState
// fail-closed thay fallback dot-2106 (lọc lặng dòng rác / Math.max nâng
// total / lùi total theo số dòng / tin totalPages trần).
// Spec: .NET MedicineSupplierController.Query ToList() +
// BaseDataController.GetMedicinePage/GetMaterialItemPage
// BusResult<PageResponseRow<List<...>>> (null -> FAIL); BFF
// paginateSuppliers (page kẹp min(totalPages, đã xin), total=all.length)
// và manage-api PageDataSchema/toCatalogPage (page = đã xin,
// rows.length=min(size,max(0,total-(page-1)*size)),
// totalPages=max(1,ceil(total/size))).
const BAD = [Number.POSITIVE_INFINITY, Number.NaN, -5, 2.5, '300', 1e21, null, undefined];
const rowsOf = (n: number) => Array.from({ length: n }, (_, i) => ({ code: String(i) }));

describe('dot-2219 pageState fail-closed (web-base-hosp)', () => {
  it('supplier: hợp lệ + rỗng thật + page kẹp BFF giữ nguyên', () => {
    expect(supplierPageState(rowsOf(10), 95, 2, 10, 2)).toMatchObject({
      total: 95,
      page: 2,
      totalPages: 10,
    });
    expect(supplierPageState(rowsOf(10), 95, 2, 10, 2)?.rows).toHaveLength(10);
    // Trang cuối 5 dòng; xin vượt cuối -> BFF kẹp về trang 10.
    expect(supplierPageState(rowsOf(5), 95, 10, 10, 99)).toMatchObject({ page: 10, totalPages: 10 });
    expect(supplierPageState([], 0, 1, 1, 1)).toEqual({ rows: [], total: 0, page: 1, totalPages: 1 });
    // Xin trang 5 khi rỗng -> BFF kẹp page=1.
    expect(supplierPageState([], 0, 1, 1, 5)).toMatchObject({ total: 0, page: 1 });
    // Field nullable trong dòng giữ nguyên.
    expect(supplierPageState([{ gysCode: null, gysmc: null }], 1, 1, 1, 1)?.rows).toHaveLength(1);
  });

  it('supplier: lệch invariant -> null, không lọc/nâng/lùi total', () => {
    for (const bad of BAD) {
      expect(supplierPageState(rowsOf(1), bad, 1, 1, 1)).toBeNull();
      expect(supplierPageState(rowsOf(1), 1, bad, 1, 1)).toBeNull();
      expect(supplierPageState(rowsOf(1), 1, 1, bad, 1)).toBeNull();
    }
    // Dòng rác không lọc lặng.
    expect(supplierPageState([{ gysCode: 'a' }, null], 2, 1, 1, 1)).toBeNull();
    expect(supplierPageState([5, 'x', [{ gysCode: 'b' }]], 3, 1, 1, 1)).toBeNull();
    expect(supplierPageState(null, 0, 1, 1, 1)).toBeNull();
    // total=0 mà có dòng (trước Math.max nâng total=1).
    expect(supplierPageState(rowsOf(1), 0, 1, 1, 1)).toBeNull();
    // Thiếu dòng so với total/trang, thừa dòng, totalPages lệch.
    expect(supplierPageState(rowsOf(2), 95, 2, 10, 2)).toBeNull();
    expect(supplierPageState(rowsOf(11), 95, 1, 10, 1)).toBeNull();
    expect(supplierPageState(rowsOf(10), 95, 1, 999, 1)).toBeNull();
    // Page không đúng kẹp BFF (xin 2 trả 3; xin 99 trả 99).
    expect(supplierPageState(rowsOf(10), 95, 3, 10, 2)).toBeNull();
    expect(supplierPageState([], 95, 99, 10, 99)).toBeNull();
  });

  it('medicine: hợp lệ 20/100, rỗng thật, vượt cuối giữ nguyên', () => {
    expect(medicinePageState(rowsOf(20), 300, 1, 15, 1)).toMatchObject({
      total: 300,
      page: 1,
      totalPages: 15,
    });
    // Vòng gom jx 100/trang.
    expect(medicinePageState(rowsOf(100), 300, 2, 3, 2, 100)).toMatchObject({ totalPages: 3 });
    expect(medicinePageState([], 0, 1, 1, 1)).toEqual({ rows: [], total: 0, page: 1, totalPages: 1 });
    // Trang vượt cuối: BFF echo page đã xin, rows=[] total>0 hợp lệ.
    expect(medicinePageState([], 300, 99, 15, 99)).toMatchObject({ page: 99, totalPages: 15 });
    expect(medicinePageState([{ ypCode: null, lsj: null }], 1, 1, 1, 1)?.rows).toHaveLength(1);
  });

  it('medicine: lệch invariant -> null (kể cả vòng gom jx)', () => {
    for (const bad of BAD) {
      expect(medicinePageState(rowsOf(1), bad, 1, 1, 1)).toBeNull();
      expect(medicinePageState(rowsOf(1), 1, bad, 1, 1)).toBeNull();
      expect(medicinePageState(rowsOf(1), 1, 1, bad, 1, 100)).toBeNull();
    }
    expect(medicinePageState([null, 'x', { ypCode: 'a' }], 3, 1, 1, 1)).toBeNull();
    expect(medicinePageState(null, 300, 1, 15, 1)).toBeNull();
    expect(medicinePageState(rowsOf(1), 0, 1, 1, 1)).toBeNull();
    expect(medicinePageState(rowsOf(1), 300, 1, 15, 1)).toBeNull();
    expect(medicinePageState(rowsOf(20), 300, 2, 15, 1)).toBeNull();
    expect(medicinePageState(rowsOf(100), 300, 1, Number.POSITIVE_INFINITY, 1, 100)).toBeNull();
  });

  it('material: rỗng thật demo + hợp lệ giữ, lệch -> null', () => {
    expect(materialPageState([], 0, 1, 1, 1)).toEqual({ rows: [], total: 0, page: 1, totalPages: 1 });
    expect(materialPageState(rowsOf(20), 41, 2, 3, 2)).toMatchObject({ total: 41, totalPages: 3 });
    expect(materialPageState([], 41, 99, 3, 99)).toMatchObject({ page: 99 });
    for (const bad of BAD) {
      expect(materialPageState(rowsOf(2), bad, 1, 1, 1)).toBeNull();
      expect(materialPageState(rowsOf(2), 2, 1, bad, 1)).toBeNull();
    }
    expect(materialPageState([null, 7, { sfxmCode: 'a' }], 3, 1, 1, 1)).toBeNull();
    expect(materialPageState(rowsOf(1), 0, 1, 1, 1)).toBeNull();
    expect(materialPageState(rowsOf(2), 41, 1, 3, 1)).toBeNull();
    expect(materialPageState(rowsOf(20), 41, 1, 999, 1)).toBeNull();
  });

  it('caller hiện lỗi tường minh khi null, hết fallback (source lock)', () => {
    for (const f of ['SupplierSearch', 'MedicineSearch', 'MaterialSearch']) {
      const src = readFileSync(join(process.cwd(), `src/components/${f}.tsx`), 'utf8');
      expect(src).toContain('pageState === null');
      expect(src).toContain('không đúng định dạng');
      expect(src).not.toContain('Math.max(validTotal');
      expect(src).not.toContain('guardedTotal');
      expect(src).not.toContain('data.filter(');
    }
    const med = readFileSync(join(process.cwd(), 'src/components/MedicineSearch.tsx'), 'utf8');
    // Vòng gom jx kiểm page thật của BFF, không tự truyền p làm page.
    expect(med).toContain('medicinePageState(json.data, json.total, json.page, json.totalPages, p, 100)');
    expect(med).toContain("throw new Error('Dữ liệu thuốc không đúng định dạng')");
  });
});
