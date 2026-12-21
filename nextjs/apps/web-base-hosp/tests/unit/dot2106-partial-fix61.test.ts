import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { supplierPageState } from '@/components/SupplierSearch';
import { medicinePageState } from '@/components/MedicineSearch';
import { chargeItemPageState } from '@/components/ChargeItemSearch';
import { materialPageState } from '@/components/MaterialSearch';

// dot-2106 (partial-fix61): Supplier/Medicine/ChargeItem/MaterialSearch
// total/page/totalPages trần mẫu dot-2104/2105 — totalPages Infinity
// vòng gom jx fetch vô hạn, âm/lẻ/chuỗi/1e21 phân trang giả, dòng
// không-object crash render/jxCounts, error object [object Object].
const BAD = [Number.POSITIVE_INFINITY, Number.NaN, -5, 2.5, '300', 1e21, null];

describe('dot-2106 pageState guards (web-base-hosp)', () => {
  it('supplier: lọc dòng rác, totalPages suy từ total thật (10/trang)', () => {
    const st = supplierPageState(
      [{ gysCode: 'a' }, null, 5, 'x', [{ gysCode: 'b' }], { gysCode: 'b' }],
      95,
      2,
      999,
      2,
    );
    expect(st.rows).toHaveLength(2);
    expect(st).toMatchObject({ total: 95, page: 2, totalPages: 10 });
    expect(supplierPageState([{ gysCode: 'a' }], 0, 1, 1, 1).total).toBe(1);
    for (const bad of BAD) expect(supplierPageState([{ gysCode: 'a' }], bad, 1, 1, 1).total).toBe(1);
    // total hỏng -> tin totalPages thật, page kẹp theo đó.
    expect(supplierPageState([{ gysCode: 'a' }], '95', 99, 10, 99)).toMatchObject({
      total: 1,
      page: 10,
      totalPages: 10,
    });
  });

  it('medicine: vòng gom jx (100/trang) totalPages Infinity không fetch vô hạn', () => {
    const rows = [{ ypCode: 'a' }];
    for (const bad of BAD) {
      expect(medicinePageState(rows, bad, 1, bad, 1, 100).totalPages).toBe(1);
    }
    expect(medicinePageState(rows, 300, 1, Number.POSITIVE_INFINITY, 1, 100).totalPages).toBe(3);
    expect(medicinePageState(rows, 300, 99, 99, 99)).toMatchObject({ page: 15, totalPages: 15 });
    expect(medicinePageState(null, 300, 1, 15, 1)).toEqual({
      rows: [],
      total: 300,
      page: 1,
      totalPages: 15,
    });
    expect(medicinePageState([null, 'x', { ypCode: 'a' }], 300, 1, 15, 1).rows).toHaveLength(1);
  });

  it('chargeItem fail-closed dot-2217 / material total âm/lẻ/chuỗi lùi số dòng', () => {
    const rows = [{ sfxmCode: 'a' }, { sfxmCode: 'b' }];
    for (const bad of BAD) {
      // dot-2217: total lệch spec BFF -> null (lỗi tường minh), không tổng giả.
      expect(chargeItemPageState(rows, bad, 1, 1, 1)).toBeNull();
      expect(materialPageState(rows, bad, 1, 1, 1).total).toBe(2);
    }
    expect(chargeItemPageState(rows, 41, -3, 999, 2)).toBeNull();
    expect(chargeItemPageState(rows, 2, 1, 1, 1)).toMatchObject({
      total: 2,
      page: 1,
      totalPages: 1,
    });
    expect(materialPageState([null, 7, { sfxmCode: 'a' }], 0, 1, 1, 1)).toMatchObject({
      total: 1,
      page: 1,
      totalPages: 1,
    });
  });

  it('error object không thành [object Object], hết trần total/page (source lock)', () => {
    for (const f of ['SupplierSearch', 'MedicineSearch', 'ChargeItemSearch', 'MaterialSearch']) {
      const src = readFileSync(join(process.cwd(), `src/components/${f}.tsx`), 'utf8');
      expect(src).toContain("typeof json.error === 'string' && json.error.trim()");
      expect(src).not.toContain('json.error ??');
      expect(src).not.toContain('json.total ??');
      expect(src).not.toContain('json.totalPages ??');
      expect(src).not.toContain('setRows(json.data)');
    }
    const med = readFileSync(join(process.cwd(), 'src/components/MedicineSearch.tsx'), 'utf8');
    expect(med).not.toContain('pages = json.totalPages');
    const charge = readFileSync(join(process.cwd(), 'src/components/ChargeItemSearch.tsx'), 'utf8');
    expect(charge).not.toContain('c.dlmc?.trim()');
  });
});
