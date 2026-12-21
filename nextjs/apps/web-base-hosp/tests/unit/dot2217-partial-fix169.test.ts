import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { chargeCategoriesOf, chargeItemPageState } from '@/components/ChargeItemSearch';

// dot-2217 (partial-fix169): ChargeItemSearch fallback fail-closed.
// Spec: .NET BaseDataController GetChargeItemPage
// BusResult<PageResponseRow<List<SysChargeItemVO>>> / GetChargeCategory
// BusResult<List<SysChargeCategoryVO>> (null -> FAIL; dlCode/dlmc
// [Required]); BFF manage-api PageDataSchema/toCatalogPage + route
// thu-phi/nhom-thu-phi (total safe-int>=0, rows.length invariant theo
// total/page/pageSize, page đúng trang xin, totalPages suy từ total,
// nhóm total=data.length). Lệch spec -> null/lỗi tường minh thay lọc
// lặng dòng rác, tổng lùi số dòng, kẹp trang, nhóm rỗng giả.
const row = (code: string) => ({ sfxmCode: code, sfxmmc: code, sfdlCode: '1', dj: null });

describe('dot-2217 chargeItemPageState fail-closed (web-base-hosp)', () => {
  it('payload đúng spec giữ nguyên, gồm rỗng thật và trang vượt cuối', () => {
    expect(chargeItemPageState([], 0, 1, 1, 1)).toEqual({
      rows: [],
      total: 0,
      page: 1,
      totalPages: 1,
    });
    const rows = [row('a'), row('b')];
    expect(chargeItemPageState(rows, 2, 1, 1, 1)).toEqual({
      rows,
      total: 2,
      page: 1,
      totalPages: 1,
    });
    // Trang vượt cuối: rows=[] total>0 là hợp lệ theo PageDataSchema.
    expect(chargeItemPageState([], 41, 5, 3, 5)).toEqual({
      rows: [],
      total: 41,
      page: 5,
      totalPages: 3,
    });
    // Trang cuối thiếu dòng đúng invariant: 41 dòng, trang 3 còn 1.
    expect(chargeItemPageState([row('a')], 41, 3, 3, 3)?.total).toBe(41);
  });

  it('dòng rác / data không mảng -> null, không lọc lặng', () => {
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(chargeItemPageState(bad, 0, 1, 1, 1)).toBeNull();
    }
    for (const badRow of [null, 5, 'x', [row('a')]]) {
      expect(chargeItemPageState([row('a'), badRow], 2, 1, 1, 1)).toBeNull();
    }
  });

  it('total/page/totalPages lệch invariant -> null, không tổng/trang giả', () => {
    const rows = [row('a'), row('b')];
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 2.5, '2', 1e21, null, undefined]) {
      expect(chargeItemPageState(rows, bad, 1, 1, 1)).toBeNull();
    }
    // total nhỏ hơn số dòng / rows.length lệch (total,page,pageSize).
    expect(chargeItemPageState(rows, 1, 1, 1, 1)).toBeNull();
    expect(chargeItemPageState(rows, 41, 1, 3, 1)).toBeNull();
    expect(chargeItemPageState([], 41, 1, 3, 1)).toBeNull();
    // page khác trang đã xin / page hỏng.
    expect(chargeItemPageState(rows, 2, 2, 1, 1)).toBeNull();
    expect(chargeItemPageState(rows, 2, -3, 1, 1)).toBeNull();
    expect(chargeItemPageState(rows, 2, '1', 1, 1)).toBeNull();
    // totalPages không suy đúng từ total.
    expect(chargeItemPageState(rows, 2, 1, 999, 1)).toBeNull();
    expect(chargeItemPageState(rows, 2, 1, '1', 1)).toBeNull();
    expect(chargeItemPageState([], 0, 1, 0, 1)).toBeNull();
    // pageSize hỏng không lùi 20.
    expect(chargeItemPageState(rows, 2, 1, 1, 1, 0)).toBeNull();
    expect(chargeItemPageState(rows, 2, 1, 1, 1, Number.NaN)).toBeNull();
  });
});

describe('dot-2217 chargeCategoriesOf fail-closed (web-base-hosp)', () => {
  const cat = { dlId: 1, dlCode: '01', dlmc: 'Nhóm 1', mzzybz: '0' };

  it('payload đúng spec + rỗng thật giữ nguyên', () => {
    expect(chargeCategoriesOf({ ok: true, data: [cat], total: 1 })).toEqual([cat]);
    expect(chargeCategoriesOf({ ok: true, data: [], total: 0 })).toEqual([]);
  });

  it('lệch spec -> null, không lọc lặng/rỗng giả', () => {
    for (const bad of [null, undefined, [], 'x', { ok: false, data: [cat], total: 1 }]) {
      expect(chargeCategoriesOf(bad)).toBeNull();
    }
    expect(chargeCategoriesOf({ ok: true, data: [cat], total: 2 })).toBeNull();
    expect(chargeCategoriesOf({ ok: true, data: [cat] })).toBeNull();
    expect(chargeCategoriesOf({ ok: true, data: 'x', total: 1 })).toBeNull();
    for (const badRow of [
      null,
      5,
      'x',
      [cat],
      { dlCode: '', dlmc: 'Nhóm' },
      { dlCode: '  ', dlmc: 'Nhóm' },
      { dlCode: '01', dlmc: null },
      { dlCode: 1, dlmc: 'Nhóm' },
      { dlmc: 'Nhóm' },
    ]) {
      expect(chargeCategoriesOf({ ok: true, data: [cat, badRow], total: 2 })).toBeNull();
    }
  });

  it('source lock: lỗi tường minh, hết lọc lặng/nuốt lỗi nhóm', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/components/ChargeItemSearch.tsx'),
      'utf8',
    );
    expect(src).toContain('charge-item-category-error');
    expect(src).toContain('pageState === null');
    expect(src).not.toContain('Lọc nhóm là phụ trợ');
    expect(src).not.toContain('guardedTotal');
    expect(src).not.toContain('Math.max(validTotal, rows.length)');
  });
});
